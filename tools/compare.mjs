// make compare PEN=<pen> SHOTS=<the folder of the pen's pictures>
// Draws each moment of a pen at the size of its picture and puts the two side by side in a page,
// target/compare/<pen>.html (not committed). The page lists the pictures that have no moment and the
// moments that have no picture. The address of a moment is the pen's own (BM.pen.url, which stage.html
// sets for a module pen and a pen file sets for itself), so a module and a classic pen file go the same way.
//   node tools/compare.mjs <pen> <dir> [--no-serve] [--png] [--index]
//   --no-serve  write the page and stop (else it is served until you stop it, as `make serve` does)
//   --png       also shoot <name>-original.png and <name>-new.png (headless Chrome) for each pair, into
//               target/compare/<pen>/, the pair rules/tasarim.md asks for, and one page of them that opens
//               from disk, target/compare/<pen>/index.html (--index writes that page alone, from the pairs there)
// SCALE is the pictures' device scale (2: a 2560 wide picture is a 1280 wide pane).
// TAG=v2 puts everything in target/compare/<pen>-v2/ and gives every file the suffix (issue-pair-v2.png), so a
// browser that kept the pictures of an earlier run does not show them. PALETTE=pen draws the moments in the
// colours the pictures were drawn in (compare/palettes.js: pen-dark, and pen-light for the `light-` ones).
// SOURCE="<pen> <commit>, <date>" and KEPT="<differences left on purpose>" are the two lines at the head of the
// pages (KEPT is "none" when PALETTE is set, else the palette); LABELS="<source label>|<kept label>" says them in
// another language.
import { access, copyFile, mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { inflateSync } from 'node:zlib';
import { root, serve } from './serve.mjs';

const run = promisify(execFile);
const args = process.argv.slice(2).filter(a => !a.startsWith('--'));
const flags = new Set(process.argv.slice(2).filter(a => a.startsWith('--')));
const [pen, shots] = args;
if (!/^[\w-]+$/.test(pen || '') || !shots) { console.error('usage: node tools/compare.mjs <pen> <pictures dir> [--no-serve] [--png]'); process.exit(2); }
const SCALE = +(process.env.SCALE || 2);
const tag = process.env.TAG ? '-' + process.env.TAG : '';
const palette = process.env.PALETTE || '';
const source = process.env.SOURCE || '';
const kept = process.env.KEPT || (palette ? 'none (the moments are drawn in the palette of the pictures)' : 'the palette (the pictures are in the pen\'s own, the moments in a bateri theme)');
const [labelSource, labelKept] = (process.env.LABELS || 'Pictures made from|Differences left on purpose').split('|');
const lines = (source ? `<p><b>${labelSource}:</b> ${source}</p>` : '') + `<p><b>${labelKept}:</b> ${kept}</p>`;
const out = join(root, 'target', 'compare', pen + tag);

// The faces the pictures were drawn in are the machine's own (macOS: SF Mono and SF, which the pens' shot code finds in
// /System/Library/Fonts); compare/fonts.js loads them from target/fonts/, where they are copied (not committed).
await mkdir(join(root, 'target', 'fonts'), { recursive: true });
for (const f of ['SFNSMono.ttf', 'SFNSMonoItalic.ttf', 'SFNS.ttf', 'SFNSItalic.ttf']) {
  const to = join(root, 'target', 'fonts', f);
  await access(to).catch(() => copyFile(join('/System/Library/Fonts', f), to)).catch(() => {});
}

// The pairs already shot, as one page that opens from disk (no server): target/compare/<pen>/index.html.
async function writeIndex(loose = [], orphans = []) {
  const pairs = (await readdir(out)).filter(f => f.endsWith(`-pair${tag}.png`)).sort();
  const note = (t, l) => l.length ? `<p><b>${t} (${l.length}):</b> ${l.join(', ')}</p>` : '';
  await writeFile(join(out, 'index.html'), `<!doctype html><meta charset="utf-8"><title>compare: ${pen}</title>
<style>body{margin:0;background:#20232a;color:#d8dbe2;font:13px/1.45 -apple-system,sans-serif}h1{font-size:17px;margin:16px 20px 4px}p{margin:6px 20px}img{display:block;max-width:100%;margin:10px 20px;border:1px solid #343842}h2{font:600 12px ui-monospace,monospace;margin:16px 20px 0}</style>
<h1>${pen}: ${pairs.length} pictures beside their moments (left the picture, right the moment)</h1>
${lines}
${note('Pictures with no moment', loose)}${note('Moments with no picture', orphans)}
${pairs.map(f => `<h2>${f.slice(0, -(9 + tag.length))}</h2><img src="${f}">`).join('\n')}
`);
}
if (flags.has('--index')) { await writeIndex(); process.exit(0); }
const dir = resolve(shots);
// A run that shoots pairs starts the folder over; a plain run only refreshes the pictures and the page,
// so the pairs and index.html shot before stay.
if (flags.has('--png')) await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
const pictures = [];
for (const f of (await readdir(dir)).filter(f => f.endsWith('.png')).sort()) {
  const buf = await readFile(join(dir, f));
  pictures.push({ name: f.slice(0, -4), w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) });
  await copyFile(join(dir, f), join(out, f.slice(0, -4) + tag + '.png'));
}

