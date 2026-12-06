// Floating panes (set 093, shipped in 0.26.0): a tab's panes on cards
// over its splits, the pane bar's Float/Dock and Minimize, the capsules a minimized pane leaves (in a
// strip under the splits, or at the tab's top right: a setting), and the motions between them. A floating pane is one of the tab's panes (it is in
// panesList, after the splits' panes), so its header, mark and tools are the window's own; it is not in
// the tree, so the splits lay out as before. Its place is a fraction of the tab's area.
//
// In the window: ⌥⌘↩ floats the focused pane or docks it, ⌥⌘M minimizes the focused floating pane (from
// a split pane it shows the last one minimized), ⌥⇧⌘↩ minimizes every floating pane or shows them all,
// ⌃⌥⌘ arrows move a floating pane, ⌃⌘ arrows move its right and bottom edges. A floating card is dragged
// by its header and sized by its edges and corners. New Floating Pane has no key (the kit has a button).
(function () {
  const { h, svg, T, P, K } = BM;
  const Win = BM.Win;

  // The kit's measures (BM.kitSections below); every draw reads them.
  const FP = {
    shadow: 0,      // the card's footing alone, as the app draws it (card.rs); a multiplier for trying a shadow of its own
    edge: 0,        // the app's card has a frame of its own (card.rs: FrameBox), no extra ink; try one with the kit
    rest: 0.22,     // card.rs REST_EDGE: the line round a card at rest, a share of the ink (floating_footing)
    ms: 240,        // a motion's time (from 240 ms, bateri's design rules)
    newW: 55, newH: 60, // a new floating pane, % of the tab
    shrink: 80,     // a floated pane, % of the place it had
    capH: 26,       // a capsule's height
    capGap: 6,      // between two capsules
    capMaxW: 200,   // a capsule's widest
    // The capsules (a setting, [appearance] minimized_panes): "strip", a row of their own under the
    // splits, which slide up to make it; "top_right", gathered over the tab's top right corner under the
    // pane bar, where a terminal's oldest lines are and not its input, which is at the bottom.
    place: 'strip'
  };
  const SETTING = 'appearance.minimized_panes';
  let saidPlace = null;
  // the setting, when the window was given one, else the kit's choice
  function place() {
    const s = globalThis.mock && globalThis.mock.settings;
    const v = s && s[SETTING];
    if (v && v !== saidPlace) { saidPlace = v; FP.place = v; }
    return FP.place;
  }
  const MIN_W = 200, MIN_H = 120;  // split::Limits, roughly: a floating card is never smaller
  const STEP = 0.04;               // ⌃⌥⌘ and ⌃⌘ arrows: a step of the tab

  // ── the model: t.floats = [{ p, x, y, w, h, min, minAt }], back to front ──
  const floats = t => (t && t.floats) || [];
  const floatOf = (t, p) => floats(t).find(f => f.p === p) || null;
  const tiled = t => Win.leaves(t.tree);
  const visible = t => floats(t).filter(f => !f.min);

  // A floating pane is one of the tab's panes, after the splits' panes.
  const panesList = Win.prototype.panesList;
  Win.prototype.panesList = function (t) {
    const ls = panesList.call(this, t);
    return floats(t).length ? ls.concat(floats(t).map(f => f.p)) : ls;
  };

  // The pane bar: Float Pane / Dock Pane is one button, Minimize only on a floating pane.
  const FLOAT_D = 'M2.6 4.25h4.3A1.6 1.6 0 0 1 8.5 5.85v4.3a1.6 1.6 0 0 1-1.6 1.6H2.6A1.6 1.6 0 0 1 1 10.15v-4.3a1.6 1.6 0 0 1 1.6-1.6ZM4.25 4.1V2.85a1.6 1.6 0 0 1 1.6-1.6h3.55a1.6 1.6 0 0 1 1.6 1.6v3.55a1.6 1.6 0 0 1-1.6 1.6H8.6';
  Object.assign(Win.TOOLS, {
    float: { name: 'Float Pane  ⌥⌘↩', d: FLOAT_D },
    dock: { name: 'Dock Pane  ⌥⌘↩', d: FLOAT_D },
    min: { name: 'Minimize Floating Pane  ⌥⌘M', d: 'M3.2 6.4h5.6' }
  });
  Win.toolsFor = n => n > 1 ? ['right', 'down', 'float', 'tab', 'close'] : ['right', 'down', 'float', 'close'];
  const FLOAT_TOOLS = ['right', 'down', 'dock', 'min', 'close'];

  // Decision 3 on a split pane's own gestures: the splits' only pane does not leave them for a tab of its
  // own, and carrying its header carries the tab, as with a tab's only pane.
  const lone = (t, p) => !!t && !floatOf(t, p) && tiled(t).length < 2;
  const armCarry = Win.prototype.armCarry;
  Win.prototype.armCarry = function (ev, what) {
    if (what && what.kind === 'pane' && lone(what.tab, what.pane)) what = { kind: 'tab', tab: what.tab };
    return armCarry.call(this, ev, what);
  };

  const tool = Win.prototype.tool;
  Win.prototype.tool = function (k, w, hgt, color, t, i) {
    const p = t ? this.panesList(t)[i] : null;
    const f = p ? floatOf(t, p) : null;
    if (k === 'tab' && p && lone(t, p)) {
      const b = tool.call(this, k, w, hgt, color, null, i);
      b.classList.add('fpoff');
      if (this.o.live) b.addEventListener('click', ev => { ev.stopPropagation(); refuse(this, 'A tab keeps one pane in its splits'); });
      return b;
    }
    const mine = !!f || k === 'float';
    const b = tool.call(this, k, w, hgt, color, mine ? null : t, i);
    if (!mine || !t) return b;
    const off = k === 'float' && tiled(t).length < 2;
    if (off) b.classList.add('fpoff');
    if (k === 'dock') { b.style.color = T.accent; b.style.background = BM.ink(T.accent, 0.14); }
    if (this.o.live) b.addEventListener('click', ev => {
      ev.stopPropagation();
      if (k === 'float') return off ? refuse(this, 'A tab keeps one pane in its splits') : floatPane(this, t, p);
      if (k === 'dock') return dockPane(this, t, f);
      if (k === 'min') return minimize(this, t, f);
      if (k === 'close') return closeFloat(this, t, f);
      this.toast('A split inside a floating card: not drawn in the mockup');
    });
    return b;
  };

  // ── drawing ──
  const renderPane = Win.prototype.renderPane;
  Win.prototype.renderPane = function (t, side, carded, framed) {
    const strip = t && place() === 'strip' && floats(t).some(f => f.min) ? FP.capH + 8 : 0;
    // the strip comes and goes as the splits slide to their new size (card::slide, as from one pane to two)
    if (t && this.lastPanes && this.lastPanes.tab === t && (t.fpStrip || 0) !== strip && !this.sliding) slide(this, t);
    if (t) t.fpStrip = strip;
    const H = this.o.h;
    this.o.h = H - strip;
    try { renderPane.call(this, t, side, carded, framed); } finally { this.o.h = H; }
    if (!t || !this.lastPanes) return;
    const ls = this.panesList(t), focus = this.paneFocusOf(t);
    if (focus < tiled(t).length) t.fpTiled = focus;
    const area = this.lastPanes.area;
    if (strip && !carded) this.pane.appendChild(h('div', `position:absolute;left:0;right:0;top:${area.y + area.h}px;bottom:0;background:${T.bg};box-shadow:inset 0 1px 0 ${T.sep}`));
    visible(t).forEach((f, k) => this.pane.appendChild(this.floatCard(t, f, ls.indexOf(f.p), focus, area, carded, framed, k)));
    this.capsules(t, area, carded);
    play(this, t);
  };

  const rectOf = (f, area) => ({ x: area.x + f.x * area.w, y: area.y + f.y * area.h, w: f.w * area.w, h: f.h * area.h });

  // `bare`: the card alone, for a resize to put in its place; the window's next drawing wires a whole one.
  Win.prototype.floatCard = function (t, f, i, focus, area, carded, framed, k, bare) {
    f.drawnWith = { carded, framed, k };
    const o = this.o, r = rectOf(f, area), G = K.GUTTER;
    const lit = i === focus && o.focused !== false;
    const s = FP.shadow;
    // a card's footing, and over it the floating card's own shadow; flush panes give it a hairline edge
    const shadow = [lit ? 'var(--bt-foot-focus)' : 'var(--bt-foot-rest)',
      `0 ${10 * s}px ${30 * s}px rgba(0,0,0,${0.16 * s})`, `0 ${2 * s}px ${6 * s}px rgba(0,0,0,${0.10 * s})`];
    // its edge: at rest a line in the ink, a point wide, which tells the card from the pane under it (its
    // ground is that pane's own); the focused card has the focus frame
    shadow.push(!lit ? `0 0 0 1px ${BM.ink(T.fg, FP.rest)}` : carded ? `0 0 0 0.5px ${BM.ink(T.fg, FP.edge)}` : `0 0 0 1px ${T.sep}`);
    const card = h('div', `position:absolute;left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;background:${T.bg};border-radius:${K.CORNER - 8}px;box-shadow:${shadow.join(',')};overflow:hidden;z-index:${10 + k}`, { class: 'pcard fpcard' });
    card.dataset.pid = f.p.id;
    card.dataset.fpid = f.p.id;
    const redraw = () => this.render();
    card.appendChild(BM.Pane.render(f.p, {
      w: r.w, h: r.h, left: G, right: G, top: K.HEAD, tab: t, now: o.now, settings: o.settings || {}, live: o.live, redraw,
      originX: (this.lastPanes.side ? o.sideW : 0) + r.x, focused: lit, dim: false
    }));
    card.appendChild(this.paneHead(t, i, r.w, { focused: lit, hov: o.headHover === i, tools: FLOAT_TOOLS, left: G, right: G, carded: true }));
    card.appendChild(h('div', `position:absolute;inset:0;z-index:2;pointer-events:none;border-radius:inherit;background:var(--bt-card-sheen${lit ? '-focus' : ''});box-shadow:${lit ? 'var(--bt-card-ring-focus)' : 'none'}`));
    if (framed && lit) card.appendChild(h('div', `position:absolute;inset:0;z-index:3;pointer-events:none;border-radius:inherit;box-shadow:inset 0 0 0 2px ${T.focus}`));
    if (!o.live || bare) return card;
    // a press takes the keyboard and brings the card to the front; on the header it carries the card
    card.addEventListener('mousedown', ev => {
      if (ev.button !== 0) return;
      const onTool = ev.target.closest('.ptool,.pquit');
      const onHead = ev.target.closest('.phead') && !onTool;
      if (onHead) { ev.stopPropagation(); ev.preventDefault(); }
      const front = takeKey(this, t, f);
      // A drawing now would take the button from under the pointer, and its click with it.
      if (onTool) { card.style.zIndex = 30; hold(this); this.fpDirty = this.fpDirty || front; return; }
      if (front) this.render();
      if (onHead) { hold(this); drag(this, t, f, ev, 'move', area); }
    }, true);
    // the edges and corners size it
    for (const e of ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']) {
      const hh = h('div', handleCss(e, r, k), { class: 'fphandle' });
      hh.addEventListener('mousedown', ev => { if (ev.button !== 0) return; ev.stopPropagation(); ev.preventDefault(); if (takeKey(this, t, f)) this.render(); hold(this); drag(this, t, f, ev, e, area); });
      this.pane.appendChild(hh);
    }
    return card;
  };

  function handleCss(e, r, k) {
    const T6 = 6, C = 14;
    const cursor = { n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize', ne: 'nesw-resize', sw: 'nesw-resize', nw: 'nwse-resize', se: 'nwse-resize' }[e];
    const x = e.includes('w') ? r.x - T6 / 2 : e.includes('e') ? r.x + r.w - T6 / 2 : r.x + C;
    const y = e.includes('n') ? r.y - T6 / 2 : e.includes('s') ? r.y + r.h - T6 / 2 : r.y + C;
    const w = e === 'n' || e === 's' ? r.w - 2 * C : e.length === 2 ? C : T6;
    const hgt = e === 'e' || e === 'w' ? r.h - 2 * C : e.length === 2 ? C : T6;
    const cx = e.length === 2 ? (e.includes('w') ? r.x - T6 / 2 : r.x + r.w - C + T6 / 2) : x;
    const cy = e.length === 2 ? (e.includes('n') ? r.y - T6 / 2 : r.y + r.h - C + T6 / 2) : y;
    return `position:absolute;left:${cx}px;top:${cy}px;width:${w}px;height:${hgt}px;cursor:${cursor};z-index:${10 + k}`;
  }

  // The capsules: one per minimized card, oldest on the left, the newest at the right end.
  Win.prototype.capsules = function (t, area, carded) {
    const mins = floats(t).filter(f => f.min).sort((a, b) => a.minAt - b.minAt);
    if (!mins.length) return;
    const H = FP.capH, strip = place() === 'strip';
    // in the strip at the splits' right edge; over the tab, 8 in from its right and under the top pane bar
    const y = strip ? area.y + area.h + (carded ? 8 : 4) : area.y + K.HEAD + 8;
    let right = area.x + area.w - (strip ? 0 : 8);
    // over a terminal a capsule stands off it on a floating card's shadow
    const lift = strip ? ',0 2px 6px rgba(0,0,0,0.18)' : ',0 4px 12px rgba(0,0,0,0.30)'; // tab_capsule.rs: (drop, blur) on the ground, over the content
    const last = mins[mins.length - 1];
    [...mins].reverse().forEach(f => {
      const p = f.p, title = p.title;
      const tw = Win.textW(title, 500, 12.5);
      const w = Math.min(FP.capMaxW, Math.ceil(8 + 14 + 6 + tw + 12));
      const x = right - w;
      right = x - FP.capGap;
      const tip = 'Show ' + title + (f === last ? '  ⌥⌘M' : '');
      const cap = h('div', `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${H}px;box-sizing:border-box;padding:0 12px 0 8px;display:flex;align-items:center;gap:6px;border-radius:${H / 2}px;background:${T.bg};box-shadow:var(--bt-foot-rest),0 0 0 0.5px ${BM.ink(T.fg, 0.16)}${lift};font-family:${BM.SANS};cursor:default;z-index:20`, { class: 'fpcap', title: tip, role: 'button', 'aria-label': tip });
      cap.dataset.fpid = p.id;
      const mark = h('span', 'position:relative;flex:none;width:14px;height:14px');
      const ind = p.a && this.agentInd ? this.agentInd(t, p.a) : null;
      mark.appendChild(Win.bareMark(p.ic, ind, 14, T.fg));
      cap.appendChild(mark);
      const text = h('span', `flex:1;min-width:0;overflow:hidden;white-space:pre;font-size:12.5px;font-weight:500;color:${T.fg}`, null, [title]);
      if (tw > w - (8 + 14 + 6 + 12)) { text.style.webkitMaskImage = Win.FADE; text.style.maskImage = Win.FADE; }
      cap.appendChild(text);
      if (this.o.live) cap.addEventListener('click', ev => { ev.stopPropagation(); restore(this, t, f, true); });
      this.pane.appendChild(cap);
    });
  };

  // ── acts ──
  function select(win, t, p) { t.focus = win.panesList(t).indexOf(p); }
  // A press brings the card to the front and gives it the keyboard; true when either changed. The card's
  // place in the list changes as it comes to the front, so its index is asked for after.
  function takeKey(win, t, f) {
    const front = raise(t, f), at = win.panesList(t).indexOf(f.p), took = t.focus !== at;
    t.focus = at;
    return front || took;
  }
  // While the button is down on a card nothing is drawn, the clock's second included: a drawing replaces the
  // button under the pointer (the click is lost) and the card being carried (it stops following).
  const drawn_ = Win.prototype.render;
  Win.prototype.render = function (...a) {
    if (this.fpHeld) { this.fpDirty = true; return; }
    return drawn_.apply(this, a);
  };
  function release(win) {
    win.fpHeld = Math.max(0, (win.fpHeld || 0) - 1);
    if (!win.fpHeld && win.fpDirty) { win.fpDirty = false; win.render(); }
  }
  function hold(win) {
    win.fpHeld = (win.fpHeld || 0) + 1;
    const up = () => {
      removeEventListener('mouseup', up, true);
      removeEventListener('blur', up);
      setTimeout(() => release(win));   // after the click, which comes right behind the mouseup
    };
    addEventListener('mouseup', up, true);
    addEventListener('blur', up);
  }

  // ── where a card stands (floating.rs: Margins, Pull, Area::inside, carried, rest, Layers::clear_spot) ──
  // In points on the panes' layer. split_view.rs: the room it keeps from the tab's edges once let go is the
  // flat cards' own margins under cards, FLOAT_MARGIN_PT under lines; carried, it goes into that room against a
  // spring, never nearer the edge than EDGE_GAP_PT, and within MAGNET_PT of a corner it is drawn in.
  const FLOAT_MARGIN = 8, EDGE_GAP = 3, MAGNET = 24, RESISTANCE = 0.55, LOCK_SHARE = 0.25;
  function ground(win) {
    const lp = win.lastPanes, o = win.o, a = lp.area;
    const W = o.w - (lp.side ? o.sideW : 0), H = o.h - (lp.side ? 0 : K.TR);
    const m = lp.carded
      ? { l: a.x, t: a.y, r: W - a.x - a.w, b: H - a.y - a.h }
      : { l: FLOAT_MARGIN, t: FLOAT_MARGIN, r: FLOAT_MARGIN, b: FLOAT_MARGIN };
    return { W, H, m };
  }
  const resisted = (over, room) => room <= 0 || over <= 0 ? 0 : room * (1 - 1 / (over * RESISTANCE / room + 1));
  // How much of the way to a corner the magnet draws a card this far inside its two lines.
  function drawnIn(inX, inY) {
    const near = Math.max(Math.max(inX, 0), Math.max(inY, 0)) / MAGNET;
    return near >= 1 ? 0 : near <= LOCK_SHARE ? 1 : ((1 - near) / (1 - LOCK_SHARE)) ** 2;
  }
  // One axis: the margin line nearest the card's start, how far inside it, which way is out, how deep the spring goes.
  function lane(start, size, low, high, W) {
    const last = W - high - size;
    if (last < low) return null;
    return start - low <= last - start
      ? { line: low, inward: start - low, out: -1, room: Math.max(low - EDGE_GAP, 0) }
      : { line: last, inward: last - start, out: 1, room: Math.max(high - EDGE_GAP, 0) };
  }
  const shown = (l, start, d) => l.inward >= 0 ? start + (l.line - start) * d : l.line + l.out * resisted(Math.max(-l.inward - MAGNET * d, 0), l.room);
  function carried(win, r) {
    const { W, H, m } = ground(win), x = lane(r.x, r.w, m.l, m.r, W), y = lane(r.y, r.h, m.t, m.b, H);
    if (!x || !y) return { x: clamp(r.x, 0, Math.max(0, W - r.w)), y: clamp(r.y, 0, Math.max(0, H - r.h)), w: r.w, h: r.h };
    const d = drawnIn(x.inward, y.inward);
    return { x: shown(x, r.x, d), y: shown(y, r.y, d), w: r.w, h: r.h };
  }
  function inside(win, r) {
    const { W, H, m } = ground(win);
    const w = Math.min(r.w, Math.max(W - m.l - m.r, 0)), hh = Math.min(r.h, Math.max(H - m.t - m.b, 0));
    return { x: clamp(r.x, m.l, Math.max(W - m.r - w, m.l)), y: clamp(r.y, m.t, Math.max(H - m.b - hh, m.t)), w, h: hh };
  }
  function rest(win, r) {
    const { W, H, m } = ground(win), r2 = inside(win, r), x = lane(r2.x, r2.w, m.l, m.r, W), y = lane(r2.y, r2.h, m.t, m.b, H);
    if (!x || !y || drawnIn(x.inward, y.inward) <= 0) return r2;
    return { x: x.line, y: y.line, w: r2.w, h: r2.h };
  }
  const setRect = (f, r, area) => Object.assign(f, { x: (r.x - area.x) / area.w, y: (r.y - area.y) / area.h, w: r.w / area.w, h: r.h / area.h });
  // Where a new card goes so that it does not cover an open card and hide which is which: where it was meant
  // while no open card stands there, else the first free spot a header's height at a time, right and down, each
  // way turning back at the end of its room. Every spot taken: where it was meant, the new card in front.
  function clearSpot(win, t, r) {
    const area = win.lastPanes.area, { W, H, m } = ground(win), head = K.HEAD;
    const taken = (x, y) => visible(t).some(c => { const q = rectOf(c, area); return Math.abs(q.x - x) < head / 2 && Math.abs(q.y - y) < head / 2; });
    const walk = (at, low, high) => ({ at, step: head, low, high: Math.max(high, low) });
    const next = b => { if (b.at + b.step < b.low || b.at + b.step > b.high) b.step = -b.step; b.at = clamp(b.at + b.step, b.low, b.high); };
    const trip = b => Math.ceil(2 * (b.high - b.low) / head) + 2;
    const x = walk(r.x, m.l, W - m.r - r.w), y = walk(r.y, m.t, H - m.b - r.h);
    for (let n = trip(x) * trip(y); n > 0; n--) {
      if (!taken(x.at, y.at)) return { x: x.at, y: y.at, w: r.w, h: r.h };
      next(x); next(y);
    }
    return r;
  }
  // A new card's place: inside the margins, on a free spot.
  function placed(win, t, f) {
    const area = win.lastPanes.area;
    return setRect(f, clearSpot(win, t, inside(win, rectOf(f, area))), area);
  }
  function raise(t, f) {
    const fs = t.floats, k = fs.indexOf(f);
    if (k === fs.length - 1) return false;
    fs.splice(k, 1); fs.push(f);
    return true;
  }
  function refuse(win, why) { win.toast(why); }
  // The split panes slide from where they stood to where they will stand (the window's own slide).
  function slide(win, t) {
    win.slideNext(t, win.bodiesBefore(t));
    if (win.sliding) win.sliding.secs = FP.ms / 1000;
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function fit(f, area) {
    f.w = clamp(f.w, MIN_W / area.w, 1); f.h = clamp(f.h, MIN_H / area.h, 1);
    f.x = clamp(f.x, 0, 1 - f.w); f.y = clamp(f.y, 0, 1 - f.h);
    return f;
  }

  function newFloat(win, t) {
    const area = win.lastPanes.area;
    const p = Win.newPane(t, 1, null);
    const w = FP.newW / 100, hh = FP.newH / 100;
    const f = placed(win, t, fit({ p, x: (1 - w) / 2, y: (1 - hh) / 2, w, h: hh, min: false }, area));
    t.floats = floats(t).concat([f]);
    select(win, t, p);
    anim = { kind: 'in', pid: p.id };
    win.render();
  }

  function floatPane(win, t, p) {
    if (tiled(t).length < 2) return refuse(win, 'A tab keeps one pane in its splits');
    const lp = win.lastPanes, area = lp.area;
    const r = lp.laid.find(l => l.p === p);
    if (!r) return;
    const s = FP.shrink / 100;
    const f = placed(win, t, fit({ p, x: (r.x - area.x + r.w * (1 - s) / 2) / area.w, y: (r.y - area.y + r.h * (1 - s) / 2) / area.h, w: r.w * s / area.w, h: r.h * s / area.h, min: false }, area));
    slide(win, t);
    t.tree = removeLeaf(t.tree, p);
    Win.settle(t);
    t.zoom = null;
    t.floats = floats(t).concat([f]);
    select(win, t, p);
    anim = { kind: 'flip', pid: p.id, from: { x: r.x, y: r.y, w: r.w, h: r.h } };
    win.render();
  }

  // Decision 6: the pane lands where its middle would drop it, beside the split pane under it.
  function dockPane(win, t, f) {
    const lp = win.lastPanes, area = lp.area, r = rectOf(f, area);
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    const under = lp.laid.find(l => cx >= l.x && cx <= l.x + l.w && cy >= l.y && cy <= l.y + l.h) || lp.laid[0];
    const dx = (cx - (under.x + under.w / 2)) / under.w, dy = (cy - (under.y + under.h / 2)) / under.h;
    const d = Math.abs(dx) >= Math.abs(dy) ? 'h' : 'v', before = (d === 'h' ? dx : dy) < 0;
    slide(win, t);
    t.tree = replaceLeaf(t.tree, under.p, { d, a: before ? { p: f.p } : { p: under.p }, b: before ? { p: under.p } : { p: f.p }, r: 0.5 });
    t.floats = floats(t).filter(x => x !== f);
    Win.settle(t);
    select(win, t, f.p);
    anim = { kind: 'flip', pid: f.p.id, from: r };
    win.render();
  }

  function minimize(win, t, f) {
    if (f.min) return;
    const el = win.pane.querySelector(`.fpcard[data-fpid="${f.p.id}"]`);
    const from = rectOf(f, win.lastPanes.area);
    f.min = true; f.minAt = ++minClock;
    const vis = visible(t);
    // the keyboard goes to the card in front, else to the split pane that had it
    t.focus = vis.length ? win.panesList(t).indexOf(vis[vis.length - 1].p) : Math.min(t.fpTiled || 0, tiled(t).length - 1);
    anim = { kind: 'min', pid: f.p.id, from, ghost: el ? el.cloneNode(true) : null };
    win.render();
  }

  function restore(win, t, f, focus) {
    if (!f.min) return;
    const cap = win.pane.querySelector(`.fpcap[data-fpid="${f.p.id}"]`);
    const from = cap ? { x: cap.offsetLeft, y: cap.offsetTop, w: cap.offsetWidth, h: cap.offsetHeight } : null;
    f.min = false;
    raise(t, f);
    if (focus) select(win, t, f.p);
    anim = from ? { kind: 'grow', pid: f.p.id, from } : null;
    win.render();
  }

  function closeFloat(win, t, f) {
    t.floats = floats(t).filter(x => x !== f);
    const vis = visible(t);
    t.focus = vis.length ? win.panesList(t).indexOf(vis[vis.length - 1].p) : Math.min(t.fpTiled || 0, tiled(t).length - 1);
    win.render();
  }

  // ⌥⌘M: the focused floating pane goes; from a split pane the last one minimized comes back.
  function minimizeKey(win, t) {
    const p = win.panesList(t)[win.paneFocusOf(t)], f = p ? floatOf(t, p) : null;
    if (f && !f.min) return minimize(win, t, f);
    const mins = floats(t).filter(x => x.min).sort((a, b) => a.minAt - b.minAt);
    if (mins.length) return restore(win, t, mins[mins.length - 1], true);
    refuse(win, 'No floating pane');
  }
  // ⌥⇧⌘↩: every floating pane goes, or, with none in view, every one comes back.
  function allKey(win, t) {
    const vis = visible(t);
    if (vis.length) { vis.forEach(f => { f.min = true; f.minAt = ++minClock; }); t.focus = Math.min(t.fpTiled || 0, tiled(t).length - 1); win.render(); return; }
    floats(t).forEach(f => { f.min = false; });
    win.render();
  }
  function floatKey(win, t) {
    const p = win.panesList(t)[win.paneFocusOf(t)], f = p ? floatOf(t, p) : null;
    return f ? dockPane(win, t, f) : floatPane(win, t, p);
  }

  // ── a carry and a sizing, live, written back on release ──
  function drag(win, t, f, ev, edge, area) {
    const start = win.local(ev), f0 = { x: f.x, y: f.y, w: f.w, h: f.h }, r0 = rectOf(f0, area);
    let card = win.pane.querySelector(`.fpcard[data-fpid="${f.p.id}"]`);
    const handles = [...win.pane.querySelectorAll('.fphandle')];
    let moved = false, frame = 0;
    // Sized, what is inside follows: the grid, the dock at its foot, the header's tools. Once a frame, this card only.
    const refill = () => {
      frame = 0;
      if (!card || !card.isConnected) return;
      const { carded, framed, k } = f.drawnWith;
      const fresh = win.floatCard(t, f, win.panesList(t).indexOf(f.p), win.paneFocusOf(t), area, carded, framed, k, true);
      card.replaceWith(fresh);
      card = fresh;
    };
    const move = e => {
      const at = win.local(e), px = at.x - start.x, py = at.y - start.y;
      moved = true;
      if (edge === 'move') setRect(f, carried(win, { x: r0.x + px, y: r0.y + py, w: r0.w, h: r0.h }), area);
      else setRect(f, sized(win, r0, edge, px, py), area);
      const r = rectOf(f, area);
      if (card) Object.assign(card.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
      handles.forEach(x => { x.style.display = 'none'; });
      if (edge !== 'move' && !frame) frame = requestAnimationFrame(refill);
    };
    const up = () => {
      cancelAnimationFrame(frame);
      removeEventListener('mousemove', move);
      removeEventListener('mouseup', up);
      const from = rectOf(f, area), to = edge === 'move' && moved ? rest(win, from) : from;
      setRect(f, to, area);
      win.render();
      if (to.x !== from.x || to.y !== from.y) setTimeout(() => settle(win, f, from, to));
    };
    addEventListener('mousemove', move);
    addEventListener('mouseup', up);
  }
  // The edges an edge grip holds move, stop at the margins and at the least size; the others stay (Area::held_inside).
  function sized(win, r0, edge, px, py) {
    const { W, H, m } = ground(win);
    let l = r0.x, t = r0.y, r = r0.x + r0.w, b = r0.y + r0.h;
    if (edge.includes('w')) l = clamp(l + px, m.l, r - MIN_W);
    if (edge.includes('e')) r = clamp(r + px, l + MIN_W, W - m.r);
    if (edge.includes('n')) t = clamp(t + py, m.t, b - MIN_H);
    if (edge.includes('s')) b = clamp(b + py, t + MIN_H, H - m.b);
    return { x: l, y: t, w: r - l, h: b - t };
  }
  // Let go past its margin or near a corner, the card comes to rest, easing out (split_view: settle_card).
  function settle(win, f, from, to) {
    const el = win.pane.querySelector(`.fpcard[data-fpid="${f.p.id}"]`);
    if (!el || !FP.ms || (win.o.settings || {}).reduceMotion) return;
    win.fpHeld = (win.fpHeld || 0) + 1;
    el.animate([{ left: from.x + 'px', top: from.y + 'px' }, { left: to.x + 'px', top: to.y + 'px' }], { duration: FP.ms, easing: 'cubic-bezier(.33,1,.68,1)' })
      .onfinish = () => release(win);
  }

  // ── the motions ──
  let anim = null, minClock = 0;
  function play(win, t) {
    const a = anim;
    anim = null;
    const s = (win.o.settings || {});
    if (!a || s.reduceMotion || !FP.ms) { if (a && a.ghost) a.ghost.remove(); return; }
    const ease = 'cubic-bezier(.2,.8,.2,1)';
    const flip = (el, from, to, o0) => el.animate([
      { transformOrigin: '0 0', transform: `translate(${from.x - to.x}px,${from.y - to.y}px) scale(${from.w / to.w},${from.h / to.h})`, opacity: o0 },
      { transformOrigin: '0 0', transform: 'none', opacity: 1 }], { duration: FP.ms, easing: ease });
    const box = el => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
    if (a.kind === 'in') {
      const el = win.pane.querySelector(`.fpcard[data-fpid="${a.pid}"]`);
      if (el) el.animate([{ transform: 'scale(0.96)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: FP.ms, easing: ease });
    }
    if (a.kind === 'flip' || a.kind === 'grow') {
      const el = win.pane.querySelector(`.pcard[data-pid="${a.pid}"]`);
      if (el) flip(el, a.from, box(el), a.kind === 'grow' ? 0.4 : 1);
    }
    if (a.kind === 'min' && a.ghost) {
      const cap = win.pane.querySelector(`.fpcap[data-fpid="${a.pid}"]`);
      const g = a.ghost;
      g.style.zIndex = 25;
      g.style.pointerEvents = 'none';
      win.pane.appendChild(g);
      if (!cap) { g.remove(); return; }
      const to = box(cap);
      g.animate([
        { transformOrigin: '0 0', transform: 'none', opacity: 1 },
        { transformOrigin: '0 0', transform: `translate(${to.x - a.from.x}px,${to.y - a.from.y}px) scale(${to.w / a.from.w},${to.h / a.from.h})`, opacity: 0.2 }],
        { duration: FP.ms, easing: ease, fill: 'forwards' }).onfinish = () => g.remove();
      cap.animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], { duration: FP.ms * 1.25 });
    }
  }

  // ── trees ──
  function removeLeaf(n, p) {
    if (n.p) return n;
    if (n.a.p === p) return n.b;
    if (n.b.p === p) return n.a;
    return { d: n.d, a: removeLeaf(n.a, p), b: removeLeaf(n.b, p), r: n.r };
  }
  function replaceLeaf(n, p, by) {
    if (n.p) return n.p === p ? by : n;
    return { d: n.d, a: replaceLeaf(n.a, p, by), b: replaceLeaf(n.b, p, by), r: n.r };
  }

  // Decision 3: the splits keep a pane. Closing the last one lands the card in front, or the last one
  // minimized, in its place.
  const closePane = Win.prototype.closePane;
  Win.prototype.closePane = function (t, p) {
    if (floatOf(t, p)) return closeFloat(this, t, floatOf(t, p));
    if (tiled(t).length === 1 && floats(t).length) {
      const vis = visible(t), mins = floats(t).filter(f => f.min).sort((a, b) => a.minAt - b.minAt);
      const f = vis.length ? vis[vis.length - 1] : mins[mins.length - 1];
      t.tree = { p: f.p };
      t.floats = floats(t).filter(x => x !== f);
      Win.settle(t);
      select(this, t, f.p);
      this.render();
      return;
    }
    return closePane.call(this, t, p);
  };

  // A scene from outside: cards over the splits, the last open one focused. `spec`: [{ title, ic, x, y, w, h, min }].
  function seed(win, t, spec) {
    t.floats = (spec || []).map(s => {
      const p = Win.newPane(t, 1, null);
      p.title = s.title; p.ic = s.ic;
      if (s.term) p.term = s.term;
      return { p, x: s.x, y: s.y, w: s.w, h: s.h, min: !!s.min, minAt: s.min ? ++minClock : 0 };
    });
    const open = visible(t);
    if (open.length) t.focus = win.panesList(t).indexOf(open[open.length - 1].p);
  }

  // ── keys, before the window's own (mock.js lets a prevented key go) ──
  addEventListener('keydown', e => {
    const mock = globalThis.mock, win = mock && mock.win;
    if (!win || !win.lastPanes || !win.lastPanes.tab) return;
    if (/input|textarea|select/i.test((e.target && e.target.tagName) || '')) return;
    const t = win.lastPanes.tab, cmd = e.metaKey, alt = e.altKey, ctl = e.ctrlKey, sh = e.shiftKey;
    const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    let act = null;
    if (cmd && alt && sh && !ctl && e.code === 'Enter') act = () => allKey(win, t);
    else if (cmd && alt && !sh && !ctl && e.code === 'Enter') act = () => floatKey(win, t);
    else if (cmd && alt && !ctl && !sh && e.code === 'KeyM') act = () => minimizeKey(win, t);
    else if (cmd && ctl && arrow) {
      const p = win.panesList(t)[win.paneFocusOf(t)], f = p ? floatOf(t, p) : null;
      if (f && !f.min) act = () => {
        if (alt) { f.x += arrow[0] * STEP; f.y += arrow[1] * STEP; }
        else { f.w += arrow[0] * STEP; f.h += arrow[1] * STEP; }
        fit(f, win.lastPanes.area);
        win.render();
      };
    }
    if (act) { e.preventDefault(); e.stopPropagation(); act(); }
  }, true);

  // a disabled tool keeps its tip and takes no face under the pointer
  document.head.appendChild(h('style', null, null, [
    `.btw.live .ptool.fpoff{opacity:0.35}.btw.live .ptool.fpoff.hot{background:transparent!important;color:${T.dim}!important}` +
    `.btw .fpcap{transition:background-color 80ms}.btw .fpcap:hover{background:${P.hover}!important}`]));

  const win = () => globalThis.mock && globalThis.mock.win;
  const tabOf = w => w && w.lastPanes && w.lastPanes.tab;
  const tab = () => tabOf(win());
  const focusedFloat = () => { const w = win(), t = tab(); if (!t) return null; const p = w.panesList(t)[w.paneFocusOf(t)]; return floatOf(t, p); };
  // what the kit's buttons do, on the selected tab
  const ACTS = {
    new: (w, t) => newFloat(w, t),
    float: (w, t) => floatKey(w, t),
    minimize: (w, t) => minimizeKey(w, t),
    all: (w, t) => allKey(w, t),
    seed: (w, t, spec) => { seed(w, t, spec || (BM.demos && BM.demos.floating)); w.render(); },
    clear: (w, t) => { t.floats = []; t.focus = Math.min(t.fpTiled || 0, tiled(t).length - 1); w.render(); }
  };
  BM.floating = { act: (name, w = win(), arg) => { if (tabOf(w)) ACTS[name](w, tabOf(w), arg); }, floats: () => floats(tab()), measures: FP };
  const act = name => () => BM.floating.act(name);

  BM.kitSections = (BM.kitSections || []).concat([{
      title: 'Floating pane',
      note: '⌥⌘↩ float/dock · ⌥⌘M minimize · ⌥⇧⌘↩ all · ⌃⌥⌘ arrows move · ⌃⌘ arrows resize',
      of: FP,
      rows: [
        { key: 'shadow', label: 'Floating shadow', min: 0, max: 2.5, step: 0.1 },
        { key: 'ms', label: 'Motion', min: 0, max: 600, step: 20, unit: ' ms' },
        { key: 'newW', label: 'New pane width', min: 30, max: 90, step: 1, unit: ' %' },
        { key: 'newH', label: 'New pane height', min: 30, max: 90, step: 1, unit: ' %' },
        { key: 'shrink', label: 'Floated size', min: 50, max: 100, step: 1, unit: ' %' },
        { key: 'capH', label: 'Capsule height', min: 20, max: 34, step: 1, unit: ' pt' },
        { key: 'capGap', label: 'Capsule gap', min: 2, max: 16, step: 1, unit: ' pt' },
        { key: 'capMaxW', label: 'Capsule max width', min: 120, max: 320, step: 4, unit: ' pt' },
        { key: 'place', label: 'Capsule place', choices: [['Strip', 'strip'], ['Top right', 'top_right']] },
        { key: 'edge', label: 'Floating edge', min: 0, max: 0.4, step: 0.02 },
        { key: 'rest', label: 'Edge at rest', min: 0, max: 0.6, step: 0.02 },
        { buttons: [
          ['New Floating Pane', act('new')],
          ['Float / Dock  ⌥⌘↩', act('float')],
          ['Minimize  ⌥⌘M', act('minimize')],
          ['All  ⌥⇧⌘↩', act('all')],
          ['Set up scene', act('seed')],
          ['Remove floats', act('clear')]
        ] }
      ],
      go: [['Focused floating pane', kit => { if (focusedFloat()) kit.toSelected(); }]],
      // the kit's choice is the setting's value, as a user's settings.toml would say it
      apply: () => { const s = globalThis.mock && globalThis.mock.settings; if (s) { s[SETTING] = saidPlace = FP.place; } }
    }]);
})();
