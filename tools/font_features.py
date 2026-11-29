# For each ss/cv/zero feature of a font: the characters its single/alternate
# substitutions touch (lookup types 1, 3, and 7 wrapping them; type 6 chaining:
# input coverage). Output JSON lines: family, features [[tag, name, chars]], liga.
import struct, sys, json
U16 = lambda b, o: struct.unpack('>H', b[o:o+2])[0]
U32 = lambda b, o: struct.unpack('>I', b[o:o+4])[0]
def tables(b):
    n = U16(b, 4); t = {}
    for i in range(n):
        tag, _, off, ln = struct.unpack('>4sIII', b[12+16*i:28+16*i]); t[tag.decode('latin1')] = off
    return t
def names(b, off):
    cnt, so = U16(b, off+2), U16(b, off+4); out = {}
    for i in range(cnt):
        p, e, l, nid, ln, o = struct.unpack('>HHHHHH', b[off+6+12*i:off+18+12*i])
        s = b[off+so+o: off+so+o+ln]
        if p == 3 and l == 0x409: out.setdefault(nid, s.decode('utf-16-be', 'replace'))
        elif p == 1 and l == 0: out.setdefault(nid, s.decode('mac_roman', 'replace'))
    return out
def cmap(b, off):
    n = U16(b, off+2); best = None
    for i in range(n):
        pid, eid, so = U16(b, off+4+8*i), U16(b, off+6+8*i), U32(b, off+8+8*i)
        fmt = U16(b, off+so)
        if fmt in (4, 12) and (best is None or fmt == 12): best = (fmt, off+so)
    fmt, o = best; g2c = {}
    if fmt == 12:
        for i in range(U32(b, o+12)):
            s, e, g = struct.unpack('>III', b[o+16+12*i:o+28+12*i])
            for c in range(s, e+1): g2c.setdefault(g + c - s, c)
    else:
        seg = U16(b, o+6)//2; ends = o+14; starts = ends+2*seg+2; deltas = starts+2*seg; ro = deltas+2*seg
        for i in range(seg):
            e, s, d, r = U16(b, ends+2*i), U16(b, starts+2*i), U16(b, deltas+2*i), U16(b, ro+2*i)
            for c in range(s, e+1):
                if c == 0xFFFF: continue
                if r == 0: g = (c + d) & 0xFFFF
                else:
                    g = U16(b, ro+2*i + r + 2*(c-s))
                    if g: g = (g + d) & 0xFFFF
                if g: g2c.setdefault(g, c)
    return g2c
def coverage(b, o):
    fmt = U16(b, o); out = []
    if fmt == 1: out = [U16(b, o+4+2*i) for i in range(U16(b, o+2))]
    else:
        for i in range(U16(b, o+2)):
            s, e = U16(b, o+4+6*i), U16(b, o+6+6*i); out += range(s, e+1)
    return out
def subtable_inputs(b, ltype, st):
    if ltype == 7: return subtable_inputs(b, U16(b, st+2), st + U32(b, st+4))
    if ltype in (1, 2, 3, 4): return coverage(b, st + U16(b, st+2))
    if ltype == 6:
        fmt = U16(b, st)
        if fmt == 3:
            bt = U16(b, st+2); p = st+4+2*bt; ic = U16(b, p)
            return coverage(b, st + U16(b, p+2)) if ic else []
        return coverage(b, st + U16(b, st+2))
    return []
def run(path):
    b = open(path, 'rb').read(); t = tables(b); nm = names(b, t['name']); g2c = cmap(b, t['cmap'])
    fam = nm.get(16) or nm.get(1)
    if 'GSUB' not in t: return {'family': fam, 'features': [], 'liga': False}
    g = t['GSUB']; fl = g + U16(b, g+6); ll = g + U16(b, g+8)
    feats = {}
    for i in range(U16(b, fl)):
        tag = b[fl+2+6*i:fl+6+6*i].decode('latin1'); fo = fl + U16(b, fl+6+6*i)
        pp = U16(b, fo); label = None
        if pp and tag[:2] in ('ss', 'cv'): label = nm.get(U16(b, fo+pp+2))
        lookups = [U16(b, fo+4+2*k) for k in range(U16(b, fo+2))]
        f = feats.setdefault(tag, {'name': None, 'lookups': set()})
        f['name'] = f['name'] or label; f['lookups'].update(lookups)
    def chars(lks):
        gl = set()
        for li in lks:
            lo = ll + U16(b, ll+2+2*li); lt = U16(b, lo)
            for s in range(U16(b, lo+4)):
                try: gl.update(subtable_inputs(b, lt, lo + U16(b, lo+6+2*s)))
                except Exception: pass
        cs = sorted({g2c[x] for x in gl if x in g2c})
        pref = [c for c in cs if 0x21 <= c < 0x7f] + [c for c in cs if c >= 0x7f]
        return ''.join(chr(c) for c in pref[:6])
    out = []
    for tag, f in sorted(feats.items()):
        if tag == 'zero' or tag[:2] in ('ss', 'cv'):
            out.append([tag, f['name'], chars(f['lookups'])])
    return {'family': fam, 'features': out, 'liga': 'calt' in feats or 'liga' in feats}
for p in sys.argv[1:]:
    print(json.dumps(run(p), ensure_ascii=False))