const page = `<!doctype html>
<meta charset="utf-8">
<title>compare: ${pen}</title>
<style>
  body { margin: 0; background: #20232a; color: #d8dbe2; font: 13px/1.45 -apple-system, sans-serif; }
  h1 { margin: 0; padding: 16px 20px 4px; font-size: 17px; }
  #sum { padding: 0 20px 14px; color: #aab0bd; }
  .row { display: flex; gap: 20px; align-items: flex-start; padding: 14px 20px 18px; border-top: 1px solid #343842; }
  .row h2 { margin: 0 0 6px; font: 600 12px ui-monospace, monospace; color: #fff; }
  .col { flex: none; }
  .col img, .col iframe { display: block; border: 0; background: #000; }
  .note { padding: 12px 20px; color: #aab0bd; }
  .note code { color: #d8dbe2; }
  body.one .row { border: 0; padding: 12px; } body.one h1, body.one #sum, body.one .note { display: none; }
</style>
<h1>${pen}: each picture beside the moment that draws it</h1>
<div class="note">${lines}</div>
<div id="sum">drawing the moments...</div>
<div id="rows"></div>
<div id="rest"></div>
<script type="module">
const PEN = ${JSON.stringify(pen)}, SCALE = ${SCALE}, PICTURES = ${JSON.stringify(pictures)}, TAG = ${JSON.stringify(tag)}, PALETTE = ${JSON.stringify(palette)};
// The address of a moment, in the colours of its picture where PALETTE says so.
const themed = (name, at) => PALETTE ? Object.assign({}, at, { url: at.url + '&theme=' + PALETTE + (name.startsWith('light-') ? '-light' : '-dark') }) : at;
const q = new URLSearchParams(location.search);
const only = q.get('only');
if (only) document.body.className = 'one';
const probe = document.createElement('iframe');
probe.style.cssText = 'position:fixed;left:-9999px;top:0;width:300px;height:200px;border:0';
probe.src = '/stage.html?pen=' + PEN + '&bare=1&w=300&h=200&shot=1';
document.body.append(probe);
const spec = await new Promise((done, fail) => {
  let n = 0;
  (function look() {
    const p = probe.contentWindow && probe.contentWindow.BM && probe.contentWindow.BM.pen;
    if (p) return done(p);
    if (++n > 1200) return fail(new Error('the pen does not say which moments it has'));
    requestAnimationFrame(look);
  })();
}).catch(e => { document.getElementById('sum').textContent = String(e.message); throw e; });
const has = new Set(spec.moments);
const names = new Set(PICTURES.map(p => p.name));
const matched = PICTURES.filter(p => has.has(p.name));
const loose = PICTURES.filter(p => !has.has(p.name)).map(p => p.name);
const orphans = spec.moments.filter(m => !names.has(m));
const el = (tag, css, kids = []) => { const e = document.createElement(tag); if (css) e.style.cssText = css; e.append(...kids); return e; };
const text = (tag, t) => Object.assign(document.createElement(tag), { textContent: t });
if (!only) document.getElementById('sum').textContent =
  PICTURES.length + ' pictures: ' + matched.length + ' drawn by a moment, ' + loose.length + ' without a moment; ' + orphans.length + ' moments without a picture.';
for (const p of matched) {
  if (only && only !== p.name) continue;
  const w = p.w / SCALE, h = p.h / SCALE;
  const img = Object.assign(document.createElement('img'), { src: '/target/compare/' + PEN + TAG + '/' + p.name + TAG + '.png', width: w, height: h });
  const at = themed(p.name, spec.url(p.name, w, h));
  // A pair shot for the files shows the moment's own picture (shot just before), not a second live frame that may not have painted.
  const frame = only
    ? Object.assign(document.createElement('img'), { src: '/target/compare/' + PEN + TAG + '/' + p.name + '-new' + TAG + '.png', width: at.w, height: at.h })
    : Object.assign(document.createElement('iframe'), { src: '/' + at.url, width: at.w, height: at.h });
  // A pair shot for the files: a moment is shown as it stands, not in the middle of coming in.
  if (only) frame.addEventListener('load', () => { const d = frame.contentDocument; if (d) d.head.append(Object.assign(d.createElement('style'), { textContent: '*, *::before, *::after { animation: none !important; transition: none !important; }' })); });
  const row = el('div', '', []);
  row.className = 'row';
  const left = el('div', '', [text('h2', p.name + '.png  (' + w + ' x ' + h + ')'), img]);
  const right = el('div', '', [text('h2', 'moment ' + p.name + (at.w !== w || at.h !== h ? '  (in the window: ' + at.w + ' x ' + at.h + ')' : '')), frame]);
  left.className = right.className = 'col';
  row.append(left, right);
  document.getElementById('rows').append(row);
}
const rest = document.getElementById('rest');
const list = (title, items) => { const d = el('div'); d.className = 'note'; d.append(text('b', title + ' (' + items.length + '): ')); items.forEach((n, i) => d.append(Object.assign(text('code', n), {}), document.createTextNode(i < items.length - 1 ? ', ' : ''))); return d; };
if (!only) { rest.append(list('Pictures with no moment', loose), list('Moments with no picture', orphans)); }
const pre = Object.assign(document.createElement('pre'), { id: 'spec', hidden: true, textContent: JSON.stringify({ matched: matched.map(p => ({ name: p.name, w: p.w / SCALE, h: p.h / SCALE })), loose, orphans, url: Object.fromEntries(matched.map(p => [p.name, themed(p.name, spec.url(p.name, p.w / SCALE, p.h / SCALE))])) }) });
document.body.append(pre);
</script>
`;
await writeFile(join(root, 'target', 'compare', pen + tag + '.html'), page);

