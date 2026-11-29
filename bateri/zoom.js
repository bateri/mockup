// Zoom Pane (Window ▸ Zoom Pane, ⌥⌘.): a tool on a pane's bar that makes the pane fill the room its kind
// has; again, and the others are back. Over bateri/window.js and bateri/floating.js, which it wraps. In the app:
// split_view.rs, zoom_motion.rs, and the rules in split.rs and floating.rs.
//
//   - A split pane fills the splits' area. The other split panes are pushed out past the area's edges,
//     each by the edge of the growing pane it stands at, so the gap between two never changes. The
//     floating cards stay where they are.
//   - A floating pane fills the same area, over the splits. The other floating cards are pushed out of
//     the tab, each the way it stands from the growing one.
//   - Each of the two layers has one zoom of its own. The keyboard going to a pane a zoom hides ends
//     that zoom: the keyboard is never given to a pane out of sight.
(() => {
  'use strict';
  const BM = globalThis.BM, { h, T, K } = BM, Win = BM.Win;

  // The kit's measures; every draw reads them.
  const Z = {
    ms: 240,        // a motion's time (a new motion starts from 240 ms)
    grow: 'edge',   // "edge": the pane's edges move and what is in it stays; "stretch": the pane stretches, as a split's slide does
    tools: 'shown'  // a zoomed pane's tools stay in view ("shown"), or wait for the pointer as on every pane ("hover")
  };
  const EASE = 'cubic-bezier(.2,.8,.2,1)'; // the slides' curve
  const CLEAR = 24;                         // a floating card leaves the tab this far past its edge, its shadow with it

  const floats = t => (t && t.floats) || [];
  const floatOf = (t, p) => floats(t).find(f => f.p === p) || null;
  const tiled = (win, t) => Win.leaves(win.treeOf(t));
  const zoomedFloat = t => floats(t).find(f => f.zoom) || null;
  const isZoomed = (t, p) => { const f = floatOf(t, p); return f ? !!f.zoom : !!t.pzFlat && t.pzFlat === p.id; };

  // ── the tool: two arrows along one diagonal, apart to zoom and together to come back ──
  Object.assign(Win.TOOLS, {
    zoom: { name: 'Zoom Pane  ⌥⌘.', d: 'M4.9 1.75H1.75V4.9M1.9 1.9 5.1 5.1M7.1 10.25h3.15V7.1M10.1 10.1 6.9 6.9' },
    unzoom: { name: 'Unzoom Pane  ⌥⌘.', d: 'M5.1 2.1v3h-3M4.95 4.95 1.75 1.75M6.9 9.9v-3h3M7.05 7.05l3.2 3.2' }
  });
  const ALONE = 'The splits’ only pane already fills the tab';

  // It stands left of Close on every pane, a split one and a floating one alike: one place to reach for.
  const paneHead = Win.prototype.paneHead;
  Win.prototype.paneHead = function (t, i, w, q) {
    const tools = (q.tools || []).slice();
    const p = this.panesList(t)[i];
    const on = !!p && isZoomed(t, p);
    if (tools.length && p) {
      const at = tools.indexOf('close');
      tools.splice(at < 0 ? tools.length : at, 0, on ? 'unzoom' : 'zoom');
    }
    // A zoomed pane's tools do not wait for the pointer. The lit one says that panes are out of sight
    // and is the way back; standing alone at the bar's end it read as a bar that had lost the others.
    const shown = on && Z.tools === 'shown';
    return paneHead.call(this, t, i, w, Object.assign({}, q, { tools, hov: q.hov || shown }));
  };

  // Outermost over the window's and the floating panes' tools: the inner ones get a bare button.
  const tool = Win.prototype.tool;
  Win.prototype.tool = function (k, w, hgt, color, t, i) {
    if (k !== 'zoom' && k !== 'unzoom') {
      const b = tool.call(this, k, w, hgt, color, t, i);
      // a zoomed card docks and minimizes from the place it had
      if (t && (k === 'dock' || k === 'min')) b.addEventListener('click', () => { const p = this.panesList(t)[i], f = p && floatOf(t, p); if (f && f.zoom) unzoomFloat(f); }, true);
      return b;
    }
    const b = tool.call(this, k, w, hgt, color, null, i);
    b.classList.add('pzoom');
    const p = t ? this.panesList(t)[i] : null;
    if (!p) return b;
    // the splits' only pane has nothing to fill into: dim, as Float is there
    const off = !floatOf(t, p) && tiled(this, t).length < 2;
    if (off) b.classList.add('fpoff');
    if (k === 'unzoom') { b.style.color = T.accent; b.style.background = BM.ink(T.accent, 0.14); }
    if (this.o.live) b.addEventListener('click', ev => {
      ev.stopPropagation();
      if (off) return this.toast && this.toast(ALONE);
      toggle(this, t, p);
    });
    return b;
  };

  // ── the model: t.zoom / t.pzFlat (the splits' zoomed pane), f.zoom + f.back (a card and the place it had) ──
  function unzoomFloat(f) { if (f.back) Object.assign(f, f.back); f.back = null; f.zoom = false; }
  function raise(t, f) { const fs = t.floats, k = fs.indexOf(f); if (k >= 0 && k < fs.length - 1) { fs.splice(k, 1); fs.push(f); } }

  function toggle(win, t, p) {
    const f = floatOf(t, p);
    if (f) {
      if (f.zoom) unzoomFloat(f);
      else {
        for (const x of floats(t)) if (x.zoom) unzoomFloat(x);
        f.back = { x: f.x, y: f.y, w: f.w, h: f.h };
        Object.assign(f, { x: 0, y: 0, w: 1, h: 1, zoom: true });
        raise(t, f);
      }
    } else {
      const flat = tiled(win, t), k = flat.indexOf(p);
      if (flat.length < 2 || k < 0) return;
      const on = t.pzFlat === p.id;
      t.zoom = on ? null : k;
      t.pzFlat = on ? null : p.id;
    }
    t.focus = win.panesList(t).indexOf(p);
    win.set({});
  }

  // ⌥⌘. zooms the pane with the keyboard, whichever kind it is: a pane is handled with ⌥⌘. Before the
  // window's own keys, as floating.js's are.
  addEventListener('keydown', e => {
    const mock = globalThis.mock, w = mock && mock.win;
    if (!w || /input|textarea|select/i.test((e.target && e.target.tagName) || '')) return;
    if (!(e.metaKey && e.altKey && !e.shiftKey && !e.ctrlKey && (e.key === '.' || e.code === 'Period'))) return;
    e.preventDefault();
    e.stopPropagation();
    w.zoomSplit();
  }, true);
  Win.prototype.zoomSplit = function () {
    const t = this.tabs.find(x => x.id === this.o.sel);
    const p = t && this.panesList(t)[this.paneFocusOf(t)];
    if (p) toggle(this, t, p);
  };

  // Before a drawing: a zoom whose pane went, was minimized, or lost the keyboard to a pane it hides, ends.
  function normalize(win, t) {
    for (const f of floats(t)) if (f.zoom && f.min) unzoomFloat(f);
    const flat = tiled(win, t), at = win.panesList(t)[win.paneFocusOf(t)];
    const zf = zoomedFloat(t);
    if (zf && at !== zf.p) unzoomFloat(zf);
    if (t.zoom == null) { t.pzFlat = null; return; }
    if (!t.pzFlat) t.pzFlat = flat[t.zoom] ? flat[t.zoom].id : null;
    const k = flat.findIndex(p => p.id === t.pzFlat);
    const ends = k < 0 || flat.length < 2 || (flat.includes(at) && at !== flat[k]);
    t.zoom = ends ? null : k;
    if (ends) t.pzFlat = null;
  }

  // While a card fills the area the other cards wait out of the tab, and no edge sizes the one that fills it.
  const floatCard = Win.prototype.floatCard;
  Win.prototype.floatCard = function (t, f, ...rest) {
    const z = zoomedFloat(t);
    if (z && z !== f) return h('div', 'display:none');
    const had = this.pane.children.length;
    const card = floatCard.call(this, t, f, ...rest);
    if (z) [...this.pane.children].slice(had).forEach(el => { if (el.classList.contains('fphandle')) el.remove(); });
    return card;
  };

  // ── drawing: the picture before and the picture after, and a motion between them when a zoom changed ──
  const rectOf = el => ({ x: parseFloat(el.style.left), y: parseFloat(el.style.top), w: parseFloat(el.style.width), h: parseFloat(el.style.height) });
  const cardsOf = win => [...win.pane.querySelectorAll('.pcard')].filter(el => !el.classList.contains('pzghost'));

  const renderPane = Win.prototype.renderPane;
  Win.prototype.renderPane = function (t, side, carded, framed) {
    if (!t) { this.pzPrev = null; return renderPane.call(this, t, side, carded, framed); }
    normalize(this, t);
    const zf = zoomedFloat(t), flat = t.pzFlat || null, float = zf ? zf.p.id : null;
    const prev = this.pzPrev;
    const still = !Z.ms || !this.o.live || !!(this.o.settings || {}).reduceMotion;
    let begin = null;
    if (prev && prev.tab === t && (prev.flat !== flat || prev.float !== float) && !still) {
      // the cards as they stood: the ones that leave are moved as they were, not drawn again
      const clones = new Map();
      for (const el of cardsOf(this)) {
        const c = el.cloneNode(true);
        c.classList.add('pzghost');
        // as a card at rest: a slide of the splits under way leaves its cards uncut and with no ground
        Object.assign(c.style, { visibility: '', pointerEvents: 'none', overflow: 'hidden', background: T.bg });
        clones.set(el.dataset.pid, c);
      }
      begin = { was: prev, clones };
    }
    renderPane.call(this, t, side, carded, framed);
    if (!this.lastPanes) return;
    const rects = new Map();
    for (const el of cardsOf(this)) rects.set(el.dataset.pid, Object.assign(rectOf(el), { float: el.classList.contains('fpcard') }));
    const now = this.pzPrev = { tab: t, flat, float, rects };
    if (begin) start(this, t, begin, now);
    play(this, t);
  };

  // A split pane beside the growing one moves as far as the edge it stands at: the two never overlap and
  // the gap between them stays. `z` is the zoomed pane at its small size.
  const push = (r, z, a) => ({
    x: r.x >= z.x + z.w - 0.5 ? a.x + a.w - (z.x + z.w) : r.x + r.w <= z.x + 0.5 ? a.x - z.x : 0,
    y: r.y >= z.y + z.h - 0.5 ? a.y + a.h - (z.y + z.h) : r.y + r.h <= z.y + 0.5 ? a.y - z.y : 0
  });
  // A floating card may stand over the growing one, so it has no edge to be pushed by: it leaves the tab
  // through the side it stands on, by its middle from the other's.
  function leave(r, z, room) {
    const dx = r.x + r.w / 2 - (z.x + z.w / 2), dy = r.y + r.h / 2 - (z.y + z.h / 2);
    if (Math.abs(dx) >= Math.abs(dy)) return { x: dx >= 0 ? room.w - r.x + CLEAR : -(r.x + r.w) - CLEAR, y: 0 };
    return { x: 0, y: dy >= 0 ? room.h - r.y + CLEAR : -(r.y + r.h) - CLEAR };
  }

  // The card that comes back from its zoom, as it stood, wears the bar it will have: no tool lit, and the
  // tools gone unless the pointer holds them.
  function unlit(card) {
    const head = card.querySelector('.phead'), z = card.querySelector('.pzoom'), d = z && z.querySelector('path');
    if (head) head.classList.remove('hov');
    if (z) Object.assign(z.style, { color: T.dim, background: '' });
    if (d) d.setAttribute('d', Win.TOOLS.zoom.d);
  }

  function start(win, t, begin, now) {
    const lp = win.lastPanes, o = win.o, was = begin.was;
    // The content, whose edges are the window's and the column's: a floating card leaves through them.
    const room = { w: o.w - (lp.side ? o.sideW : 0), h: o.h - (lp.side ? 0 : K.TR) };
    // A split pane is cut where the splits end, a gap past their area and never past the content: pushed
    // out, it stands exactly there, so nothing of it is left in the capsules' strip or under the column.
    const a = lp.area, gap = lp.carded ? 8 : 1;
    const cut = { l: Math.max(0, a.x - gap), t: Math.max(0, a.y - gap), r: Math.max(0, room.w - a.x - a.w - gap), b: Math.max(0, room.h - a.y - a.h - gap) };
    const m = { tab: t, t0: document.timeline.currentTime, wall: performance.now(), ms: Z.ms, grow: Z.grow, cut, sized: [], out: [], back: [] };
    const layer = (float, a, b) => {
      if (a === b || (a && b)) return;            // from one zoom straight to another: no motion
      const id = b || a, from = was.rects.get(id), to = now.rects.get(id);
      if (!from || !to) return;                   // the pane went with its zoom
      const old = begin.clones.get(id);
      // its tools come in with the zoom unless the pointer had them out already, and go with it
      const hot = !!old && !!old.querySelector('.phead.hot');
      if (!b && old) unlit(old);
      m.sized.push({ id, from, corners: old ? old.style.borderRadius : '', ghost: b ? null : old, tools: !!b && !hot });
      const small = b ? from : to;
      const way = r => float ? leave(r, small, room) : push(r, small, lp.area);
      if (b) { for (const [pid, r] of was.rects) if (pid !== id && r.float === float && !now.rects.has(pid) && begin.clones.get(pid)) m.out.push({ el: begin.clones.get(pid), d: way(r), float }); }
      else for (const [pid, r] of now.rects) if (pid !== id && r.float === float && !was.rects.has(pid)) m.back.push({ id: pid, d: way(r), float });
    };
    layer(true, was.float, now.float);
    layer(false, was.flat, now.flat);
    if (!m.sized.length) return;
    win.pzMotion = m;
    setTimeout(() => finish(win, m), m.ms + 30);
  }

  // Every drawing while the motion runs puts it back on the new cards, by the motion's own start: the
  // clock's second draws the window again in the middle of it.
  function play(win, t) {
    const m = win.pzMotion;
    if (!m) return;
    if (m.tab !== t || (m.frozen == null && performance.now() - m.wall >= m.ms)) return finish(win, m, true);
    const run = (el, frames, fill) => {
      for (const a of el.getAnimations()) if (a.id === 'pz') a.cancel();
      const a = el.animate(frames, { duration: m.ms, easing: EASE, fill });
      a.id = 'pz';
      a.startTime = m.t0;
      if (m.frozen != null) { a.pause(); a.currentTime = m.frozen * m.ms; }
    };
    const find = id => cardsOf(win).find(el => el.dataset.pid === id);
    const box = r => ({ left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
    const moved = d => `translate(${d.x}px,${d.y}px)`;
    const c = m.cut;
    const clips = {
      flat: h('div', `position:absolute;inset:0;pointer-events:none;clip-path:inset(${c.t}px ${c.r}px ${c.b}px ${c.l}px)`, { class: 'pzclip' }),
      float: h('div', 'position:absolute;inset:0;overflow:hidden;pointer-events:none', { class: 'pzclip' })
    };
    const clipOf = g => clips[g.float ? 'float' : 'flat'];
    for (const s of m.sized) {
      const el = find(s.id);
      if (!el) continue;
      const to = rectOf(el);
      const bar = s.tools && Z.tools === 'shown' ? el.querySelector('.ptools') : null;
      if (bar) { const a = bar.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120 }); a.startTime = m.t0; }
      if (m.grow === 'stretch') {
        run(el, [{ transformOrigin: '0 0', transform: `translate(${s.from.x - to.x}px,${s.from.y - to.y}px) scale(${s.from.w / to.w},${s.from.h / to.h})` },
          { transformOrigin: '0 0', transform: 'translate(0px,0px) scale(1,1)' }], 'none');
        continue;
      }
      // Its edges move and what is in it stays, held at the bottom left, where a terminal's input is.
      // Growing, the pane is already as it will be and its edges uncover it; coming back, it is still as
      // it was and its edges cover it, and it is drawn at its own size when they arrive.
      let moving = el, size = to;
      if (s.ghost) { el.style.visibility = 'hidden'; moving = s.ghost; size = s.from; win.pane.appendChild(moving); }
      const body = moving.querySelector('.bt-term');
      if (body) Object.assign(body.style, { inset: 'auto', left: '0', bottom: '0', width: size.w + 'px', height: size.h + 'px' });
      // its corners go with it: a flush pane takes the window's corner only where it reaches one
      const round = (r, corners) => Object.assign(box(r), corners ? { borderRadius: corners } : {});
      run(moving, [round(s.from, s.corners), round(to, el.style.borderRadius)], s.ghost ? 'forwards' : 'none');
    }
    for (const g of m.out) { clipOf(g).appendChild(g.el); run(g.el, [{ transform: moved({ x: 0, y: 0 }) }, { transform: moved(g.d) }], 'forwards'); }
    for (const g of m.back) {
      const el = find(g.id);
      if (!el) continue;
      clipOf(g).appendChild(el);
      run(el, [{ transform: moved(g.d) }, { transform: moved({ x: 0, y: 0 }) }], 'none');
    }
    for (const clip of [clips.flat, clips.float]) if (clip.firstChild) win.pane.appendChild(clip);
    // the focus frame waits the motion out: it would stand at the place the pane has not reached
    if (win.ringEl) win.ringEl.style.visibility = 'hidden';
  }

  function finish(win, m, drawing) {
    if (win.pzMotion !== m || (m.frozen != null && !drawing)) return;
    win.pzMotion = null;
    for (const g of m.out) g.el.remove();
    for (const s of m.sized) if (s.ghost) s.ghost.remove();
    if (win.ringEl) win.ringEl.style.visibility = '';
    if (!drawing) win.render();
  }

  // ── the kit, and a handle for a page that drives it ──
  const win = () => globalThis.mock && globalThis.mock.win;
  function act(which, w = win()) {
    const t = w && w.tabs.find(x => x.id === w.o.sel);
    if (!t) return;
    if (which === 'float') {
      const f = zoomedFloat(t) || floats(t).slice().reverse().find(x => !x.min);
      return f ? toggle(w, t, f.p) : w.toast && w.toast('No floating pane in view');
    }
    const flat = tiled(w, t);
    const p = flat.find(x => x.id === t.pzFlat) || flat[Math.min(t.fpTiled || 0, flat.length - 1)];
    if (flat.length < 2) return w.toast && w.toast(ALONE);
    toggle(w, t, p);
  }
  // Holds the running motion at a share of its way (0–1), for a still of it.
  function freeze(at, w = win()) {
    const m = w && w.pzMotion;
    if (!m) return false;
    m.frozen = at;
    for (const a of document.getAnimations()) if (a.id === 'pz') { a.pause(); a.currentTime = at * m.ms; }
    return true;
  }
  BM.paneZoom = { measures: Z, act, freeze };

  BM.kitSections = (BM.kitSections || []).concat([{
    title: 'Zoom Pane',
    note: 'Hover over a pane’s header: the diagonal arrow left of Close. From the keyboard, ⌥⌘. (period) zooms the pane that has the keyboard.',
    of: Z,
    rows: [
      { key: 'ms', label: 'Motion', min: 0, max: 800, step: 20, unit: ' ms' },
      { key: 'grow', label: 'Growing pane', choices: [['Edges open', 'edge'], ['Stretches', 'stretch']] },
      { key: 'tools', label: 'Tools when zoomed', choices: [['Always shown', 'shown'], ['On hover', 'hover']] },
      { buttons: [
        ['Zoom / unzoom split pane', () => act('flat')],
        ['Zoom / unzoom floating pane', () => act('float')]
      ] }
    ]
  }]);
})();
