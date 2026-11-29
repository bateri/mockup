// Carrying a pane or a tab with the pointer, no keys held (pane_drag.rs, tab_merge.rs, split.rs).
// A split tab's pane is taken by its header, a tab — a lone pane is its tab — by its row in the
// column or its chip on top. After 4 pt of travel (tabs::DRAG_SLOP) the thing hangs from the
// pointer on a small card and its place stays under a veil; what is under the pointer answers:
//   - the panes of the tab on screen, by split::Tree::zone_at — an 18 pt strip along the area's
//     edge asks for a full-height column or a full-width row (two fifths of the area), the half
//     of a pane nearest the pointer's edge asks for its side (Left, Right, Above, Below), and the
//     middle of a pane of the carried pane's own tab, past 28 % from every edge, a swap. A tab
//     cannot land in itself, and a carried tab never swaps;
//   - a row or chip: its middle lights it, and waited on for 0.55 s (tabs::SPRING_DELAY) its tab
//     opens, so the regions answer there; let go on it, the thing joins that tab beside its
//     focused pane and the selection stays. Its ends are the gap to the next one: let go there,
//     a pane becomes a tab of its own at that place and a tab moves there;
//   - no window: in the app a new window; the demo has one window and says so.
// Esc, or a drop that does nothing, sends the card back to its place (0.2 s) and puts back the
// selection a waited-on row changed. A press on a row selects its tab, as in the app; once the
// carry begins the tab open before the press comes back, since that is where a carried tab lands
// (TabBar::selected_before). Nothing moves while carrying: the window is rebuilt once, on the drop.
(function () {
  const BM = globalThis.BM;
  const { h, svg, ink, T, P, K, Win } = BM;
  const SLOP = 4, SPRING = 550, FLY = 200;
  const CARD_OFFSET = 16, CARD_HEADER = 24, CARD_CORNER = 9, OUTLINE_INSET = 4;
  const EDGE_STRIP = 18, EDGE_SHARE = 0.4, SWAP_CORE = 0.28;
  const CORNER = K.CORNER - 8; // card::corner_pt: a region is where a card will stand
  const SIDES = { left: 'Left', right: 'Right', up: 'Above', down: 'Below' };

  const nearest = list => list.reduce((m, e) => (e[0] < m[0] ? e : m));
  // black or white on the accent, whichever contrasts more (pane_drag::ink_on; theme.js on-accent)
  const inkOn = () => 'var(--bt-on-accent)';

  Object.assign(Win.prototype, {
    // a mouse event in the window's own points (the page may scale the window)
    local(ev) {
      const r = this.root.getBoundingClientRect(), s = r.width / this.o.w;
      return { x: (ev.clientX - r.left) / s, y: (ev.clientY - r.top) / s };
    },
    sideShown() { return !this.o.top && this.o.side; },
    contentAt() { const side = this.sideShown(); return { x: side ? this.o.sideW : 0, y: side ? 0 : K.TR }; },

    // A press that may become a carry: the gesture is the window's from here (pane_drag's monitor).
    armCarry(ev, what) {
      if (!this.o.live) return;
      const g = { what, from: this.local(ev), started: false, before: this.pressBefore != null ? this.pressBefore : this.o.sel };
      this.pressBefore = null;
      const move = e => this.carryMove(g, e);
      const up = e => this.carryUp(g, e);
      const key = e => { if (e.key === 'Escape' && g.started) { e.preventDefault(); this.carryEnd(g, null); } };
      g.off = () => { removeEventListener('mousemove', move, true); removeEventListener('mouseup', up, true); removeEventListener('keydown', key, true); };
      addEventListener('mousemove', move, true);
      addEventListener('mouseup', up, true);
      addEventListener('keydown', key, true);
    },
    carryMove(g, e) {
      const at = this.local(e);
      if (!g.started) {
        if (Math.hypot(at.x - g.from.x, at.y - g.from.y) < SLOP) return;
        this.carryStart(g);
      }
      e.preventDefault();
      g.at = at;
      this.carryRead(g);
      this.paintCarry(g);
    },
    carryUp(g, e) {
      if (!g.started) { g.off(); return; }
      e.preventDefault(); e.stopPropagation();
      g.at = this.local(e);
      this.carryRead(g);
      this.carryEnd(g, g.target);
    },
    carryStart(g) {
      g.started = true;
      this.carried = g;
      this.hideTip && this.hideTip();
      const w = g.what;
      // a tab pulled away gives the screen back to the tab open before the press
      if (w.kind === 'tab' && g.before && g.before !== w.tab.id && this.o.sel === w.tab.id && this.tabs.some(t => t.id === g.before)) {
        this.o.sel = g.before;
        this.render();
      }
      g.home = this.o.sel;
      g.src = this.sourceRect(g);
      const size = g.src ? Win.cardSize(w.kind === 'pane' ? g.src : this.lastPanes.area) : { w: 180, h: 100 };
      g.card = this.carryCard(w.kind === 'pane' ? w.pane.title : this.titleOf(w.tab), size);
      this.layer().appendChild(g.card);
      this.root.style.cursor = 'default';
    },
    layer() {
      if (!this.dragLayer) {
        this.dragLayer = h('div', 'position:absolute;inset:0;z-index:30;pointer-events:none');
        this.marks = h('div', 'position:absolute;inset:0');
        this.dragLayer.appendChild(this.marks);
        this.root.appendChild(this.dragLayer);
      }
      return this.dragLayer;
    },
    // where the carried thing stands, in the window's points: its pane, or its row or chip
    sourceRect(g) {
      const w = g.what;
      if (w.kind === 'pane') {
        const lp = this.lastPanes, c = this.contentAt();
        const r = lp && lp.tab === w.tab ? lp.laid.find(r => r.p === w.pane) : null;
        return r ? { x: c.x + r.x, y: c.y + r.y, w: r.w, h: r.h } : null;
      }
      const it = this.barItems().find(b => b.tab === w.tab);
      return it ? it.rect : null;
    },

    // The rows of the column, or the chips on top, with their places in the window's points.
    barItems() {
      if (this.o.top) {
        const r = this.root.getBoundingClientRect(), s = r.width / this.o.w;
        return [...this.topBar.querySelectorAll('.tchip')].map(el => {
          const b = el.getBoundingClientRect();
          return { tab: this.tabs.find(t => t.id === el.dataset.id), axis: 'x', rect: { x: (b.left - r.left) / s, y: (b.top - r.top) / s, w: b.width / s, h: b.height / s } };
        }).filter(it => it.tab);
      }
      if (!this.sideShown()) return [];
      const top = K.TR, bottom = K.TR + (this.lastListH || 0);
      return this.layout().entries.filter(e => e.kind === 'tab' || e.kind === 'bundle').map(e => ({
        tab: e.tab, axis: 'y', rect: { x: K.EDGE, y: top + e.y - this.scroll, w: this.o.sideW - 2 * K.EDGE, h: e.h }
      })).filter(it => it.rect.y + it.rect.h > top && it.rect.y < bottom);
    },
    // A row or chip under the point: its middle half is the tab, its ends the gaps beside it.
    barAt(x, y) {
      for (const it of this.barItems()) {
        const r = it.rect, half = K.GAP / 2 + 0.5;
        const inX = x >= r.x - (it.axis === 'x' ? half : 0) && x < r.x + r.w + (it.axis === 'x' ? half : 0);
        const inY = y >= r.y - (it.axis === 'y' ? half : 0) && y < r.y + r.h + (it.axis === 'y' ? half : 0);
        if (!inX || !inY) continue;
        const u = it.axis === 'y' ? (y - r.y) / r.h : (x - r.x) / r.w;
        if (u < 0.25) return { kind: 'between', tab: it.tab, after: false, rect: r, axis: it.axis };
        if (u > 0.75) return { kind: 'between', tab: it.tab, after: true, rect: r, axis: it.axis };
        return { kind: 'row', tab: it.tab, rect: r, axis: it.axis };
      }
      return null;
    },
    // split::Tree::zone_at, in the content's points.
    zoneAt(g, x, y) {
      const lp = this.lastPanes;
      if (!lp) return null;
      const { area, laid, tab } = lp;
      if (x < area.x || y < area.y || x >= area.x + area.w || y >= area.y + area.h) return null;
      const w = g.what;
      if (w.kind === 'tab' && w.tab === tab) return { kind: 'own' };
      const own = w.kind === 'pane' && w.tab === tab ? w.pane : null;
      if (own && laid.length === 1) return { kind: 'own' };
      const [depth, side] = nearest([[x - area.x, 'left'], [area.x + area.w - x, 'right'], [y - area.y, 'up'], [area.y + area.h - y, 'down']]);
      if (depth < EDGE_STRIP) {
        const W = area.w * EDGE_SHARE, H = area.h * EDGE_SHARE;
        const rect = side === 'left' ? { x: area.x, y: area.y, w: W, h: area.h }
          : side === 'right' ? { x: area.x + area.w - W, y: area.y, w: W, h: area.h }
          : side === 'up' ? { x: area.x, y: area.y, w: area.w, h: H }
          : { x: area.x, y: area.y + area.h - H, w: area.w, h: H };
        return { kind: 'edge', side, rect, label: side === 'left' || side === 'right' ? 'Full height' : 'Full width' };
      }
      const dist = r => Math.hypot(Math.max(r.x - x, 0, x - (r.x + r.w)), Math.max(r.y - y, 0, y - (r.y + r.h)));
      const r = laid.reduce((m, q) => (dist(q) < dist(m) ? q : m));
      if (own && r.p === own) return { kind: 'own' };
      const u = Math.min(1, Math.max(0, (x - r.x) / r.w)), v = Math.min(1, Math.max(0, (y - r.y) / r.h));
      const [d2, s2] = nearest([[u, 'left'], [1 - u, 'right'], [v, 'up'], [1 - v, 'down']]);
      if (own && d2 > SWAP_CORE) return { kind: 'swap', target: r.p, rect: r, label: 'Swap' };
      const rect = s2 === 'left' ? { x: r.x, y: r.y, w: r.w / 2, h: r.h }
        : s2 === 'right' ? { x: r.x + r.w / 2, y: r.y, w: r.w / 2, h: r.h }
        : s2 === 'up' ? { x: r.x, y: r.y, w: r.w, h: r.h / 2 }
        : { x: r.x, y: r.y + r.h / 2, w: r.w, h: r.h / 2 };
      return { kind: 'beside', target: r.p, side: s2, rect, label: SIDES[s2] };
    },
    carryRead(g) {
      const { x, y } = g.at;
      g.target = null;
      if (x < 0 || y < 0 || x > this.o.w || y > this.o.h) { g.target = { kind: 'window' }; this.spring(g, null); return; }
      const hit = this.barAt(x, y);
      this.spring(g, hit);
      if (hit) { g.target = hit; return; }
      const c = this.contentAt();
      if (x >= c.x && y >= c.y) g.target = this.zoneAt(g, x - c.x, y - c.y);
    },
    // a row waited on opens its tab (TabBar::dwell: the line under it fills meanwhile)
    spring(g, hit) {
      const tab = hit && hit.kind === 'row' && hit.tab.id !== this.o.sel ? hit.tab : null;
      if (tab === g.springTab) return;
      clearTimeout(g.springTimer);
      g.springTab = tab;
      g.springAt = performance.now();
      if (!tab || g.frozen) return;
      g.springTimer = setTimeout(() => {
        if (this.carried !== g || g.springTab !== tab) return;
        this.o.sel = tab.id;
        g.springTab = null;
        this.render();
        this.carryRead(g);
        this.paintCarry(g);
      }, SPRING);
    },

    // ── what the carry draws ──
    paintCarry(g) {
      const m = this.marks || (this.layer(), this.marks);
      m.textContent = '';
      const c = this.contentAt(), w = g.what;
      // the carried pane's place: under a veil of the ground, a dashed outline inside
      const lp = this.lastPanes;
      if (w.kind === 'pane' && lp && lp.tab === w.tab) {
        const r = lp.laid.find(r => r.p === w.pane);
        if (r) m.appendChild(Win.veil({ x: c.x + r.x, y: c.y + r.y, w: r.w, h: r.h }));
      }
      if (w.kind === 'tab') {
        const it = this.barItems().find(b => b.tab === w.tab);
        if (it) m.appendChild(BM.shape(h('div', `position:absolute;left:${it.rect.x}px;top:${it.rect.y}px;width:${it.rect.w}px;height:${it.rect.h}px;background:${ink(T.bg, 0.6)};box-shadow:inset 0 0 0 1px ${ink(T.fg, 0.18)}`), K.ROW_RADIUS));
      }
      const t = g.target;
      if (t && (t.kind === 'beside' || t.kind === 'edge' || t.kind === 'swap')) {
        m.appendChild(Win.region({ x: c.x + t.rect.x, y: c.y + t.rect.y, w: t.rect.w, h: t.rect.h }, t.label));
      }
      if (t && t.kind === 'row') {
        const r = t.rect;
        const lit = BM.shape(h('div', `position:absolute;left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;background:${ink(T.accent, 0.16)};box-shadow:inset 0 0 0 1px ${ink(T.accent, 0.5)}`), K.ROW_RADIUS);
        m.appendChild(lit);
        if (g.springTab === t.tab) {
          // the line under it fills over the wait; a frozen picture shows how far
          const k = g.frozen ? (g.springFill || 0) : Math.min(1, (performance.now() - g.springAt) / SPRING);
          const line = h('div', `position:absolute;left:${r.x + 6}px;top:${r.y + r.h - 3}px;height:2px;border-radius:1px;background:${T.accent};width:${(r.w - 12) * k}px;transition:width ${g.frozen ? 0 : Math.max(0, SPRING * (1 - k))}ms linear`);
          m.appendChild(line);
          if (!g.frozen) requestAnimationFrame(() => { line.style.width = (r.w - 12) + 'px'; });
        }
      }
      if (t && t.kind === 'between') {
        const r = t.rect, gap = K.GAP / 2;
        if (t.axis === 'y') {
          const yy = (t.after ? r.y + r.h + gap : r.y - gap) - 1;
          m.appendChild(h('div', `position:absolute;left:${r.x + 10}px;top:${yy}px;width:${r.w - 14}px;height:2px;border-radius:1px;background:${T.accent}`));
          m.appendChild(h('div', `position:absolute;left:${r.x + 2}px;top:${yy - 3}px;width:6px;height:6px;border-radius:50%;box-sizing:border-box;border:2px solid ${T.accent}`));
        } else {
          const xx = (t.after ? r.x + r.w + gap + 2 : r.x - gap - 2) - 1;
          m.appendChild(h('div', `position:absolute;left:${xx}px;top:${r.y + 4}px;width:2px;height:${r.h - 8}px;border-radius:1px;background:${T.accent}`));
        }
      }
      // the card hangs 16 right of and below the pointer, above it where it would run off
      const card = g.card;
      if (card) {
        const ch = parseFloat(card.style.height);
        const top = g.at.y + CARD_OFFSET + ch > this.o.h ? g.at.y - CARD_OFFSET - ch : g.at.y + CARD_OFFSET;
        card.style.left = (g.at.x + CARD_OFFSET) + 'px';
        card.style.top = top + 'px';
        if (t && t.kind === 'window') {
          const px = Math.max(8, Math.min(this.o.w - 120, g.at.x - 50)), py = Math.max(8, Math.min(this.o.h - 30, g.at.y - 12));
          m.appendChild(Win.pill(px, py, 'New Window', T.accent));
        }
      }
      if (g.frozen) m.appendChild(Win.pointer(g.at.x, g.at.y));
    },

    // ── letting go ──
    carryEnd(g, target) {
      g.off();
      clearTimeout(g.springTimer);
      const landed = this.land(g, target);
      if (landed) {
        if (this.marks) this.marks.textContent = '';
        if (g.card) g.card.remove();
        this.root.style.cursor = '';
        // the click that follows the release is the carry's, not a pane's
        setTimeout(() => { if (this.carried === g) this.carried = null; }, 0);
        return;
      }
      if (target && target.kind === 'window') this.toast('A new window would open here; the demo has only one window.');
      if (this.o.sel !== g.home && this.tabs.some(t => t.id === g.home)) { this.o.sel = g.home; this.render(); }
      if (this.marks) this.marks.textContent = '';
      this.root.style.cursor = '';
      const card = g.card, back = this.sourceRect(g) || g.src;
      if (card && back) {
        card.style.transition = `left ${FLY}ms cubic-bezier(.2,.8,.2,1),top ${FLY}ms cubic-bezier(.2,.8,.2,1),opacity ${FLY}ms`;
        card.style.left = back.x + 'px';
        card.style.top = back.y + 'px';
        card.style.opacity = '0';
      }
      setTimeout(() => { if (card) card.remove(); if (this.carried === g) this.carried = null; }, FLY + 20);
    },
    // The move a drop asks for, carried out on the model (moves::plan's steps): false when it
    // asks for nothing.
    land(g, target) {
      if (!target) return false;
      const w = g.what;
      const block = w.kind === 'pane' ? { p: w.pane } : this.treeOf(w.tab);
      const first = Win.leaves(block)[0];
      // the carried thing leaves its place; a tab left with no pane goes
      const take = () => {
        if (w.kind === 'pane') {
          const rest = Win.removeLeaf(w.tab.tree, w.pane);
          if (rest) { w.tab.tree = rest; Win.settle(w.tab); } else this.tabs.splice(this.tabs.indexOf(w.tab), 1);
        } else this.tabs.splice(this.tabs.indexOf(w.tab), 1);
      };
      const focusOn = (t, p) => { t.focus = this.panesList(t).indexOf(p); };
      if (target.kind === 'beside' || target.kind === 'edge') {
        const t = this.lastPanes.tab;
        take();
        const d = target.side === 'left' || target.side === 'right' ? 'h' : 'v';
        const lead = target.side === 'left' || target.side === 'up';
        if (target.kind === 'beside') {
          const q = target.target;
          t.tree = Win.replaceLeaf(t.tree, q, lead ? { d, a: block, b: { p: q }, r: 0.5 } : { d, a: { p: q }, b: block, r: 0.5 });
        } else {
          t.tree = lead ? { d, a: block, b: t.tree, r: EDGE_SHARE } : { d, a: t.tree, b: block, r: 1 - EDGE_SHARE };
        }
        Win.settle(t);
        focusOn(t, first);
        this.select(t.id);
        return true;
      }
      if (target.kind === 'swap') {
        const t = w.tab, a = w.pane, b = target.target;
        const swap = n => (n.p ? { p: n.p === a ? b : n.p === b ? a : n.p } : { d: n.d, a: swap(n.a), b: swap(n.b), r: n.r });
        t.tree = swap(t.tree);
        Win.settle(t);
        focusOn(t, a);
        this.set({});
        return true;
      }
      if (target.kind === 'row') {
        const x = target.tab;
        if (x === w.tab) return false;
        const sel = this.o.sel;
        take();
        const f = this.panesList(x)[this.paneFocusOf(x)];
        x.tree = Win.replaceLeaf(x.tree, f, { d: 'h', a: { p: f }, b: block, r: 0.5 });
        Win.settle(x);
        // the selection stays, unless the tab it was on is gone
        this.select(this.tabs.some(t => t.id === sel) ? sel : x.id);
        return true;
      }
      if (target.kind === 'between') {
        const x = target.tab;
        if (w.kind === 'tab' && x === w.tab) return false;
        let n;
        if (w.kind === 'pane') { take(); n = Win.tabOf(w.pane, x.g); }
        else { this.tabs.splice(this.tabs.indexOf(w.tab), 1); n = w.tab; n.g = x.g || null; }
        if (!this.tabs.includes(x)) return false;
        this.tabs.splice(this.tabs.indexOf(x) + (target.after ? 1 : 0), 0, n);
        this.select(w.kind === 'pane' ? n.id : this.o.sel);
        return true;
      }
      return false;
    },
    toast(text) {
      if (this.toastEl) this.toastEl.remove();
      const el = h('div', `position:absolute;left:50%;bottom:18px;transform:translateX(-50%);z-index:40;padding:6px 12px;border-radius:8px;background:var(--bt-tip-bg);color:var(--bt-tip-fg);box-shadow:0 0 0 0.5px var(--bt-tip-line),0 6px 18px rgba(0,0,0,0.3);font-size:12px;white-space:nowrap;pointer-events:none;transition:opacity 200ms`, null, [text]);
      this.root.appendChild(el);
      this.toastEl = el;
      setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 220); }, 2200);
    },

    // A still of a carry (`o.carry`): { kind: 'pane' | 'tab', tab, pane (its index), at: [x, y]
    // in the window, spring (how far a waited-on row's line has filled) }.
    paintFrozen() {
      const q = this.o.carry, tab = this.tabs.find(t => t.id === q.tab);
      if (!tab) return;
      const what = q.kind === 'pane' ? { kind: 'pane', tab, pane: this.panesList(tab)[q.pane] } : { kind: 'tab', tab };
      const g = { what, frozen: true, started: true, at: { x: q.at[0], y: q.at[1] } };
      g.src = this.sourceRect(g);
      const size = g.src ? Win.cardSize(what.kind === 'pane' ? g.src : this.lastPanes.area) : { w: 180, h: 100 };
      this.layer();
      if (this.frozenCard) this.frozenCard.remove();
      g.card = this.frozenCard = this.carryCard(what.kind === 'pane' ? what.pane.title : this.titleOf(tab), size);
      this.dragLayer.appendChild(g.card);
      this.carryRead(g);
      if (g.target && g.target.kind === 'row') { g.springTab = g.target.tab; g.springFill = q.spring || 0; }
      this.paintCarry(g);
    },

    // The card that hangs from the pointer (pane_drag::Card): a quarter of the pane's width
    // within 150–230, its proportions below a 24 pt header with the hold at 4 and the name at 24
    // (11.5 medium), corner 9, the ground at 97 % with a line of the ink at 20 %, a shadow 18
    // blur 6 down at 50 %, and a few quiet lines for a terminal's look.
    carryCard(name, size) {
      const card = h('div', `position:absolute;width:${size.w}px;height:${size.h}px;border-radius:${CARD_CORNER}px;background:${ink(T.bg, 0.97)};box-shadow:inset 0 0 0 1px ${ink(T.fg, 0.2)},0 6px 18px rgba(0,0,0,0.5);overflow:hidden;font-family:${BM.SANS}`);
      card.appendChild(Win.grip(4, CARD_HEADER / 2));
      card.appendChild(h('div', `position:absolute;left:24px;right:8px;top:0;height:${CARD_HEADER}px;display:flex;align-items:center;font-size:11.5px;font-weight:500;color:${T.fg};white-space:nowrap;overflow:hidden;text-overflow:ellipsis`, null, [name]));
      card.appendChild(h('div', `position:absolute;left:1px;right:1px;top:${CARD_HEADER}px;height:1px;background:${ink(T.fg, 0.08)}`));
      let y = CARD_HEADER + 10;
      for (const share of [0.62, 0.9, 0.45, 0.74, 0.3]) {
        if (y + 4 > size.h - 6) break;
        card.appendChild(h('div', `position:absolute;left:10px;top:${y}px;width:${(size.w - 20) * share}px;height:3px;border-radius:1.5px;background:${ink(T.dim, 0.4)}`));
        y += 10;
      }
      return card;
    }
  });

  Object.assign(Win, {
    cardSize(r) {
      const w = Math.round(Math.min(230, Math.max(150, r.w * 0.25)));
      const ratio = r.w > 0 ? r.h / r.w : 0.6;
      return { w, h: Math.round(CARD_HEADER + Math.min(120, Math.max(54, w * ratio))) };
    },
    // the carried pane's place: the ground at 78 % over it, a dashed outline 4 inside
    veil(r) {
      const v = h('div', `position:absolute;left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;border-radius:${CORNER}px;background:${ink(T.bg, 0.78)}`);
      const o = svg(r.w, r.h, `0 0 ${r.w} ${r.h}`, 'position:absolute;left:0;top:0', [{ tag: 'rect', x: OUTLINE_INSET + 0.6, y: OUTLINE_INSET + 0.6, width: r.w - 2 * OUTLINE_INSET - 1.2, height: r.h - 2 * OUTLINE_INSET - 1.2, rx: CORNER - OUTLINE_INSET, fill: 'none', stroke: ink(T.fg, 0.35), 'stroke-width': 1.2, 'stroke-dasharray': '5 4' }]);
      v.appendChild(o);
      return v;
    },
    // where it would stand (pane_drag::paint_mark, Lands): the accent at 16 %, a 1.2 line at
    // 90 %, the card's corner, its word on a pill in the middle
    region(r, label) {
      const el = h('div', `position:absolute;left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;box-sizing:border-box;border-radius:${CORNER}px;background:${ink(T.accent, 0.16)};box-shadow:inset 0 0 0 1.2px ${ink(T.accent, 0.9)};display:flex;align-items:center;justify-content:center`);
      el.appendChild(Win.pill(null, null, label, T.accent));
      return el;
    },
    // a word on a rounded fill (pane_drag::pill): 11 semibold, 9 × 3 in
    pill(x, y, text, tone) {
      const pos = x == null ? 'position:relative' : `position:absolute;left:${x}px;top:${y}px`;
      return h('span', `${pos};padding:3px 9px;border-radius:999px;background:${ink(tone, 0.95)};color:${inkOn(tone)};font:600 11px ${BM.SANS};white-space:nowrap`, null, [text]);
    },
    // the pointer, in a still
    pointer(x, y) {
      return svg(14, 21, '0 0 14 21', `position:absolute;left:${x - 1}px;top:${y - 1}px;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.5))`, [{ d: 'M1 1v15.5l3.7-3.4 2.6 6.1 2.6-1.1-2.6-6h5.2Z', fill: '#000', stroke: '#fff', 'stroke-width': 1.1, 'stroke-linejoin': 'round' }]);
    }
  });
})();