const server = await serve(+(process.env.PORT || 0) || 0);
const address = `${server.url}/target/compare/${pen}${tag}.html`;
console.log(`wrote target/compare/${pen}${tag}.html (${pictures.length} pictures)`);

async function chrome() {
  if (process.env.CHROME) return process.env.CHROME;
  for (const c of ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'google-chrome', 'chromium', 'chromium-browser']) {
    try { await run(c, ['--version']); return c; } catch (e) { /* the next */ }
  }
  throw new Error('no Chrome found: set CHROME');
}
// A screenshot's pixel at (x, y): 8-bit RGB or RGBA, not interlaced (what Chrome writes), unfiltered by hand (node has no PNG reader).
async function pixelsOf(file) {
  const buf = await readFile(file);
  let at = 8, w = 0, h = 0, channels = 0; const idat = [];
  while (at < buf.length) {
    const len = buf.readUInt32BE(at), type = buf.toString('latin1', at + 4, at + 8);
    if (type === 'IHDR') { w = buf.readUInt32BE(at + 8); h = buf.readUInt32BE(at + 12); channels = { 2: 3, 6: 4 }[buf[at + 17]] || 0; if (buf[at + 16] !== 8 || buf[at + 20] !== 0) channels = 0; }
    if (type === 'IDAT') idat.push(buf.subarray(at + 8, at + 8 + len));
    at += 12 + len;
  }
  if (!channels) throw new Error(`${file}: not an 8-bit RGB(A) PNG`);
  const raw = inflateSync(Buffer.concat(idat)), stride = w * channels, px = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, row = y * stride;
    for (let i = 0; i < stride; i++) {
      const a = i >= channels ? px[row + i - channels] : 0, b = y ? px[row - stride + i] : 0, c = y && i >= channels ? px[row - stride + i - channels] : 0;
      const pred = f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : (() => { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; })();
      px[row + i] = (raw[src + i] + pred) & 255;
    }
  }
  return { w, h, px, stride, channels, at: (x, y) => [0, 1, 2].map(k => px[y * stride + x * channels + k]) };
}
// A moment shot while it was still coming in is washed (low contrast, shrunk, a strip of the page's white on an edge): its corners
// are not the picture's corners. Only for PALETTE=pen, where the picture's colours are the moment's. Returns the corners that differ.
async function washedCorners(file, original) {
  if (palette !== 'pen') return [];
  const [mine, pic] = await Promise.all([pixelsOf(file), pixelsOf(original)]);
  const bad = [];
  for (const [fx, fy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const m = mine.at(fx ? mine.w - 2 : 1, fy ? mine.h - 2 : 1), o = pic.at(fx ? pic.w - 2 * SCALE : SCALE, fy ? pic.h - 2 * SCALE : SCALE);
    if (m.reduce((s, v, k) => s + Math.abs(v - o[k]), 0) > 12) bad.push(`(${fx ? 'right' : 'left'}, ${fy ? 'bottom' : 'top'}) ${m} against ${o}`);
  }
  // The corners can agree by chance (a white page veiled with white has white corners): the whole picture, in blocks of 8 px, differs
  // by about 1 level on the screens that are right (at most 1.1 on the 18 of the pens) and by 6.6 and more when veiled.
  const B = 8, bw = Math.floor(Math.min(mine.w, pic.w / SCALE) / B), bh = Math.floor(Math.min(mine.h, pic.h / SCALE) / B);
  const mean = (p, x0, y0, n) => {
    const t = [0, 0, 0];
    for (let y = y0; y < y0 + n; y++) for (let x = x0; x < x0 + n; x++) for (let k = 0; k < 3; k++) t[k] += p.px[y * p.stride + x * p.channels + k];
    return t.map(v => v / (n * n));
  };
  let sum = 0;
  for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
    const a = mean(mine, bx * B, by * B, B), r = mean(pic, bx * B * SCALE, by * B * SCALE, B * SCALE);
    sum += Math.abs(a[0] - r[0]) + Math.abs(a[1] - r[1]) + Math.abs(a[2] - r[2]);
  }
  const avg = sum / (bw * bh * 3);
  if (avg > 3) bad.push(`blocks of the whole picture differ by ${avg.toFixed(1)} levels on average (about 1 when right)`);
  return bad;
}
async function shoot(browser, url, file, w, h, original) {
  // A busy machine can hand back a white picture (a blank PNG is 1 to 6 KB, a real screen over 15 KB), and a moment shot while it
  // still comes in is washed: ask again, up to eight times, then say so and fail the run (a picture that is not the moment at full
  // opacity is not shown as if it were).
  let why = 'stayed blank';
  for (let tries = 0; tries < 8; tries++) {
    const prof = await mkdtemp(join(tmpdir(), 'compare-'));
    try {
      await run(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', `--user-data-dir=${prof}`,
        '--force-device-scale-factor=1', `--window-size=${w},${h}`, `--virtual-time-budget=${4000 + tries * 6000}`, `--screenshot=${file}`, url]).catch(() => {});
    } finally { await rm(prof, { recursive: true, force: true }).catch(() => {}); }
    const size = await stat(file).then((s) => s.size, () => 0);
    if (size <= 9000) { why = 'stayed blank'; continue; }
    const bad = original ? await washedCorners(file, original).catch((e) => [e.message]) : [];
    if (!bad.length) return;
    why = `is not the moment at full opacity: ${bad.join('; ')}`;
  }
  console.error(`ERROR: ${file} ${why}`);
  process.exitCode = 1;
}

if (flags.has('--png')) {
  const browser = await chrome();
  // The page says what it found in <pre id="spec">; headless Chrome, slow on a busy machine, is asked up to six times (three were not always enough: a first run of a pen now and then found nothing).
  let spec;
  for (let tries = 0; !spec && tries < 6; tries++) {
    const prof = await mkdtemp(join(tmpdir(), 'compare-spec-'));
    const { stdout } = await run(browser, ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${prof}`, '--virtual-time-budget=60000', '--dump-dom', address], { maxBuffer: 1 << 26 }).catch(() => ({ stdout: '' }));
    await rm(prof, { recursive: true, force: true }).catch(() => {});
    const found = /<pre id="spec"[^>]*>([\s\S]*?)<\/pre>/.exec(stdout);
    if (found) spec = JSON.parse(found[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
  }
  if (!spec) throw new Error('the compare page did not say which pictures have a moment');
  const jobs = spec.matched.slice();
  const lanes = +(process.env.JOBS || 3);
  await Promise.all(Array.from({ length: lanes }, async () => {
    for (let p; (p = jobs.shift());) {
      await copyFile(join(out, p.name + tag + '.png'), join(out, p.name + '-original' + tag + '.png'));
      const at = spec.url[p.name];
      await shoot(browser, `${server.url}/${at.url}`, join(out, p.name + '-new' + tag + '.png'), Math.ceil(at.w), Math.ceil(at.h), join(out, p.name + tag + '.png'));
      await shoot(browser, `${address}?only=${p.name}`, join(out, p.name + '-pair' + tag + '.png'), Math.ceil(p.w + at.w + 80), Math.ceil(Math.max(p.h, at.h) + 80));
    }
  }));
  await writeIndex(spec.loose, spec.orphans);
  console.log(`shot ${spec.matched.length} pairs into target/compare/${pen}${tag}/ (<name>-original${tag}.png, -new${tag}.png, -pair${tag}.png)`);
  console.log(`no moment (${spec.loose.length}): ${spec.loose.join(' ')}`);
  console.log(`no picture (${spec.orphans.length}): ${spec.orphans.join(' ')}`);
}
if (flags.has('--no-serve')) await server.close();
else console.log(`open ${address}  (Ctrl-C stops the server)`);
