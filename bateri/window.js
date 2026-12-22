// A bateri window: the title row, the side column (or the tabs in the title row), the tabs'
// tiles and states, the panes as cards or flush, pane headers. Drawn at the app's own points
// (1 pt = 1 CSS px); the measures are BM.K (tokens.js), the colours the instance's theme
// (theme.js, dom.js). What a pane shows inside is pane.js.
(function () {
  const BM = (globalThis.BM = globalThis.BM || {});
  const { h, svg, ink, mix, T, P, K, ICONS } = BM;

  // tabs::Fit::of — a button in a window corner keeps that corner's centre.
  function fit(corner) {
    const radius = Math.min(Math.max(corner - K.EDGE, K.RADIUS), K.BTN / 2);
    return { radius, inset: Math.max(corner - radius, K.EDGE) };
  }

  // tabs::deck_card: each card behind is 0.88 of the one before, 4 pt further right; the back one
  // stands straight, the front ones turn 2.5° each.
  function deck(step, edges) {
    const e = Math.min(edges, 2), k = Math.min(step, e);
    let dx = 0, scale = 1;
    for (let i = 0; i < k; i++) { const behind = scale * 0.88; dx += 4 + 22 * (scale - behind) / 2; scale = behind; }
    return { dx, scale, turn: 2.5 * (e - k) };
  }

  // The header's glyphs, on a 12-unit grid. Their sizes and strokes are K's (paintButtons).
  const GLYPH = {
    sidebar: [
      { d: 'M2.6 2.25h6.8A1.6 1.6 0 0 1 11 3.85v4.3a1.6 1.6 0 0 1-1.6 1.6H2.6A1.6 1.6 0 0 1 1 8.15v-4.3a1.6 1.6 0 0 1 1.6-1.6Z', fill: 'none', 'stroke-width': 1.25 },
      { d: 'M4.6 2.4v7.2', fill: 'none', 'stroke-width': 1.25 }
    ],
    eye: [
      { d: 'M0.9 6C2.2 3.6 4 2.4 6 2.4S9.8 3.6 11.1 6C9.8 8.4 8 9.6 6 9.6S2.2 8.4 0.9 6Z', fill: 'none', 'stroke-width': 1.25 },
      { tag: 'circle', cx: 6, cy: 6, r: 1.75, fill: 'none', 'stroke-width': 1.25 }
    ],
    plus: [{ d: 'M6 1.5v9M1.5 6h9', fill: 'none', 'stroke-width': 1.6 }]
  };
  function glyph(name, color, size) {
    const s = svg(size, size, '0 0 12 12', 'display:block', GLYPH[name].map(p => Object.assign({ stroke: 'currentColor', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, p)));
    s.style.color = color;
    return s;
  }

  // tabs::edge_angle: the angle, in degrees clockwise from the top, of the ray from a tile's centre to the
  // point `fraction` of the way along its edge. The running line turns by this, so its head keeps an even
  // pace along the edge: turned evenly it would race through the corners.
  function edgeAngle(hw, hh, radius, fraction) {
    const round = Math.min(radius, hw, hh), fw = hw - round, fh = hh - round, Q = Math.PI / 2;
    const pieces = [
      [[0, -hh], [fw, -hh]], [[fw, -fh], -Q], [[hw, -fh], [hw, fh]], [[fw, fh], 0],
      [[fw, hh], [-fw, hh]], [[-fw, fh], Q], [[-hw, fh], [-hw, -fh]], [[-fw, -fh], Math.PI], [[-fw, -hh], [0, -hh]]
    ];
    const isArc = piece => typeof piece[1] === 'number';
    const length = piece => (isArc(piece) ? round * Q : Math.hypot(piece[1][0] - piece[0][0], piece[1][1] - piece[0][1]));
    let left = (((fraction % 1) + 1) % 1) * pieces.reduce((n, piece) => n + length(piece), 0);
    let at = [0, -hh];
    for (const piece of pieces) {
      const run = length(piece);
      if (left <= run) {
        const share = run > 0 ? left / run : 0;
        if (isArc(piece)) { const a = piece[1] + Q * share; at = [piece[0][0] + round * Math.cos(a), piece[0][1] + round * Math.sin(a)]; }
        else at = [piece[0][0] + (piece[1][0] - piece[0][0]) * share, piece[0][1] + (piece[1][1] - piece[0][1]) * share];
        break;
      }
      left -= run;
    }
    return ((Math.atan2(at[0], -at[1]) * 180 / Math.PI) + 360) % 360;
  }
  // One turn of the line as a list of rotations, from the top round to the top again.
  const EDGE_TURN = Array.from({ length: 73 }, (_, i) => {
    if (i === 72) return 360;
    return edgeAngle(11.8, 9.8, 5.8, i / 72);
  });
  BM.EDGE_TURN = EDGE_TURN;
  // A rounded rectangle round (14, 12), its corners the tile's own curve, as a line.
  const ringPath = (halfW, halfH, r, shape) => {
    const n = 2 ** shape, STEPS = 10, corner = (cx, cy, from) => Array.from({ length: STEPS + 1 }, (_, i) => {
      const a = from + (i / STEPS) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
      return `${(cx + r * Math.sign(c) * Math.abs(c) ** (2 / n)).toFixed(2)} ${(cy + r * Math.sign(s) * Math.abs(s) ** (2 / n)).toFixed(2)}`;
    });
    const right = 14 + halfW - r, left = 14 - halfW + r, top = 12 - halfH + r, bottom = 12 + halfH - r;
    return 'M' + [...corner(right, top, -Math.PI / 2), ...corner(right, bottom, 0), ...corner(left, bottom, Math.PI / 2), ...corner(left, top, Math.PI)].join('L') + 'Z';
  };
  // What shows of the running line: nothing ahead of its head, a short soft head, then a tail that thins out.
  const tailMask = degrees => {
    const start = 360 - degrees, SOFT = 8, stops = ['transparent 0deg', `transparent ${start}deg`];
    for (let i = 1; i <= 6; i++) stops.push(`rgba(0,0,0,${((i / 6) ** 2).toFixed(3)}) ${(start + (i / 6) * (degrees - SOFT)).toFixed(1)}deg`);
    return `conic-gradient(from var(--edge-a),${stops.join(',')},transparent 360deg)`;
  };

  // A shell's stock title, what oh-my-zsh and Debian's bash send at every prompt (shell::title_directory).
  // It gives way to the shell's own name (child::shell, Shown::kind on a server): a pane's header says who
  // runs (`zsh`) and the dock's folder row under it says where; a tab's row has no such row under it, so it
  // says both, `zsh bateri`, and on a server `zsh prod`. A program's title, a running command's and
  // a tab's own name stay as they are.
  const STOCK = /^([^\s@:]+)@([^\s@:]+): ?(~(?:\/.*)?|\/.*)$/;
  const SHELL = 'zsh';
  const folder = dir => (dir === '~' ? '~' : dir.replace(/\/+$/, '').split('/').pop() || '/');
  function shown(title) {
    const m = STOCK.exec(title || '');
    if (!m) return title;
    const [, , host, dir] = m;
    if (host === BM.term.identity().host) return `${SHELL} ${folder(dir)}`;
    return `${SHELL} ${dir === '~' ? host : `${host} · ${folder(dir)}`}`;
  }

  // OSC 7501's states, named as bateri's cards name them (CardPane::state).
  const STATUS = {
    working: { t: 'Running', ind: 'ring' },
    waiting: { t: 'Asking', ind: 'q' },
    done: { t: 'Finished', ind: 'tick' },
    failed: { t: 'Failed', ind: 'dot' },
    idle: { t: 'Idle', ind: null }
  };

  function ago(ms) {
    const s = Math.max(0, Math.round(ms / 1000));
    if (s < 45) return 'now';
    const m = Math.round(s / 60);
    if (m < 60) return m + 'm';
    return Math.round(m / 60) + 'h';
  }

  class Win {
    // o: { w, h, tabs, groups, sel, side, activity,
    //      details: 'off' | 'smart' | 'always', sideW, warn, live, hover: { button, row },
    //      tip: 'toggle' | 'eye' | 'plus', cmd: bool, frame: bool, bare: bool, onChange,
    //      top: the tabs in the title row (tab_position = "top"), list: its group list open,
    //      zones: what in the title row moves the window, tinted; margin: tabs::DRAG_MARGIN }
    // A tab's programs that report themselves are its `agents`, one per pane; `focus` is the pane
    // with the keyboard.
    constructor(host, o) {
      this.o = Object.assign({ w: 960, h: 600, side: true, activity: false, details: 'smart', panes: 'plain', frame: false, top: false, list: false, zones: false, margin: K.DRAG_MARGIN, sideW: K.SIDE, warn: false, live: false, now: Date.now() }, o);
      this.host = host;
      this.rows = new Map();
      Win.style();
      this.build();
      this.render(true);
    }

    // What lies under the pointer wears `.hot`, not `:hover`: most of a window is drawn anew on every
    // render, and a browser tells a new element it is hovered only some time after it stands there, so
    // `:hover` would drop for a moment and come back through its transition (syncHot).
    static style() {
      if (Win.styled) return;
      Win.styled = true;
      document.head.appendChild(h('style', null, null, [
        `.btw [hidden]{display:none!important}` +
        // tabs::edge_angle's steps, so that the running line's pace along the tile's edge comes out even
        `@property --edge-a{syntax:'<angle>';inherits:false;initial-value:0deg}` +
        `@keyframes edge-turn{${EDGE_TURN.map((a, i) => `${(i / 72 * 100).toFixed(3)}%{--edge-a:${a.toFixed(2)}deg}`).join('')}}` +
        `@keyframes edge-breathe{0%,100%{opacity:.22}50%{opacity:1}}` +
        `.btw .sr{transition:background-color 80ms}` +
        `.btw .sr:not(.on).hot{background:${P.bundleHover}}` +
        `.btw .sr.hot .ttl{color:${T.fg}!important}` +
        // the title row's bar: a chip lights under the pointer and its separators go; × shows
        `.btw.sync .sr,.btw.sync .tchip,.btw.sync .cx,.btw.sync .sep,.btw.sync .ptools,.btw.sync .ptool,.btw.sync .gbtn,.btw.sync .tbtn{transition:none!important}` +
        `.btw .tchip{transition:background-color 80ms}` +
        `.btw .tchip:not(.on).hot{background:${P.hover}}` +
        `.btw .tchip:not(.on).hot .ttl{color:${T.fg}!important}` +
        `.btw .tchip .cx{opacity:0;transition:opacity 120ms}` +
        `.btw.live .tchip.hot .cx{opacity:1}` +
        // × and a group's + have no face: under the pointer only their ink changes
        `.btw .cx.hot{color:${T.fg}!important}` +
        `.btw.live .tally.hot{background:${P.hover}}` +
        `.btw .sep{transition:opacity 80ms}` +
        `.btw .tchip.hot + .sep,.btw .sep:has(+ .tchip.hot){opacity:0!important}` +
        `.btw .tbox.fade{-webkit-mask-image:${Win.FADE};mask-image:${Win.FADE}}` +
        `.btw.live .tchip.hot .tbox,.btw .tchip.hov .tbox{width:var(--busy)!important}` +
        `.btw.live .tchip.hot .tbox:not(.fh),.btw .tchip.hov .tbox:not(.fh){-webkit-mask-image:none;mask-image:none}` +
        `.btw.live .tchip.hot .tbox.fh,.btw .tchip.hov .tbox.fh{-webkit-mask-image:${Win.FADE};mask-image:${Win.FADE}}` +
        `.btw .tchip.hov .cx{opacity:1}` +
        // a pane's header: its tools show under the pointer and the title gives them its room the
        // way a chip's does
        `.btw .phead .ptools{opacity:0;transition:opacity 120ms}` +
        `.btw.live .phead.hot .ptools,.btw .phead.hov .ptools{opacity:1}` +
        `.btw .ptbox.fade{-webkit-mask-image:${Win.FADE};mask-image:${Win.FADE}}` +
        `.btw.live .phead.hot .ptbox,.btw .phead.hov .ptbox{width:var(--busy)!important}` +
        `.btw.live .phead.hot .ptbox:not(.fh),.btw .phead.hov .ptbox:not(.fh){-webkit-mask-image:none;mask-image:none}` +
        `.btw.live .phead.hot .ptbox.fh,.btw .phead.hov .ptbox.fh{-webkit-mask-image:${Win.FADE};mask-image:${Win.FADE}}` +
        // a pane's name as its handle (tab_head HANDLE_*, Pill): with the pointer on the mark and the title a
        // pill comes round them and the mark eases into the carry's glyph; Reduce Motion fades only
        `.btw .phead .pname{opacity:0;transform:scale(${K.HANDLE_SWELL});transition:opacity ${K.HANDLE_SECS}ms ${Win.HANDLE_CURVE},transform ${K.HANDLE_SECS}ms ${Win.HANDLE_CURVE}}` +
        `.btw .phead .plead,.btw .phead .pcarry{transform-origin:center;transform-box:fill-box;transition:opacity ${K.HANDLE_SECS}ms ${Win.HANDLE_CURVE},transform ${K.HANDLE_SECS}ms ${Win.HANDLE_CURVE}}` +
        `.btw .phead .pcarry{opacity:0;transform:scale(${K.HANDLE_GROW})}` +
        `.btw.live .phead:has(> .pzone.hot) .pname{opacity:1;transform:none}` +
        `.btw.live .phead:has(> .pzone.hot) .plead{opacity:0;transform:scale(${K.HANDLE_GROW})}` +
        `.btw.live .phead:has(> .pzone.hot) .pcarry{opacity:1;transform:none}` +
        `.btw.sync .pname,.btw.sync .plead,.btw.sync .pcarry{transition:none!important}` +
        `@media (prefers-reduced-motion: reduce){.btw .phead .pname,.btw .phead .plead,.btw .phead .pcarry{transform:none!important}}` +
        `.btw .ptool{transition:background-color 80ms,color 80ms}` +
        `.btw.live .ptool.hot{background:${P.closeHover}!important;color:${T.fg}!important}` +
        `.btw.live .pquit.hot{background:${P.closeHover}!important}` +
        `.btw .rx.hot{color:${T.fg}!important}` +
        `.btw .gbtn,.btw .tbtn{transition:background-color 80ms}` +
        `.btw .gbtn.hot,.btw .tbtn.hot{background:${P.buttonHover}!important}` +
        `.btw .tbtn.hot{color:${T.fg}!important}` +
        `.btw .grow{border-radius:6px}` +
        `.btw .grow.hot{background:${P.hover}}`
      ]));
    }

    get tabs() { return this.o.tabs; }

    // ── a tab's panes ──
    // A tab's panes are a tree of splits (split::Tree): a leaf { p } holds a pane, a split
    // { d: 'h' | 'v', a, b, r } two subtrees, `r` the first one's share. A pane is
    // { id, a (its agent, or null), ic, title, host, dir, cmd }. The data gives a tab its agents and
    // a count (`panes`); the tree is built from them, side by side, and rebuilt when they change
    // from outside (a second Claude joins, the tab is split); a move writes both back.
    treeOf(t) {
      const ags = t.agents || [];
      const want = Math.max(t.panes || 1, ags.length);
      if (t.tree) {
        const ls = Win.leaves(t.tree), had = ls.filter(p => p.a).map(p => p.a);
        if (ls.length === want && had.length === ags.length && had.every((a, k) => a === ags[k])) return t.tree;
      }
      const old = t.tree ? Win.leaves(t.tree) : [];
      const ps = ags.map((a, i) => old.find(p => p.a === a) || Win.newPane(t, i, a));
      const shells = old.filter(p => !p.a);
      for (let i = ps.length; i < want; i++) ps.push(shells.shift() || Win.newPane(t, i, null));
      t.tree = Win.chain(ps, 'h');
      return t.tree;
    }
    static leaves(n, out = []) { if (n.p) out.push(n.p); else { Win.leaves(n.a, out); Win.leaves(n.b, out); } return out; }
    // panes side by side along `d`, in equal shares
    static chain(ps, d) { return ps.length === 1 ? { p: ps[0] } : { d, a: { p: ps[0] }, b: Win.chain(ps.slice(1), d), r: 1 / ps.length }; }
    static newPane(t, i, a) {
      const id = 'p' + (Win.pid = (Win.pid || 0) + 1);
      let p;
      if (a) p = { id, a, ic: a.ic || t.ic, title: a.title || t.t };
      else {
        const host = t.host || t.paneHost || BM.term.identity().host;
        const dir = t.dir || (t.t.includes(':') ? t.t.split(':')[1].trim() || '~' : '~');
        p = i === 0
          ? { id, a: null, ic: t.ic, title: t.t, host, dir, cmd: t.id === 'dpen' ? 'npx dockerpen' : null, term: t.term }
          : { id, a: null, ic: 'prompt', title: `${BM.term.identity().user}@${host}:${dir}`, host, dir, cmd: null };
        // A shell on a server wears the server's mark (identity::decide).
        if (host !== BM.term.identity().host && p.ic === 'prompt') p.ic = 'server';
      }
      // Every reader of a pane's name follows: `title` is what the shell said, read through the rule.
      let said = p.title;
      Object.defineProperty(p, 'title', { enumerable: true, get: () => shown(said), set: v => { said = v; } });
      p.stock = () => STOCK.test(said || '');
      return p;
    }
    panesList(t) { return Win.leaves(this.treeOf(t)); }
    // after a move: the agents and the count follow the tree, so the data's readers see the move
    static settle(t) {
      const ls = Win.leaves(t.tree);
      t.agents = ls.filter(p => p.a).map(p => p.a);
      t.panes = ls.length;
      t.focus = Math.min(t.focus || 0, ls.length - 1);
    }
    agentsOf(t) { this.treeOf(t); return t.agents || []; }
    panesOf(t) { return this.panesList(t).length; }
    // the pane with the keyboard, in tree order; a pane need not hold an agent
    paneFocusOf(t) { return Math.min(t.focus || 0, this.panesOf(t) - 1); }
    // the focused pane's agent among the tab's agents (the one Activity's rows pick)
    focusOf(t) { const k = this.agentsOf(t).indexOf(this.panesList(t)[this.paneFocusOf(t)].a); return k < 0 ? 0 : k; }
    frontOf(t) { const a = this.agentsOf(t); return a.length > 1 ? a[this.focusOf(t)] : null; }
    // the agent a one-line row speaks for: the one asking, else the one with the keyboard
    leadOf(t) { const a = this.agentsOf(t); return a.find(x => x.st === 'waiting') || a[this.focusOf(t)] || null; }
    // a tab is named and marked by its focused pane (TerminalTab::title, emblem)
    icOf(t) { return this.panesList(t)[this.paneFocusOf(t)].ic; }
    titleOf(t) { return t.custom || this.panesList(t)[this.paneFocusOf(t)].title; }
    // The server the tab's focused pane stands on and the colour the dock gives it; none on this computer.
    remoteOf(t) {
      const pane = this.panesList(t)[this.paneFocusOf(t)];
      if (pane.a) return null;
      const { remote } = BM.term.of(pane, t);
      return remote ? { host: remote.host, tone: BM.remoteTone(remote.mark), marked: !!remote.mark } : null;
    }
    // A tab's name where it stands: the shell's in the title's ink and the place a step quieter, a server's
    // name in the colour the dock gives it; a program's view (`who`) the program and, quieter, what it shows. A
    // row that does not write the server's name keeps it in its tip.
    speakTitle(span, t, title, strong) {
      const text = String(title), remote = this.remoteOf(t);
      const tip = span.closest('[title]');
      if (remote && tip && !text.includes(remote.host)) tip.title = `${text} · ${remote.host}`;
      const who = t.who || SHELL;
      if (!text.startsWith(who + ' ')) return;
      span.textContent = who;
      span.appendChild(h('span', `font-weight:${Math.min(K.TITLE_ON, K.TITLE_OFF)};color:${remote && !t.who ? remote.tone : strong ? T.dim : T.quiet}`, null, [text.slice(who.length)]));
    }
    agentInd(t, a) {
      // a finish and a failure show until the tab is looked at (tabs::passage: 0.6 s after)
      if (a.st === 'done' || a.st === 'failed') return a.seen ? null : a.st === 'done' ? 'tick' : 'dot';
      // a blocked program's question shows while its tab is not on screen
      if (a.st === 'waiting' && t.id === this.o.sel) return null;
      return STATUS[a.st] ? STATUS[a.st].ind : null;
    }
    // The badge an agent's tile wears in Activity: what its pane reports, as a chip says it of the tab;
    // running has no ring, the status line says it.
    agentBadge(t, a) {
      const ind = this.agentInd(t, a);
      return ind === 'ring' ? null : ind;
    }
    // How long the tab's oldest running program or command has run, in ms: what its ring's phase reads.
    runningAge(t) {
      const now = Date.now(), starts = [];
      for (const p of this.panesList(t)) {
        if (p.a && p.a.st === 'working' && p.a.at) starts.push(p.a.at);
        if (!p.a && p.term && p.term.blocks) for (const b of p.term.blocks) if (b.state === 'running' && b.started) starts.push(b.started);
      }
      return starts.length ? Math.max(0, now - Math.min(...starts)) : 0;
    }
    // the most urgent of the tab's signals (tabs::indicator): a question, running, failed, finished
    indOf(t) {
      // a full-screen program is not "running" (tabs::ring_running): it would read as loading for as long as it is open
      const busy = this.panesList(t).some(p => !p.a && p.term && p.term.kind === 'shell' && p.term.busy && !p.term.alt);
      const all = this.agentsOf(t).map(a => this.agentInd(t, a)).concat([t.ind || null, busy ? 'ring' : null]);
      for (const k of ['q', 'ring', 'dot', 'tick']) if (all.includes(k)) return k;
      return null;
    }

    // ── what is under the pointer ──
    // The chain from the element under the pointer up to the window wears `.hot`. After a render the same
    // point is asked again in the same task, so a new element has it in its first style: no transition runs
    // and nothing blinks.
    setHot(target) {
      const chain = [];
      for (let n = target; n && n !== this.root && n.classList; n = n.parentElement) chain.push(n);
      for (const n of this.hotEls || []) if (!chain.includes(n)) n.classList.remove('hot');
      for (const n of chain) n.classList.add('hot');
      this.hotEls = chain;
    }
    syncHot() {
      if (!this.pointer || !this.root.isConnected) return;
      // Asking the point lays the new elements out, unlit: `.sync` keeps their fades from running while they
      // take the state they had, and the flush settles them there before the fades are allowed again.
      this.root.classList.add('sync');
      const at = document.elementFromPoint(this.pointer.x, this.pointer.y);
      this.setHot(at && this.root.contains(at) ? at : null);
      void getComputedStyle(this.root).opacity;
      void this.root.offsetHeight;
      this.root.classList.remove('sync');
    }

    // ── state changes (the live prototype) ──
    set(patch) { Object.assign(this.o, patch); this.render(); if (this.o.onChange) this.o.onChange(this); }
    select(id, focus) {
      const t = this.tabs.find(x => x.id === id);
      if (!t) return;
      this.o.sel = id;
      (this.lastIn = this.lastIn || {})[t.g || ''] = id;
      // `focus` comes from an Activity row: an agent's index; the tab keeps its pane's
      if (focus != null) { const k = this.panesList(t).findIndex(p => p.a === this.agentsOf(t)[focus]); t.focus = k < 0 ? 0 : k; }
      // a finished or failed badge goes 0.6 s after the tab is looked at (LOOKED_HOLD); a question
      // stays until it is answered
      if (this.agentsOf(t).some(a => (a.st === 'done' || a.st === 'failed') && !a.seen) || t.ind === 'tick' || t.ind === 'dot') {
        setTimeout(() => {
          if (this.o.sel !== t.id) return;
          for (const a of this.agentsOf(t)) if (a.st === 'done' || a.st === 'failed') a.seen = true;
          if (t.ind === 'tick' || t.ind === 'dot') t.ind = null;
          this.render();
        }, 600);
      }
      this.render();
      if (this.o.onChange) this.o.onChange(this);
    }
    toggleSide() { this.set({ side: !this.o.side }); }
    // Window ▸ Select Next Split (⌘]): the keyboard goes to the selected tab's other pane
    nextSplit() {
      const t = this.tabs.find(x => x.id === this.o.sel);
      const n = t ? this.panesOf(t) : 1;
      if (n < 2) return;
      t.focus = (this.paneFocusOf(t) + 1) % n;
      this.set({});
    }
    toggleActivity() {
      if (!this.hasAgent()) return; // grey in the View menu
      if (!this.o.side) this.o.side = true;
      this.set({ activity: !this.o.activity });
    }
    newTab(group) {
      const cur = this.tabs.find(t => t.id === this.o.sel);
      const id = 'n' + Date.now();
      const g = group !== undefined ? group : cur ? cur.g : null;
      // A new tab is an empty pane until its shell speaks: no output, its name the folder's.
      const t = { id, t: '~', ic: 'prompt', g, born: true, term: BM.term.shell({ path: BM.term.HOME }) };
      const mates = this.tabs.filter(x => x.g === g);
      const after = group !== undefined ? mates[mates.length - 1] : cur;
      const at = after ? this.tabs.indexOf(after) + 1 : this.tabs.length;
      this.tabs.splice(at, 0, t);
      this.o.sel = id;
      const first = this.panesList(t)[0];
      BM.Arrival.begin(first.term, () => this.render(), { settings: this.o.settings, onPrompt: () => { first.title = t.t = `${BM.term.identity().user}@${BM.term.identity().host}:~`; } });
      this.render();
      requestAnimationFrame(() => requestAnimationFrame(() => { t.born = false; this.render(); }));
      if (this.o.onChange) this.o.onChange(this);
    }
    closeTab(id) {
      const i = this.tabs.findIndex(t => t.id === id);
      if (i < 0 || this.tabs.length < 2) return;
      this.tabs.splice(i, 1);
      if (this.o.sel === id) this.o.sel = (this.tabs[i] || this.tabs[i - 1]).id;
      this.render();
      if (this.o.onChange) this.o.onChange(this);
    }
    // ⌘1–9: the n-th row the column shows; in Activity an agent's row takes its tab and its pane.
    reach(n) { const it = this.listed()[n - 1]; if (it) this.select(it.tab.id, it.i); }

    // ── what the column lists ──
    // A window with no agent has no eye and Show Activity is grey: the list is every tab, and Activity
    // comes back when an agent does (TerminalWindow::side_activity).
    hasAgent() { return this.tabs.some(t => this.agentsOf(t).length > 0); }
    activityOn() { return !!this.o.activity && !!this.o.side && !this.o.top && this.hasAgent(); }
    shown() { return this.activityOn() ? this.tabs.filter(t => this.agentsOf(t).length > 0) : this.tabs; }
    listed() {
      const out = [];
      for (const e of this.layout().entries) {
        if (e.kind === 'tab') out.push({ tab: e.tab, i: null });
        if (e.kind === 'bundle') for (const p of e.parts) out.push({ tab: e.tab, i: p.i });
      }
      return out;
    }

    // Tab Details: Off never, Smart in Activity, Always in both lists.
    detailed() {
      const d = this.o.details;
      return d === 'always' || (d === 'smart' && this.activityOn());
    }
    // A row's height: K.ROW; in Activity a title and its state; with details, under them what the
    // agent asks (or, when it asks nothing, what it said last) and where it works. A tab with no
    // agent keeps one line: its title already says where it is.
    // `same`: the row above in the same tab works in the same place, so this one does not say it.
    itemH(a, same) {
      const top = this.activityOn() ? K.AROW : K.ROW;
      if (!this.detailed() || !a) return top;
      const where = this.whereOf(a) && !same ? K.PLACE_ROW : 0;
      const text = this.said(a) || this.replyOf(a);
      return top + where + (text ? this.askLines(text) * K.ASK_ROW : 0);
    }
    // tabs::ask_lines: one line if it fits the row's text room, else two, cut at the box's foot.
    askLines(text) { return BM.textW(text, 500, 11) <= this.o.sideW - 2 * K.EDGE - 38 - K.END ? 1 : 2; }
    // Where an agent works: its directory's own name (the host's in a remote pane) and the branch.
    whereOf(a) { return [a.dir ? a.dir.split('/').pop() : null, a.branch].filter(Boolean).join(' · '); }
    // What it asks: the `msg` of a blocked report (OSC 7501), which Claude Code fills with the
    // request itself (`approve Bash: …`) — no hook.
    said(a) { return a.st === 'waiting' ? a.msg : null; }
    // What it said when its turn ended (Claude Code's Stop hook, carried by `bateri message`); only
    // where Settings > Agents asks for it, and never while it asks: the question takes its place, so
    // the row does not grow by both.
    replyOf(a) { return this.o.lastReply === true && a && !this.said(a) ? a.reply || null : null; }

    // Side::layout_with, and Activity's rows: a tab with two agents becomes a bundle of two rows on
    // one face.
    layout() {
      const o = this.o, vis = this.shown(), activity = this.activityOn();
      const entries = [];
      let y = K.PAD, any = false;
      const put = t => {
        const ags = this.agentsOf(t);
        if (activity && ags.length > 1) {
          let dy = 0;
          const parts = ags.map((a, i) => {
            const same = i > 0 && this.whereOf(ags[i - 1]) === this.whereOf(a);
            const p = { a, i, dy, same, h: this.itemH(a, same) };
            dy += p.h;
            return p;
          });
          entries.push({ kind: 'bundle', tab: t, y, h: dy, parts });
          y += dy + K.GAP;
        } else {
          const hh = this.itemH(this.leadOf(t));
          entries.push({ kind: 'tab', tab: t, y, h: hh });
          y += hh + K.GAP;
        }
      };
      for (const t of vis.filter(t => !t.g)) { put(t); any = true; }
      for (const g of o.groups || []) {
        const mine = vis.filter(t => t.g === g.id);
        if (activity && !mine.length) continue;
        if (any) y += K.GG;
        entries.push({ kind: 'head', group: g, y, h: K.GROUP_HEAD, count: mine.length });
        y += K.GROUP_HEAD + K.GAP; any = true;
        if (g.open !== false) for (const t of mine) put(t);
      }
      return { entries, total: y - K.GAP + K.PAD };
    }

    // ── building ──
    build() {
      const o = this.o;
      this.root = h('div', `position:relative;width:${o.w}px;height:${o.h}px;border-radius:${K.CORNER}px;overflow:hidden;background:${T.bg};font-family:${BM.SANS};color:${T.fg};user-select:none;-webkit-user-select:none;box-shadow:0 0 0 0.5px var(--bt-win-line),var(--bt-win-shadow)`);
      this.root.className = o.live ? 'btw live' : 'btw';
      if (o.live) {
        this.root.addEventListener('mousemove', ev => { this.pointer = { x: ev.clientX, y: ev.clientY }; this.setHot(ev.target); }, true);
        this.root.addEventListener('mouseleave', () => { this.pointer = null; this.setHot(null); });
      }
      // the ground (Cards): under the whole window, the column too
      this.ground = h('div', `position:absolute;inset:0;opacity:0;transition:opacity 240ms`);
      this.root.appendChild(this.ground);
      // content
      // Cut at the window's edges and not at the column: a card's shadow and its cut fall under the
      // column, which has no ground of its own and is painted over them (window.rs Shade).
      this.content = h('div', `position:absolute;top:0;right:0;bottom:0;transition:left 240ms cubic-bezier(.2,.8,.2,1),top 240ms cubic-bezier(.2,.8,.2,1);clip-path:inset(0 0 0 -32px)`);
      this.pane = h('div', `position:absolute;left:0;right:0;top:0;bottom:0;display:flex;gap:8px;box-sizing:border-box`);
      this.content.appendChild(this.pane);
      this.root.appendChild(this.content);
      // the title row while the column is hidden: the tab's tile and name, centred on the window
      this.titleRow = h('div', `position:absolute;left:0;top:0;right:0;height:${K.TR}px`);
      this.root.appendChild(this.titleRow);
      // the title row's bar (tab_position = "top"): the group button, the strip, Show All Tabs, +
      this.topBar = h('div', `position:absolute;left:0;top:0;right:0;height:${K.TR}px;z-index:4`);
      this.root.appendChild(this.topBar);
      // the column: no ground of its own
      this.col = h('div', `position:absolute;left:0;top:0;bottom:0;transition:transform 240ms cubic-bezier(.2,.8,.2,1)`);
      this.colLine = h('div', `position:absolute;top:0;bottom:0;right:0;width:0.5px;background:${T.sep};transition:opacity 240ms`);
      this.list = h('div', `position:absolute;left:0;right:0;overflow:hidden`);
      this.col.appendChild(this.list);
      // the tally at the list's end: what waits for the user, by count
      this.strip = h('div', `position:absolute;left:${K.EDGE}px;height:${K.ROW}px;display:flex;align-items:center;gap:2px;white-space:nowrap;transition:top 200ms cubic-bezier(.2,.8,.2,1),opacity 200ms`);
      this.col.appendChild(this.strip);
      // the list scrolls under the wheel
      this.scroll = 0;
      if (o.live) this.list.addEventListener('wheel', ev => {
        const room = Math.max(0, this.lastTotal - this.lastListH);
        if (!room) return;
        ev.preventDefault();
        this.scroll = Math.max(0, Math.min(room, this.scroll + ev.deltaY));
        this.renderRows(this.lastListH, false);
      }, { passive: false });
      this.col.appendChild(this.colLine);
      this.root.appendChild(this.col);
      // the foot: the settings warning
      this.warnBtn = h('button', `position:absolute;width:28px;height:28px;padding:0;border:0;border-radius:7px;background:${ink(T.warning, 0.14)};color:${T.warning};display:flex;align-items:center;justify-content:center;cursor:default`, { 'aria-label': 'Settings problem', 'data-tip': 'warn' });
      this.warnBtn.appendChild(svg(14, 14, '0 0 12 12', 'display:block', [{ d: 'M6 1.6 11 10.2H1Z M6 4.8v2.4M6 8.7v.1', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }]));
      this.root.appendChild(this.warnBtn);
      // the head's buttons
      this.bToggle = this.button('sidebar', o.side ? 'Hide Sidebar' : 'Show Sidebar', '⌃⌘S', () => this.toggleSide());
      this.bEye = this.button('eye', 'Show Activity', '⇧⌘A', () => this.toggleActivity());
      this.bPlus = this.button('plus', 'New Tab', '⌘T', () => this.newTab());
      for (const b of [this.bToggle, this.bEye, this.bPlus]) this.root.appendChild(b);
      // the traffic lights (macOS 26: 14 pt, centres 23 pt apart)
      const lights = h('div', 'position:absolute;left:12px;top:13px;display:flex;gap:9px;z-index:5');
      // the lights' faces, measured on the running app's window
      for (const c of [['#ec6765', '#d9544f'], ['#f2ca44', '#dcb32f'], ['#65c466', '#50ad51']]) {
        lights.appendChild(h('span', `width:14px;height:14px;border-radius:7px;background:${c[0]};box-shadow:inset 0 0 0 0.5px ${c[1]}`));
      }
      this.root.appendChild(lights);
      // the list of the window's groups under the group button, and what moves the window, tinted
      this.groupList = h('div', 'position:absolute;z-index:15');
      this.zonesEl = h('div', `position:absolute;left:0;top:0;right:0;height:${K.TR}px;z-index:6;pointer-events:none`);
      this.root.appendChild(this.groupList);
      this.root.appendChild(this.zonesEl);
      if (o.live) this.root.addEventListener('mousedown', ev => { if (this.o.list && !ev.target.closest('.glist,.gbtn')) this.set({ list: false }); });
      // tooltip
      this.tipEl = h('div', `position:absolute;z-index:20;padding:3px 8px;border-radius:6px;background:var(--bt-tip-bg);color:var(--bt-tip-fg);box-shadow:0 0 0 0.5px var(--bt-tip-line),0 6px 18px rgba(0,0,0,0.3);font-size:11.5px;line-height:16px;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity 120ms`);
      this.root.appendChild(this.tipEl);
      this.host.appendChild(this.root);
    }

    button(name, label, key, act) {
      const b = h('button', `position:absolute;width:28px;height:28px;padding:0;border:0;border-radius:7px;background:${P.button};box-shadow:inset 0 0 0 1px ${P.buttonLine};color:${T.dim};display:flex;align-items:center;justify-content:center;cursor:default;transition:background-color 80ms,left 240ms cubic-bezier(.2,.8,.2,1),opacity 240ms;z-index:4`, { 'aria-label': label + ' (' + key + ')', type: 'button' });
      b.dataset.label = label; b.dataset.key = key; b.dataset.name = name;
      b.appendChild(glyph(name, 'currentColor', 14));
      if (this.o.live) {
        b.addEventListener('click', e => { e.stopPropagation(); act(); });
        b.addEventListener('mouseenter', () => { b.dataset.hover = '1'; this.paintButtons(); this.showTip(b); });
        b.addEventListener('mouseleave', () => { b.dataset.hover = ''; this.paintButtons(); this.hideTip(); });
      }
      return b;
    }

    showTip(b) {
      clearTimeout(this.tipTimer);
      this.tipTimer = setTimeout(() => this.placeTip(b), 450);
    }
    hideTip() { clearTimeout(this.tipTimer); this.tipEl.style.opacity = 0; }
    placeTip(b) {
      const label = b === this.bToggle ? (this.o.side ? 'Hide Sidebar' : 'Show Sidebar') : b === this.bEye ? (this.activityOn() ? 'Show All Tabs' : 'Show Activity') : b.dataset.label;
      this.tipEl.textContent = '';
      this.tipEl.appendChild(document.createTextNode(label + '  '));
      this.tipEl.appendChild(h('span', 'color:var(--bt-tip-key)', null, [b.dataset.key]));
      const x = parseFloat(b.style.left), y = parseFloat(b.style.top);
      this.tipEl.style.left = Math.max(6, Math.min(this.o.w - 150, x - 6)) + 'px';
      this.tipEl.style.top = (y + 34) + 'px';
      this.tipEl.style.opacity = 1;
    }

    // The head's buttons are bare glyphs at rest: a face only under the pointer and on the eye while
    // Activity is on, never a line.
    paintButtons() {
      for (const b of [this.bToggle, this.bEye, this.bPlus]) {
        const on = b === this.bEye && this.activityOn();
        const hov = b.dataset.hover === '1' || (this.o.hover && this.o.hover.button === b.dataset.name);
        b.style.background = on ? P.picked : hov ? P.buttonHover : 'transparent';
        b.style.boxShadow = 'none';
        b.style.color = on ? T.accent : hov ? T.fg : T.dim;
      }
      // A size is the side of the glyph's 12-unit square, a line its stroke in pt, whatever the size.
      for (const [button, size, line] of [[this.bToggle, K.HEAD_SIDEBAR, K.HEAD_LINE], [this.bEye, K.HEAD_EYE, K.HEAD_LINE], [this.bPlus, K.HEAD_PLUS, K.HEAD_PLUS_LINE]]) {
        const mark = button.querySelector('svg');
        mark.setAttribute('width', size);
        mark.setAttribute('height', size);
        mark.querySelectorAll('[stroke-width]').forEach(part => part.setAttribute('stroke-width', line * 12 / size));
      }
    }

    // ── rendering ──
    render(first) {
      const o = this.o, W = o.w, H = o.h;
      const sideW = o.sideW;
      const top = !!o.top;
      const side = !top && o.side;
      const selTab = this.tabs.find(t => t.id === o.sel) || this.tabs[0];
      // Every tab is carded, one pane too, on a flat ground (Theme::ground_srgb): `panes` is 'plain'
      // or 'lines' (no cards, no ground).
      const carded = o.panes !== 'lines';
      if (carded) this.ground.style.background = 'var(--bt-ground)';
      this.ground.style.opacity = carded ? 1 : 0;
      // what stands behind the header: a badge cuts its ring in it
      this.halo = carded ? 'var(--bt-ground)' : T.bg;
      // the column's rule shows while the content is not carded
      this.colLine.style.opacity = carded ? 0 : 1;
      // Hiding or showing the column is a cross-fade of the window (a CATransition on its root
      // layer), not a slide: everything takes its last place at once and the old picture fades.
      if (!first && this.sideWas != null && this.sideWas !== side && !top && !(o.settings && o.settings.reduceMotion)) this.crossFade();
      this.sideWas = side;
      // column and content
      this.col.style.width = sideW + 'px';
      this.col.style.display = side ? '' : 'none';
      this.content.style.left = (side ? sideW : 0) + 'px';
      this.content.style.top = (side ? 0 : K.TR) + 'px';
      this.titleRow.style.display = side || top ? 'none' : '';
      this.renderTitleRow(selTab, side || top);
      // foot and list extent
      const footY = H - K.EDGE - K.BTN;
      const warn = !!o.warn && !top;
      const listTop = K.TR;
      // tab_side: the list runs to the column's foot, or ends 8 above the settings warning
      const listBottom = warn ? footY - K.EDGE : H - K.EDGE;
      this.list.style.top = listTop + 'px';
      this.list.style.height = (listBottom - listTop) + 'px';
      const f = fit(K.CORNER);
      this.warnBtn.hidden = !warn || !side;
      if (warn && side) Object.assign(this.warnBtn.style, { left: K.EDGE + 'px', top: footY + 'px', borderRadius: `7px 7px 7px ${f.radius}px` });
      // the head's buttons
      for (const b of [this.bToggle, this.bEye, this.bPlus]) b.hidden = top;
      if (!top) {
        const y = (K.TR - K.BTN) / 2;
        const tf = fit(20); // the top bar keeps WINDOW_CORNER 20
        const xToggle = K.LIGHTS_END + K.LIGHTS_GAP;
        const xPlus = side ? sideW - K.EDGE - K.BTN : W - tf.inset - K.BTN;
        const xEye = xPlus - K.BGAP - K.BTN;
        Object.assign(this.bToggle.style, { left: xToggle + 'px', top: y + 'px' });
        Object.assign(this.bPlus.style, { left: xPlus + 'px', top: y + 'px', borderRadius: side ? '7px' : `7px ${tf.radius}px 7px 7px` });
        // the eye stands in the column's head, and only in a window that has an agent
        this.bEye.hidden = !(side && this.hasAgent());
        Object.assign(this.bEye.style, { left: xEye + 'px', top: y + 'px' });
        this.bToggle.setAttribute('aria-label', (side ? 'Hide Sidebar' : 'Show Sidebar') + ' (⌃⌘S)');
        this.bEye.setAttribute('aria-pressed', this.activityOn() ? 'true' : 'false');
      }
      this.paintButtons();
      if (o.tip) {
        const b = { toggle: this.bToggle, eye: this.bEye, plus: this.bPlus }[o.tip];
        if (b) this.placeTip(b);
      }
      // the tally follows the last row; when the rows run past the list's end it stays at the end
      // and the rows scroll above it, their fade ending on it
      const fullH = listBottom - listTop;
      const tally = side ? this.tally() : [];
      const total = this.layout().total;
      const pinned = tally.length > 0 && total + K.GAP * 2 + K.ROW > fullH;
      const rowsH = pinned ? fullH - K.ROW - K.GAP * 2 : fullH;
      this.list.style.height = rowsH + 'px';
      this.renderRows(rowsH, first);
      // pinned with nothing under it, the tally stands in the window's corner
      this.paintStrip(tally, listTop + Math.min(total, rowsH) + K.GAP * 2, pinned && listBottom === H - K.EDGE);
      this.paintBadge(top);
      this.renderTop(selTab, top);
      this.renderPane(selTab, side, carded, !!o.frame);
      // a still of a carry (move.js)
      if (o.carry && this.paintFrozen) this.paintFrozen();
      this.syncHot();
    }

    // The hidden column's title row (tabs::Head::row, tab_side lay_out_head): the selected tab's chip
    // as a lone title — no face, no badge; the tile with its deck and the name in 13 pt semibold dim,
    // centred together on the window.
    renderTitleRow(t, gone) {
      this.titleRow.textContent = '';
      if (gone || !t) return;
      const W = this.o.w, f = fit(20), mid = W / 2;
      const half = Math.max(0, Math.min(mid - (K.LIGHTS_END + K.LIGHTS_GAP + K.BTN + K.EDGE), W - f.inset - K.BTN - K.EDGE - mid));
      const edges = Math.min(2, Math.max(0, this.panesOf(t) - 1));
      const leadW = 22 + 4 * edges, title = this.titleOf(t);
      const room = Math.max(0, 2 * half - 2 * 8 - leadW - K.GAP_ICON);
      const text = Math.ceil(Win.textW(title, 600, 13)) + 4; // a left-aligned label's frame: its text 2 in from each side
      const tw = Math.min(text, room);
      const x = Math.round(mid - (leadW + K.GAP_ICON + tw) / 2);
      const lead = this.tileLead(t, this.icOf(t), null, edges);
      lead.style.left = (x - 2) + 'px';
      lead.style.top = (K.TR - 28) / 2 + 'px'; // the tile's box is 28 high, whatever a row's height
      this.titleRow.appendChild(lead);
      const span = h('span', 'flex:none', null, [title]);
      const box = h('div', `position:absolute;left:${x + leadW + K.GAP_ICON}px;width:${tw}px;top:0;height:${K.TR}px;padding-left:2px;box-sizing:border-box;display:flex;align-items:center;white-space:nowrap;overflow:hidden;font-size:13px;font-weight:600;color:${T.dim}`, { title }, [span]);
      this.speakTitle(span, t, title, true);
      if (text > room) box.style.webkitMaskImage = box.style.maskImage = Win.FADE;
      this.titleRow.appendChild(box);
    }
    // The old picture of the window over the new one, fading: what a CATransition does.
    crossFade() {
      const old = this.root.cloneNode(true);
      old.style.cssText += ';position:absolute;left:0;top:0;margin:0;z-index:30;box-shadow:none;pointer-events:none';
      this.root.appendChild(old);
      old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
      setTimeout(() => old.remove(), 250);
    }

    // ── what asks for the user where it cannot be seen (tabs::group_indicator) ──
    // The strongest of a question, a failure and a finish not yet seen; a command running asks
    // nothing of the user and says nothing here.
    static strongest(inds) {
      for (const k of ['q', 'dot', 'tick']) if (inds.includes(k)) return k;
      return null;
    }
    // what the tabs of group `g` (null: the ungrouped ones) ask of the user
    groupInd(g) { return Win.strongest(this.tabs.filter(t => (t.g || null) === g).map(t => this.indOf(t))); }

    // The head's badge: while the column is hidden nothing in sight says what the tabs
    // ask, so the sidebar button does — the strongest of them all. While it shows, the rows and the
    // tally at the list's end say it. The selected tab's own question is on screen (indOf leaves it out).
    unseen() {
      if (this.o.side) return null;
      return Win.strongest(this.tabs.map(t => this.indOf(t)));
    }
    // On the sidebar button: the tile's badge at the group button's dot's place, (w − 6, 6), a ring
    // of what is behind cut round it.
    paintBadge(top) {
      for (const b of [this.bToggle, this.bEye]) { const old = b.querySelector('.hb'); if (old) old.remove(); }
      if (top || this.o.badge === false) return;
      const ind = this.unseen();
      if (!ind) return;
      const el = Win.badge(ind, K.BTN - 6, 6, this.halo);
      el.classList.add('hb');
      this.bToggle.appendChild(el);
    }

    // A title's fade where it overflows its room (tabs::title_overflows, title_fade, title_faded):
    // the last 22 pt of the room along a smooth step.
    static FADE = BM.FADE;
    static overflows(text, room) { return room >= 1 && Math.ceil(text) > room; }

    // ── the tally at the list's end (tabs::tally) ──
    // Only what waits for the user: Asking counts the panes that ask, Failed and Finished the tabs
    // marked so — closed groups too, in the order of urgency. Running
    // and idle agents ask nothing and are not counted. A failure or a finish is there to be seen: it
    // goes from the count once its tab has been looked at, and is not counted while it is on screen.
    // A question is there to be answered: it counts until it is, on the tab on screen too. With
    // nothing waiting there is no tally.
    static STATES = [
      { k: 'waiting', word: 'Asking', ind: 'q' },
      { k: 'failed', word: 'Failed', ind: 'dot' },
      { k: 'done', word: 'Finished', ind: 'tick' }
    ];
    static stateOf(a) { return (a.st === 'done' || a.st === 'failed') && a.seen ? 'idle' : a.st; }
    // The tabs with an agent in state `k`, the longest waiting first (the earliest change of state),
    // the selected tab among them when it is one.
    waiting(k) {
      const since = t => Math.min(...this.agentsOf(t).filter(a => Win.stateOf(a) === k).map(a => a.at || 0));
      return this.tabs.filter(t => this.agentsOf(t).some(a => Win.stateOf(a) === k)).sort((a, b) => since(a) - since(b));
    }
    tally() {
      const out = [];
      for (const s of Win.STATES) {
        const tabs = this.waiting(s.k).filter(t => s.k === 'waiting' || t.id !== this.o.sel);
        const n = s.k === 'waiting' ? tabs.reduce((m, t) => m + this.agentsOf(t).filter(a => Win.stateOf(a) === s.k).length, 0) : tabs.length;
        if (n) out.push(Object.assign({ n, tabs }, s));
      }
      return out;
    }
    // The small indicator (tab_bar::draw_bare), 12 pt, at rest: the question in its ring, the tick,
    // the full dot, and Running's faint ring with its quarter arc resting at the top.
    static small(ind) {
      const S = 'display:block;flex:none';
      if (ind === 'q') return svg(12, 12, '0 0 12 12', S, [
        { tag: 'circle', cx: 6, cy: 6, r: 5.25, fill: 'none', stroke: T.warning, 'stroke-width': 1.3 },
        { d: 'M4.3 4.6C4.3 2.5 7.7 2.5 7.7 4.6C7.7 5.8 6 5.8 6 7', fill: 'none', stroke: T.warning, 'stroke-width': 1.3 },
        { tag: 'circle', cx: 6, cy: 8.85, r: 0.8, fill: T.warning }]);
      if (ind === 'tick') return svg(12, 12, '0 0 12 12', S, [{ d: 'M2.6 6.4 5 8.8 9.4 3.6', fill: 'none', stroke: T.success, 'stroke-width': 1.8 }]);
      if (ind === 'dot') return svg(12, 12, '0 0 12 12', S, [{ tag: 'circle', cx: 6, cy: 6, r: 3.5, fill: T.error }]);
      return svg(12, 12, '0 0 12 12', S, [
        { tag: 'circle', cx: 6, cy: 6, r: 4.6, fill: 'none', stroke: P.track, 'stroke-width': 1.6 },
        { d: 'M6 1.4A4.6 4.6 0 0 1 10.6 6', fill: 'none', stroke: T.accent, 'stroke-width': 1.6 }]);
    }
    // The tally at `y` in the column: each state a button of its glyph, count and word, a row's
    // height, inset and radius. In the window's corner (`corner`) the first one's corner there takes
    // the corner's fit (tabs::Fit::of): 8 in, radius 12.5, the window corner's centre. When the row is
    // too narrow the words go.
    paintStrip(items, y, corner) {
      const o = this.o;
      this.strip.replaceChildren();
      this.strip.style.top = y + 'px';
      this.strip.style.left = K.EDGE + 'px';
      this.strip.style.height = K.ROW + 'px';
      this.strip.style.opacity = items.length ? 1 : 0;
      this.strip.style.pointerEvents = items.length ? 'auto' : 'none';
      if (!items.length) return;
      const room = o.sideW - 2 * K.EDGE;
      const PADX = 8, IN = 4, BETWEEN = K.GAP;
      const f = fit(K.CORNER);
      const width = (it, words) => PADX * 2 + (it.ind ? 12 + IN : 0) + Win.textW(String(it.n), 600, 12) + (words || !it.ind ? 3 + Win.textW(it.word, 400, 12) : 0);
      const fits = (list, words) => list.reduce((w, it) => w + width(it, words), 0) + BETWEEN * (list.length - 1) <= room;
      let list = items, words = true;
      if (!fits(list, true)) words = false;
      list.forEach((it, i) => {
        const radius = corner && i === 0 ? `${K.RADIUS}px ${K.RADIUS}px ${K.RADIUS}px ${f.radius}px` : `${K.RADIUS}px`;
        const b = h('div', `display:flex;align-items:center;gap:${IN}px;height:${K.ROW}px;padding:0 ${PADX}px;border-radius:${radius};font-size:12px;cursor:default`, { class: 'tally' });
        if (it.ind) b.appendChild(Win.small(it.ind));
        const label = h('span', 'display:flex;gap:3px');
        label.appendChild(h('span', `color:${T.fg};font-weight:600`, null, [String(it.n)]));
        if (words || !it.ind) label.appendChild(h('span', `color:${T.dim}`, null, [it.word]));
        b.appendChild(label);
        const names = it.tabs.map(t => this.titleOf(t));
        b.title = `${it.n} ${it.word}: ${names.slice(0, 3).join(', ')}${names.length > 3 ? ' …' : ''}`;
        if (o.live) b.addEventListener('click', ev => { ev.stopPropagation(); this.goState(it.k); });
        this.strip.appendChild(b);
      });
    }
    // A count pressed: the longest waiting tab in that state; pressed again from there, the next
    // in that order, and round again — selected, its group opened, its row scrolled into sight.
    goState(k) {
      const order = this.waiting(k);
      const at = order.findIndex(t => t.id === this.o.sel);
      const next = order.filter(t => t.id !== this.o.sel).length ? order[(at + 1) % order.length] : null;
      if (!next) return;
      const g = (this.o.groups || []).find(x => x.id === next.g);
      if (g && g.open === false) g.open = true;
      this.select(next.id);
      const e = this.layout().entries.find(x => x.tab && x.tab.id === next.id);
      if (!e) return;
      const H = this.lastListH;
      if (e.y - K.FADE < this.scroll) this.scroll = Math.max(0, e.y - K.FADE);
      else if (e.y + e.h + K.FADE > this.scroll + H) this.scroll = e.y + e.h + K.FADE - H;
      this.render();
    }

    static textW(text, weight, size) { return BM.textW(text, weight, size); }

    // The stack of the group button (tab_switch::draw_stack): a folder's back with two tabs standing
    // over it, the 12-point picture drawn at 14.
    static stack(color, x, y) {
      return svg(14, 14, '0 0 12 12', `position:absolute;left:${x}px;top:${y}px`, [
        { tag: 'rect', x: 1.5, y: 4.6, width: 9, height: 6.2, rx: 1.4, fill: 'none', stroke: color, 'stroke-width': 1.2 },
        { d: 'M2.9 3.05H9.1M4.3 1.5H7.7', fill: 'none', stroke: color, 'stroke-width': 1.2, 'stroke-linecap': 'round' }
      ]);
    }

    // ── the title row's bar (tab_position = "top") ──
    // tabs::Bar::layout for a bar a group button leads (layout_chips_with): the chips share the strip
    // evenly, at most MAX_WIDTH, in whole points; the strip ends DRAG_MARGIN + EDGE left of the
    // leftmost button. Below MIN_WIDTH the chips stay at it, Show All Tabs joins the buttons (taking
    // its room from the strip) and the strip scrolls.
    // The chip reads like a row of the column (tabs::Row::chip): the tile K.LEAD in at the left, the title
    // beside it, and at the right a place of 32 kept for the close button (6 in, 6 from the title) and
    // ⌘'s hint (6 in, 4 from the title) — ⌘ held, the hint has it; 6 between chips (CHIP_GAP), the
    // separator in its middle. The title keeps 52 at the narrowest chip, 120.
    chipK() { return { gap: 6, padL: K.LEAD, padR: 32, minW: K.MIN_W, closeR: 6, hintR: 6, hintW: 22 }; }
    barLayout(lead, count) {
      const C = this.chipK();
      const f = fit(20);
      const newTab = this.o.w - f.inset - K.BTN;
      const until = x => Math.max(0, x - K.EDGE - this.o.margin - lead);
      let list = null, span = until(newTab);
      let width = count ? Math.min(Math.floor((span + C.gap) / count - C.gap), K.MAX_W) : K.MAX_W;
      const overflow = width < C.minW;
      if (overflow) { list = newTab - K.BGAP - K.BTN; span = until(list); width = C.minW; }
      const total = Math.max(0, count * (width + C.gap) - C.gap);
      return { newTab, list, x: lead, span, width, gap: C.gap, overflow, max: overflow ? Math.max(0, total - span) : 0, radius: f.radius };
    }

    // The bar of a window with groups: the group button (a stack and the group's name; the
    // ungrouped tabs' the stack alone) at the lights' gap, the chips of the group on screen 8 after
    // it, then the buttons. The button wears the tile's badge while another group asks for the user.
    renderTop(selTab, top) {
      const o = this.o;
      this.topBar.textContent = '';
      this.groupList.textContent = '';
      this.zonesEl.textContent = '';
      this.topBar.hidden = !top;
      this.groupList.hidden = !top || !o.list;
      this.zonesEl.hidden = !top || !o.zones;
      if (!top || !selTab) return;
      const g = selTab.g || null;
      const group = (o.groups || []).find(x => x.id === g);
      const y = (K.TR - K.ROW) / 2;
      const bx = K.LIGHTS_END + K.LIGHTS_GAP;
      // the group button leads the bar only in a window that has groups (Bar::layout_chips_with)
      const hasGroups = (o.groups || []).length > 0;
      let bw = 0;
      if (hasGroups) {
        const nameW = group ? Win.textW(group.name, 600, 12.5) : 0;
        bw = group ? Math.min(Math.max(Math.ceil(K.GB_CHROME + nameW), K.GB_MIN), K.MAX_W) : K.GB_LOOSE;
        const gb = h('div', `position:absolute;left:${bx}px;top:${y}px;width:${bw}px;height:${K.ROW}px;border-radius:${K.RADIUS}px;background:${o.list ? P.buttonHover : P.button};box-shadow:inset 0 0 0 1px ${P.buttonLine};cursor:default`, { role: 'button', 'aria-label': (group ? group.name : 'Ungrouped tabs') + ', show the window’s groups' });
        gb.className = 'gbtn';
        gb.appendChild(Win.stack(group ? T.dim : T.fg, group ? 10 : 9, (K.ROW - 14) / 2));
        if (group) gb.appendChild(h('div', `position:absolute;left:30px;width:${bw - 30 - 7}px;top:-0.5px;height:${K.ROW}px;display:flex;align-items:center;font-size:12.5px;font-weight:600;color:${T.fg};white-space:nowrap;overflow:hidden`, null, [group.name]));
        const others = [null].concat((o.groups || []).map(x => x.id)).filter(x => x !== g);
        const elsewhere = Win.strongest(others.map(x => this.groupInd(x)));
        if (elsewhere) gb.appendChild(Win.badge(elsewhere, bw - 6, 6, this.halo));
        if (o.live) gb.addEventListener('mousedown', ev => { if (ev.button === 0) { ev.stopPropagation(); this.set({ list: !o.list }); } });
        this.topBar.appendChild(gb);
      }

      // the strip: the selected chip is brought in sight; the edges fade where tabs run under them
      const tabs = this.tabs.filter(t => (t.g || null) === g);
      const L = this.barLayout(hasGroups ? bx + bw + K.GB_GAP : bx, tabs.length);
      const at = Math.max(0, tabs.findIndex(t => t.id === selTab.id));
      const end = at * (L.width + L.gap) + L.width;
      const scroll = L.overflow && end > L.span ? Math.min(L.max, end - L.span + 24) : 0;
      const strip = h('div', `position:absolute;left:${L.x}px;top:0;width:${L.span}px;height:${K.TR}px;overflow:hidden`);
      const fadeL = scroll > 0, fadeR = scroll < L.max;
      if (fadeL || fadeR) strip.style.webkitMaskImage = strip.style.maskImage = `linear-gradient(to right, ${fadeL ? 'transparent 0, #000 28px' : '#000 0'}, ${fadeR ? '#000 calc(100% - 28px), transparent 100%' : '#000 100%'})`;
      const lone = !hasGroups && tabs.length < 2;
      if (lone) { this.titleRow.style.display = ''; this.renderTitleRow(selTab, false); }
      if (!lone) tabs.forEach((t, i) => {
        const x = i * (L.width + L.gap) - scroll;
        // a separator stands between two quiet tabs only
        if (i > 0 && t.id !== selTab.id && tabs[i - 1].id !== selTab.id) {
          const sep = h('div', `position:absolute;left:${x - L.gap / 2 - 0.5}px;top:${(K.TR - K.SEP_H) / 2}px;width:1px;height:${K.SEP_H}px;background:${ink(T.fg, 0.13)}`);
          sep.className = 'sep';
          strip.appendChild(sep);
        }
        strip.appendChild(this.chip(t, i, x, y, L.width, t.id === selTab.id));
      });
      this.topBar.appendChild(strip);

      // Show All Tabs while the strip scrolls, and + — framed, their radius the window corner's fit
      const tb = (x, kind, label, act) => {
        const b = h('div', `position:absolute;left:${x}px;top:${(K.TR - K.BTN) / 2}px;width:${K.BTN}px;height:${K.BTN}px;border-radius:${L.radius}px;background:${P.button};box-shadow:inset 0 0 0 1px ${P.buttonLine};color:${T.dim};display:flex;align-items:center;justify-content:center;cursor:default`, { role: 'button', 'aria-label': label });
        b.className = 'tbtn';
        // New Tab is the column head's cross (tab_bar Kind::NewTab), the list's chevron keeps its line.
        const side = kind === 'plus' ? K.HEAD_PLUS : 12, line = kind === 'plus' ? K.HEAD_PLUS_LINE : 1.6;
        b.appendChild(svg(side, side, '0 0 12 12', 'display:block', [{ d: kind === 'plus' ? 'M6 1.5v9M1.5 6h9' : 'M1.5 4 6 8.5 10.5 4', fill: 'none', stroke: 'currentColor', 'stroke-width': line * 12 / side, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]));
        if (o.live && act) b.addEventListener('click', ev => { ev.stopPropagation(); act(); });
        this.topBar.appendChild(b);
      };
      if (L.list != null) tb(L.list, 'list', 'Show All Tabs');
      tb(L.newTab, 'plus', 'New Tab (⌘T)', () => this.newTab(g));

      if (o.list) this.renderGroupList(bx, g);
      if (o.zones) this.renderZones(bx, bw, L, tabs.length, scroll, y);
    }

    // A chip (tab_bar Chip): the selected tab's face; the tile at its left, the title after it with its
    // last 22 pt fading where it overflows; × at its right under the pointer, the ⌘ hint there while ⌘
    // is held.
    chip(t, n, x, y, w, sel) {
      const o = this.o;
      const el = BM.shape(h('div', `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${K.ROW}px;` + (sel ? `background:${P.selected};box-shadow:${P.selectedRing}` : '')), K.ROW_RADIUS);
      el.className = sel ? 'tchip on' : 'tchip';
      el.dataset.id = t.id;
      const edges = Math.min(2, Math.max(0, this.panesOf(t) - 1));
      // with icons off the small indicator takes the place, and only while the tab reports something
      const leadW = o.icons === false ? (this.indOf(t) ? K.INDICATOR : 0) : 22 + 4 * edges;
      const title = this.titleOf(t);
      const weight = sel ? 600 : 500;
      const C = this.chipK();
      const textW = Math.ceil(Win.textW(title, weight, 12.5));
      const lead = this.tileLead(t, this.icOf(t), this.indOf(t), edges);
      lead.style.left = (C.padL - 2) + 'px';
      lead.style.top = (K.ROW - 28) / 2 + 'px'; // the tile's box is 28 high, whatever a row's height
      el.appendChild(lead);
      const box = h('div', `position:absolute;left:${C.padL + leadW + K.GAP_ICON}px;top:-0.5px;height:${K.ROW}px;box-sizing:border-box;display:flex;align-items:center;white-space:nowrap;overflow:hidden`, { title });
      const span = h('span', `flex:none;font-size:12.5px;font-weight:${weight};color:${sel ? T.fg : T.dim}`, null, [title]);
      span.className = 'ttl';
      box.appendChild(span);
      this.speakTitle(span, t, title, sel);
      // The title's room runs to ROW_END at rest and gives way to the close button's place under the
      // pointer or while ⌘ shows its hint, at once; it fades (TITLE_FADE) only in the room it overflows.
      const x0 = C.padL + leadW + K.GAP_ICON;
      const rest = Math.max(0, w - x0 - K.END), busy = Math.max(0, w - x0 - C.padR);
      const crowded = !!o.cmd && n < 9;
      box.style.width = (crowded ? busy : rest) + 'px';
      box.style.setProperty('--busy', busy + 'px');
      box.style.paddingLeft = (textW + 4 <= (crowded ? busy : rest) ? 4 : 2) + 'px';
      box.classList.add('tbox');
      if (Win.overflows(textW, crowded ? busy : rest)) box.classList.add('fade');
      if (Win.overflows(textW, busy)) box.classList.add('fh');
      el.appendChild(box);
      if (o.cmd && n < 9) el.appendChild(h('span', `position:absolute;right:${C.hintR}px;width:${C.hintW}px;text-align:right;top:${(K.ROW - 20) / 2}px;height:20px;line-height:20px;font-size:11px;font-weight:500;color:${T.dim};font-variant-numeric:tabular-nums`, null, ['⌘' + (n + 1)]));
      if (o.live && !(o.cmd && n < 9)) {
        const xb = h('button', `position:absolute;right:${C.closeR}px;top:${(K.ROW - 20) / 2}px;width:20px;height:20px;padding:0;border:0;border-radius:5px;background:transparent;color:${T.dim};display:flex;align-items:center;justify-content:center;cursor:default`, { 'aria-label': 'Close Tab', type: 'button' });
        xb.className = 'cx';
        xb.appendChild(svg(20, 20, '0 0 20 20', null, [{ d: 'M7 7l6 6M13 7l-6 6', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linecap': 'round' }]));
        xb.addEventListener('mousedown', ev => ev.stopPropagation());
        xb.addEventListener('click', ev => { ev.stopPropagation(); this.closeTab(t.id); });
        el.appendChild(xb);
        el.addEventListener('mousedown', ev => {
          if (ev.button !== 0) return;
          this.pressBefore = this.o.sel;
          this.select(t.id);
          if (this.armCarry) this.armCarry(ev, { kind: 'tab', tab: t });
        });
      }
      return el;
    }

    // The list of the window's groups (tab_switch GroupList): a card 6 under the button, the
    // ungrouped tabs' row first, a rule, each group with the check of the one on screen, what it
    // asks of the user and its ⌃⌘ key, a rule, New Group last.
    renderGroupList(bx, shown) {
      const o = this.o;
      const rows = [{ id: null, name: 'Ungrouped', key: '⌃⌘0' }].concat((o.groups || []).map((x, i) => ({ id: x.id, name: x.name, key: i < 9 ? '⌃⌘' + (i + 1) : '' })));
      const widest = Math.max(...rows.map(r => Win.textW(r.name, 600, 12.5)));
      const W = Math.min(Math.max(Math.ceil(K.LIST_CHROME + widest), K.LIST_MIN), K.LIST_MAX);
      const inner = W - 2 * K.LIST_PAD;
      const card = this.groupList;
      card.className = 'glist';
      const row = (top, r, current, newRow) => {
        const el = h('div', `position:absolute;left:${K.LIST_PAD}px;top:${top}px;width:${inner}px;height:${K.LIST_ROW}px`);
        el.className = 'grow';
        const mid = K.LIST_ROW / 2;
        if (current) el.appendChild(svg(12, 12, '0 0 12 12', `position:absolute;left:9px;top:${mid - 6}px`, [{ d: 'M2.6 6.4 5 8.8 9.4 3.6', fill: 'none', stroke: T.fg, 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]));
        if (newRow) el.appendChild(svg(12, 12, '0 0 12 12', `position:absolute;left:${9 + 5.5 - 6}px;top:${mid - 6}px`, [{ d: 'M6 2v8M2 6h8', fill: 'none', stroke: T.fg, 'stroke-width': 1.5 }]));
        el.appendChild(h('div', `position:absolute;left:28px;width:${inner - 28 - 70}px;top:-0.5px;height:${K.LIST_ROW}px;display:flex;align-items:center;font-size:12.5px;font-weight:${current ? 600 : 500};color:${T.fg};white-space:nowrap;overflow:hidden`, null, [r.name]));
        const ind = newRow ? null : this.groupInd(r.id);
        if (ind) {
          const c = ind === 'q' ? T.warning : ind === 'tick' ? T.success : T.error;
          const marks = ind === 'q'
            ? [{ tag: 'circle', cx: 6, cy: 6, r: 5.25, fill: 'none', stroke: c, 'stroke-width': 1.3 }, { d: 'M4.3 4.6C4.3 2.5 7.7 2.5 7.7 4.6C7.7 5.8 6 5.8 6 7', fill: 'none', stroke: c, 'stroke-width': 1.3, 'stroke-linecap': 'round' }, { tag: 'circle', cx: 6, cy: 8.85, r: 0.8, fill: c }]
            : ind === 'tick' ? [{ d: 'M2.6 6.4 5 8.8 9.4 3.6', fill: 'none', stroke: c, 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]
            : [{ tag: 'circle', cx: 6, cy: 6, r: 3.5, fill: c }];
          el.appendChild(svg(12, 12, '0 0 12 12', `position:absolute;left:${inner - 8 - 34 - 8 - 12}px;top:${mid - 6}px`, marks));
        }
        el.appendChild(h('div', `position:absolute;left:${inner - 8 - 34}px;width:34px;top:0;height:${K.LIST_ROW}px;line-height:${K.LIST_ROW}px;text-align:right;font-size:11px;font-weight:500;color:${T.dim}`, null, [r.key]));
        if (o.live) el.addEventListener('mousedown', ev => { ev.stopPropagation(); if (newRow) this.set({ list: false }); else this.reachGroup(r.id); });
        card.appendChild(el);
      };
      const rule = at => card.appendChild(h('div', `position:absolute;left:${K.LIST_PAD + 6}px;width:${W - 2 * K.LIST_PAD - 12}px;top:${at - 0.5}px;height:1px;background:${ink(T.fg, 0.13)}`));
      let yy = K.LIST_PAD;
      rows.forEach((r, i) => {
        row(yy, r, r.id === shown, false);
        yy += K.LIST_ROW + 1;
        if (i === 0) { rule(yy + 4.5); yy += 10; }
      });
      rule(yy + 4.5); yy += 10;
      row(yy, { name: 'New Group', key: '⇧⌘N' }, false, true);
      const H = yy + K.LIST_ROW + K.LIST_PAD;
      const x = Math.min(Math.max(bx, 8), o.w - 8 - W);
      Object.assign(card.style, { left: x + 'px', top: ((K.TR - K.ROW) / 2 + K.ROW + 6) + 'px', width: W + 'px', height: H + 'px', borderRadius: '10px', background: P.card, boxShadow: `inset 0 0 0 1px ${P.cardLine}, 0 10px 30px ${P.cardShadow}` });
    }
    // A row of the list brings its group on screen: the tab it showed last, else its first.
    reachGroup(id) {
      const mine = this.tabs.filter(t => (t.g || null) === id);
      this.o.list = false;
      if (!mine.length) { this.set({}); return; }
      const last = (this.lastIn || {})[id || ''];
      this.select((mine.find(t => t.id === last) || mine[0]).id);
    }

    // What in the title row moves the window, tinted: everything but the lights, the group button,
    // the chips in sight and the buttons — the lights' gap, the 6 pt over and under every chip, the
    // gaps between them, the 8 after the group button and the DRAG_MARGIN + EDGE before the buttons.
    renderZones(bx, bw, L, count, scroll, y) {
      const W = this.o.w, R = K.ROW;
      const rr = (x, yy, w, hh, r) => `M${x + r} ${yy}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${yy + r}V${yy + hh - r}A${r} ${r} 0 0 1 ${x + w - r} ${yy + hh}H${x + r}A${r} ${r} 0 0 1 ${x} ${yy + hh - r}V${yy + r}A${r} ${r} 0 0 1 ${x + r} ${yy}Z`;
      const circle = (cx, cy, r) => `M${cx - r} ${cy}A${r} ${r} 0 1 0 ${cx + r} ${cy}A${r} ${r} 0 1 0 ${cx - r} ${cy}Z`;
      let d = `M0 0H${W}V${K.TR}H0Z`;
      for (const cx of [19, 42, 65]) d += circle(cx, 20, 7);
      d += rr(bx, y, bw, R, K.RADIUS);
      for (let i = 0; i < count; i++) {
        const x0 = L.x + i * (L.width + L.gap) - scroll, x1 = x0 + L.width;
        const a = Math.max(x0, L.x), b = Math.min(x1, L.x + L.span);
        if (b > a) d += rr(a, y, b - a, R, Math.min(K.ROW_RADIUS, (b - a) / 2));
      }
      const by = (K.TR - K.BTN) / 2;
      if (L.list != null) d += rr(L.list, by, K.BTN, K.BTN, L.radius);
      d += rr(L.newTab, by, K.BTN, K.BTN, L.radius);
      const id = 'zh' + (Win.uid = (Win.uid || 0) + 1);
      const s = svg(W, K.TR, `0 0 ${W} ${K.TR}`, 'position:absolute;left:0;top:0', []);
      const pat = h('svg:pattern', null, { id, patternUnits: 'userSpaceOnUse', width: 5, height: 5, patternTransform: 'rotate(45)' });
      pat.appendChild(h('svg:rect', null, { width: 2, height: 5, fill: T.accent, 'fill-opacity': 0.7 }));
      s.appendChild(h('svg:defs', null, null, [pat]));
      s.appendChild(h('svg:path', null, { d, 'fill-rule': 'evenodd', fill: T.accent, 'fill-opacity': 0.16 }));
      s.appendChild(h('svg:path', null, { d, 'fill-rule': 'evenodd', fill: `url(#${id})` }));
      this.zonesEl.appendChild(s);
    }

    renderRows(listH, first) {
      const o = this.o;
      const lay = this.layout();
      const rowW = o.sideW - 2 * K.EDGE;
      const seen = new Set();
      // the scroll stays in range as rows come and go
      const room = Math.max(0, lay.total - listH);
      this.scroll = Math.min(this.scroll, room);
      this.lastTotal = lay.total; this.lastListH = listH;
      // the fade at the list's ends (Column::fade_top/fade_bottom): a mask on the rows, lit only at
      // an end where more lies beyond
      const fadeTop = this.scroll > 0, fadeBottom = this.scroll < room;
      this.list.style.webkitMaskImage = this.list.style.maskImage = fadeTop || fadeBottom
        ? `linear-gradient(to bottom, ${fadeTop ? 'transparent' : '#000'} 0, #000 ${fadeTop ? K.FADE : 0}px, #000 calc(100% - ${fadeBottom ? K.FADE : 0}px), ${fadeBottom ? 'transparent' : '#000'} 100%)`
        : 'none';
      let n = 0;
      for (const e of lay.entries) {
        const key = e.kind === 'head' ? 'g:' + e.group.id : (e.kind === 'bundle' ? 'b:' : 't:') + e.tab.id;
        seen.add(key);
        let el = this.rows.get(key);
        const born = !el;
        if (!el) { el = this.makeRow(e); this.rows.set(key, el); this.list.appendChild(el); }
        this.paintRow(el, e, rowW, n + 1);
        if (e.kind === 'tab') n += 1;
        if (e.kind === 'bundle') n += e.parts.length;
        el.style.top = (e.y - this.scroll) + 'px';
        el.style.height = e.h + 'px';
        const fadeIn = born && !first;
        el.style.opacity = (e.kind === 'tab' && e.tab.born) || fadeIn ? 0 : 1;
        if (fadeIn) requestAnimationFrame(() => requestAnimationFrame(() => { el.style.opacity = 1; }));
      }
      for (const [key, el] of this.rows) {
        if (!seen.has(key)) {
          this.rows.delete(key);
          el.style.opacity = 0;
          el.style.pointerEvents = 'none';
          setTimeout(() => el.remove(), 220);
        }
      }
      this.syncHot();
    }

    makeRow(e) {
      const el = h('div', `position:absolute;left:${K.EDGE}px;transition:top 200ms cubic-bezier(.2,.8,.2,1),height 200ms cubic-bezier(.2,.8,.2,1),opacity 200ms,background-color 80ms`);
      if (this.o.live) {
        if (e.kind !== 'bundle') {
          el.addEventListener('mouseenter', () => { el.dataset.hover = '1'; this.renderRows(this.lastListH, false); });
          el.addEventListener('mouseleave', () => { el.dataset.hover = ''; this.renderRows(this.lastListH, false); });
        }
        if (e.kind === 'head') {
          el.addEventListener('mousedown', ev => { if (ev.button === 0) { const g = this.o.groups.find(x => x.id === el.dataset.gid); g.open = g.open === false; this.render(); } });
        } else {
          el.addEventListener('mousedown', ev => {
            if (ev.button !== 0 || ev.target.closest('button')) return;
            const sr = ev.target.closest('.sr');
            // a press selects the tab and may begin carrying it (move.js)
            this.pressBefore = this.o.sel;
            this.select(el.dataset.id, sr ? +sr.dataset.pane : undefined);
            const t = this.tabs.find(x => x.id === el.dataset.id);
            if (t && this.armCarry) this.armCarry(ev, { kind: 'tab', tab: t });
          });
        }
      }
      return el;
    }

    paintRow(el, e, rowW, n) {
      el.style.left = K.EDGE + 'px';
      el.style.width = rowW + 'px';
      BM.shape(el, K.ROW_RADIUS);
      el.textContent = '';
      const o = this.o;
      const hover = el.dataset.hover === '1' || (o.hover && o.hover.row === (e.tab ? e.tab.id : 'g:' + e.group.id));
      if (e.kind === 'head') {
        // tab_group::GroupHeader: no face of its own; the chevron centred 14 in, the name at 24
        const g = e.group;
        el.dataset.gid = g.id;
        el.style.background = 'transparent';
        el.style.boxShadow = 'none';
        const open = g.open !== false;
        const c = hover ? T.fg : T.dim;
        const chev = (d, on) => svg(8, 8, '0 0 8 8', `position:absolute;left:10px;top:${(K.GROUP_HEAD - 8) / 2}px;opacity:${on ? 1 : 0};transition:opacity 160ms`, [{ d, fill: 'none', stroke: c, 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]);
        el.appendChild(chev('M1 2.5 4 5.5 7 2.5', open));
        el.appendChild(chev('M2.5 1 5.5 4 2.5 7', !open));
        const plus = hover && o.live;
        // The right end, from the edge in (GroupHeader::refresh): the + under the pointer, then a
        // closed group's count and its dot, under the pointer too. The name keeps what they leave it.
        const ends = [];
        let right = plus ? 4 + 20 + 6 : 10;
        if (!open) {
          ends.push(h('span', `position:absolute;right:${right}px;top:0;height:${K.GROUP_HEAD}px;line-height:${K.GROUP_HEAD}px;font-size:11px;font-weight:500;color:${T.dim};font-variant-numeric:tabular-nums`, null, [String(e.count)]));
          right += Math.ceil(Win.textW(String(e.count), 500, 11));
          // a closed group says what its tabs ask of the user: a 6 pt dot 6 left of the count
          const said = this.groupInd(g.id);
          if (said) {
            ends.push(h('span', `position:absolute;right:${right + 6}px;top:${(K.GROUP_HEAD - 6) / 2}px;width:6px;height:6px;border-radius:50%;background:${said === 'q' ? T.warning : said === 'tick' ? T.success : T.error}`));
            right += 6 + 6;
          }
        }
        el.appendChild(h('div', `position:absolute;left:24px;right:${right + 6}px;top:-0.5px;height:${K.GROUP_HEAD}px;padding-left:2px;display:flex;align-items:center;font-size:11.5px;font-weight:600;color:${c};white-space:nowrap;overflow:hidden`, null, [g.name]));
        for (const end of ends) el.appendChild(end);
        if (plus) {
          const b = h('button', `position:absolute;right:4px;top:2px;width:20px;height:20px;padding:0;border:0;border-radius:5px;background:transparent;color:${T.dim};display:flex;align-items:center;justify-content:center;cursor:default`, { class: 'rx', 'aria-label': 'New Tab in Group', type: 'button' });
          b.appendChild(svg(20, 20, '0 0 20 20', null, [{ d: 'M10 6.5v7M6.5 10h7', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linecap': 'round' }]));
          b.addEventListener('mousedown', ev => ev.stopPropagation());
          b.addEventListener('click', ev => { ev.stopPropagation(); this.newTab(g.id); });
          el.appendChild(b);
        }
        return;
      }
      const t = e.tab;
      el.dataset.id = t.id;
      const sel = t.id === o.sel;
      if (e.kind === 'bundle') {
        // one tab's agents, a row each, on one face that says they share a tab, whether the tab is
        // selected or not; a row goes to its pane. The selection is the focused pane's row alone,
        // with the face of any selected row.
        el.style.background = P.bundle;
        el.style.boxShadow = 'none';
        const focus = this.focusOf(t);
        e.parts.forEach((p, k) => {
          const on = sel && p.i === focus;
          const sub = BM.shape(h('div', `position:absolute;left:0;right:0;top:${p.dy}px;height:${p.h}px` + (on ? `;background:${P.bundlePick};box-shadow:inset 0 0 0 1px ${P.selectedLine}` : '')), K.ROW_RADIUS);
          sub.className = on ? 'sr on' : 'sr';
          sub.dataset.pane = p.i;
          this.paintItem(sub, t, p.a, { h: p.h, strong: on, hover: false, n: n + k, edges: 0, ic: p.a.ic || t.ic, title: p.a.title || t.t, ind: this.agentBadge(t, p.a), same: p.same });
          el.appendChild(sub);
        });
        return;
      }
      el.style.background = sel ? P.selected : hover ? P.hover : 'transparent';
      el.style.boxShadow = sel ? P.selectedRing : 'none';
      const activity = this.activityOn();
      const a = activity || this.detailed() ? this.leadOf(t) : null;
      // One agent's line in Activity is its tab's row (its face, hover, × and key are the chip's) but
      // what it draws is the line: no deck, no running edge, the pane's own badge.
      this.paintItem(el, t, a, {
        h: e.h, strong: sel, hover, n, closable: true,
        edges: activity ? 0 : Math.min(2, Math.max(0, this.panesOf(t) - 1)),
        ic: activity && a ? a.ic || t.ic : this.icOf(t), title: activity && a && a.title ? a.title : this.titleOf(t),
        ind: activity && a ? this.agentBadge(t, a) : this.indOf(t)
      });
    }

    // The badge on a tile's corner, centred at (cx, cy): a question, a tick, or the failure's smaller
    // dot, in the role of its meaning. `halo` cuts a ring of 1.5 pt round it in that colour (a tile
    // cuts its own with a mask).
    static badge(ind, cx, cy, halo) {
      const side = ind === 'dot' ? 7 : 10;
      const b = h('span', `position:absolute;left:${cx - side / 2}px;top:${cy - side / 2}px;width:${side}px;height:${side}px;border-radius:50%;background:${ind === 'q' ? T.warning : ind === 'tick' ? T.success : T.error}` + (halo ? `;box-shadow:0 0 0 1.5px ${halo}` : ''));
      if (ind === 'q') b.appendChild(svg(10, 10, '-1.143 -1.143 14.286 14.286', 'position:absolute;left:0;top:0', [{ d: 'M4.3 4.6C4.3 2.5 7.7 2.5 7.7 4.6C7.7 5.8 6 5.8 6 7', fill: 'none', stroke: T.bg, 'stroke-width': 1.714, 'stroke-linecap': 'round' }, { tag: 'circle', cx: 6, cy: 8.85, r: 1, fill: T.bg }]));
      if (ind === 'tick') b.appendChild(svg(10, 10, '-2.333 -2.333 16.667 16.667', 'position:absolute;left:0;top:0', [{ d: 'M2.5 6.4 5 8.8 9.8 3.4', fill: 'none', stroke: T.bg, 'stroke-width': 2.333, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]));
      return b;
    }

    // The tile a tab wears, in a row of the column and on a chip alike: its deck, its program's
    // mark, the badge on its corner and the running edge, in a box 40 × 28 whose tile stands at
    // (2, 5). The caller places the box.
    tileLead(t, ic, ind, edges) {
      const o = this.o;
      const lead = h('div', 'position:absolute;width:40px;height:28px;pointer-events:none');
      if (o.icons === false) {
        if (ind) { const m = Win.small(ind); m.style.position = 'absolute'; m.style.left = '2px'; m.style.top = '8px'; lead.appendChild(m); }
        return lead;
      }
      const back = P.tileBack;
      const tileSh = `0 0.75px 1.5px ${P.tileShadow}, inset 0 0 0 0.75px ${P.tileLine}`;
      for (let step = edges; step >= 1; step--) {
        const c = deck(step, edges), cw = 22 * c.scale, ch = 18 * c.scale;
        lead.appendChild(BM.shape(h('span', `position:absolute;left:${2 + 11 + c.dx - cw / 2}px;top:${5 + (18 - ch) / 2}px;width:${cw}px;height:${ch}px;background:${back};box-shadow:${tileSh};transform:rotate(${-c.turn}deg)`), K.TILE_RADIUS));
      }
      const G = ICONS[ic] || ICONS.prompt;
      const brand = !!G.brand && o.iconColors === 'brand';
      const face = brand ? G.brand : P.tile;
      const mark = brand ? '#ffffff' : (T[G.tint] || T.fg);
      const rot = -deck(0, edges).turn;
      const badged = ind && ind !== 'ring';
      const side = ind === 'dot' ? 7 : 10;
      // a badge cuts a clear ring of 1.5 pt out of the tile, so whatever is behind shows round it
      const cut = badged ? side / 2 + 1.5 : 0;
      const cutMask = badged ? `-webkit-mask-image:radial-gradient(circle at 19.5px 2.5px, transparent ${cut}px, #000 ${cut + 0.4}px);mask-image:radial-gradient(circle at 19.5px 2.5px, transparent ${cut}px, #000 ${cut + 0.4}px);` : '';
      const tile = BM.shape(h('div', `position:absolute;left:2px;top:5px;width:22px;height:18px;background:${face};box-shadow:${tileSh};transform:rotate(${rot}deg);${cutMask}`), K.TILE_RADIUS);
      if (BM.faceParts(G)) {
        // a program's own picture (ProgramFace, Lay::Mark), redrawn from the screenshot
        tile.appendChild(svg(12, 12, '0 0 12 12', 'position:absolute;left:5px;top:3px', BM.faceParts(G)));
      } else {
        tile.appendChild(svg(12, 12, G.vb, 'position:absolute;left:5px;top:3px', [{ d: G.d, fill: G.fill ? mark : 'none', stroke: G.fill ? 'none' : mark, 'stroke-width': G.fill ? 0 : G.width || 1.35, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]));
      }
      lead.appendChild(tile);
      if (badged) {
        const wrap = h('div', `position:absolute;left:2px;top:5px;width:22px;height:18px;transform:rotate(${rot}deg)`);
        wrap.appendChild(Win.badge(ind, 19.5, 2.5));
        lead.appendChild(wrap);
      }
      // A server, on a tile that is not its own: a dot on the lower corner, the upper one being what the tab
      // asks of the user. On its own mark only for a marked server whose name the title does not say
      // (Label::server_dot).
      const remote = this.remoteOf(t);
      const named = remote && !t.who && String(this.titleOf(t)).includes(remote.host);
      if (remote && (ic !== 'server' || (remote.marked && !named))) tile.appendChild(h('span', `position:absolute;left:17px;top:13px;width:5px;height:5px;border-radius:50%;background:${remote.tone};box-shadow:0 0 0 1.25px ${this.halo}`));
      if (ind === 'ring') this.paintRun(t, lead, rot);
      return lead;
    }
    // The line round a running tab's tile (appearance.tab_running): `tail` a line with a fading tail going round,
    // `tail_ring` the same over a faint ring that stands, `breathe` a whole line that breathes. A turn keeps its
    // pace whatever the command's age; the phase comes from that age, as the app's does, so a row drawn again
    // keeps its line where it was. A window that does not run (a still) keeps the angle its data gives; under
    // Reduce Motion the line stands, at the top.
    paintRun(t, lead, rot) {
      const o = this.o, look = (o.settings && o.settings.tabRunning) || 'tail', half = K.RUN_GAP + K.RUN_WIDTH / 2, ROOM = 8;
      const reduced = !!(o.settings && o.settings.reduceMotion), running = o.live && !reduced;
      const seconds = running ? this.runningAge(t) / 1000 : 0;
      // ROOM round the 28 × 24 the tile's box gives it: a mask cuts at the element's edge.
      const w = 28 + 2 * ROOM, hgt = 24 + 2 * ROOM;
      const edge = svg(w, hgt, `${-ROOM} ${-ROOM} ${w} ${hgt}`, `position:absolute;left:${-1 - ROOM}px;top:${2 - ROOM}px;transform:rotate(${rot}deg)`, [
        { d: ringPath(11 + half, 9 + half, K.TILE_RADIUS + half, K.CORNER_SHAPE), fill: 'none', stroke: T.accent, 'stroke-width': K.RUN_WIDTH }
      ]);
      edge.classList.add('edge-ring');
      if (look === 'tail_ring') {
        const ring = edge.cloneNode(true);
        ring.style.opacity = K.RUN_RING / 100;
        lead.appendChild(ring);
      }
      if (look === 'breathe') {
        if (running) edge.style.animation = `edge-breathe ${K.RUN_BREATHE}s ease-in-out ${-(seconds % K.RUN_BREATHE)}s infinite`;
      } else {
        edge.style.webkitMaskImage = edge.style.maskImage = tailMask(K.RUN_TAIL);
        if (running) edge.style.animation = `edge-turn ${K.RUN_TURN}s linear ${-(seconds % K.RUN_TURN)}s infinite`;
        else edge.style.setProperty('--edge-a', (reduced || t.edgeAt == null ? 0 : t.edgeAt) + 'deg');
      }
      lead.appendChild(edge);
    }
    // One line of the list: the tile (with its deck, edge and badge), the title, and in Activity the
    // state, and with details where the program works and what it asks.
    paintItem(el, t, a, q) {
      const o = this.o;
      const ind = q.ind;
      const edges = q.edges;
      // the lead stands in the line's top band, a plain row's height, level with the name, however far
      // the status and the details run below (AgentRows::draw)
      const activity = this.activityOn();
      const lead = this.tileLead(t, q.ic, ind, edges);
      lead.style.left = (K.LEAD - 2) + 'px';
      // the tile's box is 28 high: level with the title in a row of any height, and in Activity's top band
      lead.style.top = activity ? '0px' : (K.ROW - 28) / 2 + 'px';
      el.appendChild(lead);
      // the title: a field from the lead's end, its text 2 in; the last 22 pt fade when it does not fit
      const rowW = o.sideW - 2 * K.EDGE;
      // a row keeps the indicator's room whether it shows or not, so the title stays put
      const leadW = o.icons === false ? K.INDICATOR : 22 + edges * 4;
      const textX = K.LEAD + leadW + K.GAP_ICON;
      const crowded = (q.hover && o.live && q.closable) || o.cmd;
      const room = rowW - K.LEAD - (crowded ? K.CROWD : K.END) - leadW - K.GAP_ICON;
      const titleTop = activity ? 5 : 0, titleH = activity ? 18 : K.ROW;
      const fade = `linear-gradient(to right, #000 calc(100% - 22px), rgba(0,0,0,.84) calc(100% - 16.5px), rgba(0,0,0,.5) calc(100% - 11px), rgba(0,0,0,.16) calc(100% - 5.5px), transparent)`;
      // A row's title fades where it overflows (tab_title::Title); an Activity line and a detail end
      // in an ellipsis (AgentRows::draw_line).
      const line = (top, hgt, text, style, full, cut) => {
        const box = h('div', `position:absolute;left:${textX}px;width:${room}px;top:${top}px;height:${hgt}px;padding-left:2px;box-sizing:border-box;display:flex;align-items:center;white-space:nowrap;overflow:hidden`);
        const span = h('span', cut ? `min-width:0;overflow:hidden;text-overflow:ellipsis;${style}` : `flex:none;${style}`, null, [text]);
        box.appendChild(span);
        if (full) box.title = full;
        el.appendChild(box);
        if (!cut) {
          const faded = () => { if (span.offsetWidth + 4 > room) box.style.webkitMaskImage = box.style.maskImage = fade; };
          if (el.isConnected) faded(); else requestAnimationFrame(faded);
        }
        return span;
      };
      const title = line(titleTop - 0.5, titleH, q.title, `font-size:${K.TITLE}px;font-weight:${q.strong ? K.TITLE_ON : K.TITLE_OFF};color:${q.strong || q.hover ? T.fg : T.dim}`, q.title, activity);
      title.className = 'ttl';
      this.speakTitle(title, t, q.title, q.strong);
      // Under the title: the question while there is one, else the last reply (cut with an ellipsis,
      // the whole text in the tooltip); then the status in Activity; then, at the row's foot, where
      // the agent works: the directory's own name and the branch, the whole path in the tooltip.
      let top = 24;
      if (this.detailed() && a) {
        const ask = this.said(a), reply = this.replyOf(a), text = ask || reply;
        if (text) {
          const lines = this.askLines(text);
          const box = `position:absolute;left:${textX}px;width:${room}px;top:${top}px;height:${lines * K.ASK_ROW}px;padding-left:2px;box-sizing:border-box;font-size:11px;line-height:14px;font-weight:500;overflow:hidden;overflow-wrap:break-word`;
          el.appendChild(ask
            ? h('div', `${box};color:${T.fg}`, null, ask.split(/(\s+)/).map(w => (/^\s+$/.test(w) ? w : h('span', 'white-space:nowrap', null, [w]))))
            : h('div', `${box};color:color-mix(in srgb, ${T.fg} 74%, transparent);display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:${lines}`, { title: reply }, [reply]));
          top += lines * K.ASK_ROW;
        }
      }
      if (activity) {
        const s = this.status(t, a);
        if (s) line(top, 16, s.text, `font-size:11px;font-weight:500;color:${s.color}`, null, true);
        top += 16;
      }
      if (this.detailed() && a) {
        const where = q.same ? '' : this.whereOf(a);
        if (where) line(top, K.PLACE_ROW, where, `font-size:11px;font-weight:500;color:${T.dim}`, a.dir, true);
      }
      // the ⌘ hint while ⌘ is held; × under the pointer; level with the title in a taller row
      const midY = (K.ROW - 20) / 2;
      if (o.cmd && q.n <= 9) {
        el.appendChild(h('span', `position:absolute;right:4px;width:26px;text-align:right;top:${midY}px;height:20px;line-height:20px;font-size:11px;font-weight:500;color:${T.dim};font-variant-numeric:tabular-nums`, null, ['⌘' + q.n]));
      } else if (q.hover && o.live && q.closable) {
        const x = h('button', `position:absolute;right:4px;top:${midY}px;width:20px;height:20px;padding:0;border:0;border-radius:5px;background:transparent;color:${T.dim};display:flex;align-items:center;justify-content:center;cursor:default`, { class: 'rx', 'aria-label': 'Close Tab', type: 'button' });
        x.appendChild(svg(20, 20, '0 0 20 20', null, [{ d: 'M7 7l6 6M13 7l-6 6', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linecap': 'round' }]));
        x.addEventListener('mousedown', ev => ev.stopPropagation());
        x.addEventListener('click', ev => { ev.stopPropagation(); this.closeTab(t.id); });
        el.appendChild(x);
      }
    }

    // The second line of an Activity row: bateri's own words for the state, and how long it has held.
    status(t, a) {
      if (a) {
        // A result already seen reads as rest (TerminalTab::agents).
        const st = Win.stateOf(a);
        const word = (STATUS[st] || STATUS.idle).t;
        const color = st === 'waiting' ? T.warning : st === 'failed' ? T.error : T.dim;
        return { text: word + ' · ' + (BM.Pane.duration(this.o.now - a.at, true) || 'now'), color };
      }
      return null;
    }

    // ── a pane's header (tab_head.rs) ──
    // A band over every pane in view, a tab's only one and a zoomed one too, so a pane can always be
    // taken by it: the program's mark with no tile (a dot on its corner says the pane's own signals),
    // the pane's title, and under the pointer the pane's tools at its end. Everything in it stands on
    // the terminal's own margin: a row 18 high (the tools', 22 × 18) with a gutter above and below, a
    // band of 34 (card::HEAD_PT); the mark 14 on the grid's left line, the title 6 from it at 12.5 pt
    // (its text 2 further in), the tools ending at the grid's right margin. Under the band the terminal
    // starts as it would with none, 8 in. Over a program's view (`view`) the band says what the view
    // is: its icon, where it runs, its name and title, and a Quit ⌃C that never waits for the pointer.
    paneOf(t, i) {
      const p = this.panesList(t)[i];
      const a = p.a;
      const busy = !a && p.term && p.term.kind === 'shell' && p.term.busy && !p.term.alt;
      // the header says who runs; the dock's folder row under it says where
      return { ic: p.ic, title: p.stock && p.stock() ? SHELL : p.title, dir: a ? a.dir || '' : p.dir || '', ind: a ? this.agentInd(t, a) : busy ? 'ring' : null, view: p.view || (p.term && p.term.view) || null };
    }
    // A program's mark with no tile (tab_bar::draw_mark alone), `side` square, in the theme's colour
    // of its kind — a mark the ink tints takes `ink`, the title's — and a program's own picture as
    // it is. What the pane reports is a dot on its corner in the role of its meaning, cut clear of
    // the mark (tab_bar::draw_corner_dot, tabs::list_dot: a question warning, a command running
    // accent): the Show All Tabs row's and the card map's way at this size.
    static bareMark(ic, ind, side, ink) {
      const G = ICONS[ic] || ICONS.prompt;
      const box = h('span', `position:absolute;width:${side}px;height:${side}px`);
      const mark = G.tint === 'fg' ? ink : (T[G.tint] || ink);
      if (BM.faceParts(G)) box.appendChild(svg(side, side, '0 0 12 12', 'position:absolute;left:0;top:0', BM.faceParts(G)));
      else box.appendChild(svg(side, side, G.vb, 'position:absolute;left:0;top:0', [{ d: G.d, fill: G.fill ? mark : 'none', stroke: G.fill ? 'none' : mark, 'stroke-width': G.fill ? 0 : G.width || 1.35, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]));
      const tone = { q: T.warning, ring: T.accent, dot: T.error, tick: T.success }[ind];
      if (tone) box.appendChild(h('span', `position:absolute;left:${side - 5}px;top:0;width:5px;height:5px;border-radius:50%;background:${tone};box-shadow:0 0 0 1px ${T.bg}`));
      return box;
    }
    // The hold (arrange::draw_grip): six dots in two columns 6 apart, rows 5.5 apart; the carried
    // card wears it.
    static grip(left, middle, color) {
      const s = svg(18, 24, '0 0 18 24', `position:absolute;left:${left}px;top:${middle - 12}px`, []);
      for (let c = 0; c < 2; c++) for (let r = 0; r < 3; r++) s.appendChild(h('svg:circle', null, { cx: 4.5 + c * 6, cy: 6.5 + r * 5.5, r: 1.25, fill: color || T.dim }));
      return s;
    }
    // A pane's tools (tab_head::Tool), in the order they stand; the tip says the name.
    static TOOLS = {
      right: { name: 'Split Right', d: 'M2.6 2.25h6.8A1.6 1.6 0 0 1 11 3.85v4.3a1.6 1.6 0 0 1-1.6 1.6H2.6A1.6 1.6 0 0 1 1 8.15v-4.3a1.6 1.6 0 0 1 1.6-1.6ZM6 2.4v7.2' },
      down: { name: 'Split Down', d: 'M2.6 2.25h6.8A1.6 1.6 0 0 1 11 3.85v4.3a1.6 1.6 0 0 1-1.6 1.6H2.6A1.6 1.6 0 0 1 1 8.15v-4.3a1.6 1.6 0 0 1 1.6-1.6ZM1.15 6h9.7' },
      tab: { name: 'Open in New Tab', d: 'M5.2 1.75H3.1a1.6 1.6 0 0 0-1.6 1.6v5.55a1.6 1.6 0 0 0 1.6 1.6h5.55a1.6 1.6 0 0 0 1.6-1.6V6.8M6.9 1.75h3.35V5.1M10.1 1.9 5.6 6.4' },
      close: { name: 'Close Split', d: 'M3.4 3.4l5.2 5.2M8.6 3.4l-5.2 5.2' }
    };
    tool(k, w, hgt, color, t, i) {
      const def = Win.TOOLS[k];
      const b = h('span', `display:flex;align-items:center;justify-content:center;width:${w}px;height:${hgt}px;border-radius:5px;color:${color};cursor:default`, { class: 'ptool', title: def.name, role: 'button', 'aria-label': def.name });
      b.appendChild(svg(14, 14, '0 0 12 12', 'display:block', [{ d: def.d, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.15, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]));
      // in the live window the tools act on the pane's place in the tree
      if (this.o.live && t) b.addEventListener('click', ev => {
        ev.stopPropagation();
        const p = this.panesList(t)[i];
        if (k === 'right' || k === 'down') this.splitPane(t, p, k === 'right' ? 'h' : 'v');
        if (k === 'close') this.closePane(t, p);
        if (k === 'tab') this.paneToTab(t, p);
      });
      return b;
    }
    // The handle's curve (tab_head HANDLE_CURVE) and the carry's glyph (tab_head::draw_carry): on the tools'
    // 12-unit grid, two lines and a head on each end, REACH in from the grid's edge, HEAD back on each side.
    static HANDLE_CURVE = 'cubic-bezier(0.2, 0, 0, 1)';
    static CARRY = (() => {
      const REACH = 0.9, HEAD = 1.6;
      let d = `M6 ${REACH}V${12 - REACH}M${REACH} 6H${12 - REACH}`;
      for (const [[x, y], [dx, dy]] of [[[6, REACH], [0, 1]], [[6, 12 - REACH], [0, -1]], [[REACH, 6], [1, 0]], [[12 - REACH, 6], [-1, 0]]])
        d += `M${x + (dx - dy) * HEAD} ${y + (dy + dx) * HEAD}L${x} ${y}L${x + (dx + dy) * HEAD} ${y + (dy - dx) * HEAD}`;
      return d;
    })();
    // The tools on a header: Open in New Tab only beside other panes, a tab's only pane is the tab already.
    static toolsFor(n) { return n > 1 ? ['right', 'down', 'tab', 'close'] : ['right', 'down', 'close']; }

    // q: { focused, hov (the pointer is on it, in a still), tools, left / right (the grid's side
    //      margins), carded }. Pressed and dragged, the header carries its pane (move.js).
    paneHead(t, i, w, q) {
      const p = this.paneOf(t, i);
      const G = K.GUTTER, band = K.HEAD;
      // The card's light on its top edge (card.rs FrameBox, tab_head draw): warm on the focused card of
      // a dark theme, white on the others, plain white on a light theme. An inset line thins out round
      // the corners the way "the band less itself moved one line down" does.
      const light = !q.carded ? 'none' : `inset 0 1px 0 var(--bt-card-light${q.focused ? '-focus' : ''})`;
      const head = h('div', `position:absolute;left:0;top:0;right:0;height:${band}px;background:${T.bg};box-shadow:${light};font-family:${BM.SANS};line-height:normal;white-space:pre;z-index:1;cursor:default`, { class: 'phead' + (q.hov ? ' hov' : '') });
      const M = 14, ink = q.focused ? T.fg : T.dim;
      const v = p.view;
      if (v && v.face) {
        // the program's own icon, a little over the mark on its middle (FACE 16, FACE_CORNER 4.5)
        const face = h('span', `position:absolute;left:${q.left - 1}px;top:${G + (K.TH - 16) / 2}px;width:16px;height:16px;border-radius:4.5px;overflow:hidden;display:flex;align-items:center;justify-content:center;background:${v.face.ground || 'transparent'}`);
        face.appendChild(Win.faceMark(v.face, ink));
        head.appendChild(face);
      } else {
        const lead = Win.bareMark(p.ic, p.ind, M, ink);
        lead.style.left = q.left + 'px';
        lead.style.top = (G + (K.TH - M) / 2) + 'px';
        head.appendChild(lead);
      }
      const x0 = q.left + M + K.GAP_ICON + 2;
      // Quit over a view: at the grid's right margin; the tools come in left of it
      const quitW = v ? Math.ceil(Win.textW('Quit\u2002', 500, 11.5) + Win.textW('⌃C', 400, 11)) + 2 * 8 : 0;
      const end = v ? q.right + quitW + 6 : q.right;
      const tools = q.tools || [];
      const toolsW = tools.length ? tools.length * K.TW + (tools.length - 1) * 2 : 0;
      const rest = Math.max(0, w - x0 - end), busy = Math.max(0, w - x0 - toolsW - K.GAP_ICON - end);
      // a view's title that is the program's name in other letters is not written after it (view_strip::strip)
      const vtitle = v && v.title && v.program && v.title.toLowerCase() === v.program.toLowerCase() ? '' : v && v.title;
      const box = h('div', `position:absolute;left:${x0}px;top:${G - 0.5}px;height:${K.TH}px;width:${rest}px;padding-left:2px;box-sizing:border-box;display:flex;align-items:center;overflow:hidden`, { class: 'ptbox', title: v ? [v.place, v.program, vtitle].filter(Boolean).join('  ') : p.title });
      box.style.setProperty('--busy', busy + 'px');
      const weight = q.focused ? 600 : 500;
      let textW = 2;
      if (v) {
        // the place in the info role, the program in the title's ink, the view's title dim, an en and a
        // thin space between them (WORD_GAP), so a fade cuts the title first
        const words = [[v.place, T.info, 400, 12], [v.program, ink, weight, K.TITLE], [vtitle, T.dim, 400, 12]].filter(w => w[0]);
        words.forEach((wd, k) => {
          const text = (k ? '\u2002\u2009' : '') + wd[0];
          box.appendChild(h('span', `flex:none;font-size:${wd[3]}px;font-weight:${wd[2]};color:${wd[1]}`, null, [text]));
          textW += Win.textW(text, wd[2], wd[3]);
        });
      } else {
        box.appendChild(h('span', `flex:none;font-size:${K.TITLE}px;font-weight:${weight};color:${ink}`, null, [p.title]));
        textW += Win.textW(p.title, weight, K.TITLE);
      }
      if (Win.overflows(textW, rest)) box.classList.add('fade');
      if (Win.overflows(textW, busy)) box.classList.add('fh');
      head.appendChild(box);
      if (tools.length) {
        const bar = h('div', `position:absolute;right:${end}px;top:${G}px;display:flex;gap:2px`, { class: 'ptools' });
        for (const k of tools) bar.appendChild(this.tool(k, K.TW, K.TH, T.dim, t, i));
        head.appendChild(bar);
      }
      if (v) {
        const quit = h('div', `position:absolute;right:${q.right}px;top:${G}px;width:${quitW}px;height:${K.TH}px;box-sizing:border-box;border-radius:5px;background:${BM.ink(T.fg, 0.08)};box-shadow:inset 0 0 0 1px ${BM.ink(T.fg, 0.16)};display:flex;align-items:center;justify-content:center;white-space:pre;cursor:default`, { class: 'pquit', role: 'button', title: v.tip || 'Quit' });
        quit.style.paddingBottom = '1px';
        quit.appendChild(h('span', `font-size:11.5px;font-weight:500;color:${T.fg}`, null, ['Quit\u2002']));
        quit.appendChild(h('span', `font-size:11px;color:${T.dim}`, null, ['⌃C']));
        if (this.o.live) quit.addEventListener('click', ev => { ev.stopPropagation(); if (this.quitView) this.quitView(t, i); });
        head.appendChild(quit);
      }
      // The name is the handle (tab_head Pill, pane_drag::can_carry): the header's left edge to the title's
      // visible end, the band's height. Under the pointer a pill comes round the mark and the title — it ends
      // HANDLE_END after the title and never past the title's place, which the tools take while they show —
      // and the mark turns into the carry's glyph. None where nothing can be carried: a floating card's
      // header moves its card, a lone pane of a lone tab has nowhere to go. The rest of the header carries
      // nothing; along the window's top it moves the window (split::head_press), which a page cannot.
      const floating = tools.includes('dock');
      const carries = !floating && (this.panesOf(t) > 1 || this.tabs.length > 1);
      if (carries) {
        const lead = head.firstChild;
        lead.classList.add('plead');
        const markX = q.left, room = x0 + (tools.length ? busy : rest);
        const x = markX - K.HANDLE_PAD, y = G + (K.TH - K.HANDLE_TALL) / 2 - 0.5;
        const endX = Math.max(Math.min(x0 + textW + K.HANDLE_END, room), markX + M + K.HANDLE_PAD);
        // the card's corner (card::corner_pt, the cards' C − 8) less the pill's distance from its side and top:
        // both turn round one centre
        const radius = Math.max(0, Math.min(K.CORNER - 8 - Math.max(0, Math.min(x, y)), K.HANDLE_TALL / 2));
        head.insertBefore(h('div', `position:absolute;left:${x}px;top:${y}px;width:${endX - x}px;height:${K.HANDLE_TALL}px;border-radius:${radius}px;background:${BM.ink(ink, K.HANDLE_FILL)};pointer-events:none`, { class: 'pname' }), head.firstChild);
        const glyph = svg(M, M, '0 0 12 12', `position:absolute;left:${markX}px;top:${G + (K.TH - M) / 2}px`, [{ d: Win.CARRY, fill: 'none', stroke: ink, 'stroke-width': 1.15, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]);
        glyph.setAttribute('class', 'pcarry');
        head.appendChild(glyph);
        // the window lights what is under the pointer `.hot` and asks again after a render (setHot,
        // syncHot): a header drawn anew under a still pointer is born lit and nothing eases in again
        head.appendChild(h('div', `position:absolute;left:0;top:0;width:${endX}px;height:100%;z-index:2`, { class: 'pzone', title: box.title }));
      }
      if (this.o.live) head.addEventListener('mousedown', ev => {
        if (ev.button !== 0 || ev.target.closest('.ptool,.pquit') || !this.armCarry) return;
        // a pane is carried by its name; a floating card's header moves the card wherever it is pressed
        if (!floating && !ev.target.closest('.pzone')) return;
        const n = this.panesOf(t);
        // a tab's only pane is the tab: carrying it is carrying the tab
        this.armCarry(ev, n > 1 ? { kind: 'pane', tab: t, pane: this.panesList(t)[i] } : { kind: 'tab', tab: t });
      });
      return head;
    }
    // A view's icon drawn from a mark's data: a glyph in its ink, or as it is.
    static faceMark(face, ink) {
      if (BM.faceParts(face)) return svg(16, 16, '0 0 12 12', 'display:block', BM.faceParts(face));
      return svg(16, 16, face.vb || '0 0 12 12', 'display:block', [{ d: face.d, fill: face.fill ? (face.mark || ink) : 'none', stroke: face.fill ? 'none' : (face.mark || ink), 'stroke-width': 1.35, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]);
    }

    // ── the tree's tools (live) ──
    // Split Right / Down: a new shell beside the pane, half its room; Close Split: the pane goes
    // and its sibling takes its room; Open in New Tab: the pane becomes a tab after this one.
    splitPane(t, p, d) {
      const fresh = Win.newPane(t, 1, null);
      // a new pane is an empty shell in the folder of the pane it was split from
      const from = BM.term.of(p, t), dir = from.path || BM.term.HOME;
      fresh.term = BM.term.shell({ path: dir, branch: from.branch || null });
      // its name is the folder's until its shell speaks, then what the shell says (its OSC title)
      const name = `${BM.term.identity().user}@${fresh.host || BM.term.identity().host}:${BM.term.tilde(dir)}`;
      fresh.title = dir === BM.term.HOME ? '~' : dir.split('/').pop();
      const single = this.panesOf(t) === 1;
      const before = single ? this.bodiesBefore(t) : null;
      t.tree = Win.replaceLeaf(t.tree, p, { d, a: { p }, b: { p: fresh }, r: 0.5 });
      Win.settle(t);
      t.focus = this.panesList(t).indexOf(fresh);
      t.zoom = null;
      BM.Arrival.begin(fresh.term, () => this.render(), { settings: this.o.settings, onPrompt: () => { fresh.title = name; } });
      // one pane became two: the first slides into its card, the newcomer grows from the edge it was split off
      if (before) this.slideNext(t, before, { pane: fresh, d });
      this.set({});
    }
    // ── a slide between one pane and two (split_view::slide, card::slide) ──
    // The panes are laid out once, at their final places, and each pane's body plays a transform from where it
    // stood to where it stands; a body stretches with it, as a layer does. The headers are at their final places
    // from the start. Two panes never overlap: a growing one's edge goes as fast as the other's.
    bodiesBefore(t) {
      const lp = this.lastPanes;
      if (!lp || lp.tab !== t) return [];
      return lp.laid.map(r => ({ p: r.p, x: r.x, y: r.y + K.HEAD, w: r.w, h: r.h - K.HEAD }));
    }
    slideNext(t, before, grows) {
      if (this.o.settings && this.o.settings.reduceMotion) return;
      this.sliding = { tab: t, before, grows: grows || null, t0: document.timeline.currentTime, wall: performance.now(), secs: 0.22 };
    }
    // Quit ⌃C over a view: the program goes, the pane is its shell again.
    quitView(t, i) {
      const p = this.panesList(t)[i];
      p.term = BM.term.shell({ path: BM.term.HOME });
      p.view = null;
      if (p.ic !== 'prompt') { p.ic = 'prompt'; if (i === 0) t.ic = 'prompt'; }
      p.title = t.t = `${BM.term.identity().user}@${BM.term.identity().host}:~`;
      this.set({});
    }
    // The splits' zoom alone: the focused pane fills the tab, the others wait; again brings them back.
    // Zoom Pane (⌥⌘., the tool, a floating pane's zoom, the motion) is bateri/zoom.js, which takes this over.
    zoomSplit() {
      const t = this.tabs.find(x => x.id === this.o.sel);
      if (!t || this.panesOf(t) < 2) return;
      t.zoom = t.zoom != null ? null : this.paneFocusOf(t);
      this.set({});
    }
    // Equalize Splits (⌃⌘=): every split gives its two sides room by the panes in them.
    equalize() {
      const t = this.tabs.find(x => x.id === this.o.sel);
      if (!t) return;
      const walk = n => { if (n.p) return 1; const a = walk(n.a), b = walk(n.b); n.r = a / (a + b); return a + b; };
      walk(this.treeOf(t));
      this.set({});
    }
    // Merge into Current Tab: the tab's panes join the tab on screen.
    mergeTab(t, d) {
      const cur = this.tabs.find(x => x.id === this.o.sel);
      if (!cur || cur === t) return;
      cur.tree = { d, a: this.treeOf(cur), b: this.treeOf(t), r: 0.5 };
      Win.settle(cur);
      this.tabs.splice(this.tabs.indexOf(t), 1);
      this.set({});
    }
    // ── groups: a new one, a tab into one, one undone ──
    newGroup(t) {
      const id = 'g' + Date.now();
      const n = (this.o.groups || []).length + 1;
      const g = { id, name: 'Group ' + n };
      this.o.groups = (this.o.groups || []).concat([g]);
      this.moveToGroup(t, id);
      this.beginRenameGroup(g);
    }
    // the flat order keeps a group's tabs together (groups::Groups)
    moveToGroup(t, id) {
      t.g = id;
      const i = this.tabs.indexOf(t);
      this.tabs.splice(i, 1);
      const mates = this.tabs.filter(x => (x.g || null) === (id || null));
      const at = mates.length ? this.tabs.indexOf(mates[mates.length - 1]) + 1 : this.tabs.length;
      this.tabs.splice(at, 0, t);
      this.o.groups = (this.o.groups || []).filter(g => this.tabs.some(x => x.g === g.id));
      this.set({});
    }
    ungroup(g) {
      for (const t of this.tabs) if (t.g === g.id) t.g = null;
      this.o.groups = (this.o.groups || []).filter(x => x !== g);
      this.set({});
    }
    // ── naming: a field over the row or chip's name (tabs::Row::field) ──
    beginRename(t) {
      const el = this.root.querySelector(`.tchip[data-id="${t.id}"]`) || [...this.list.children].find(c => c.dataset.id === t.id);
      if (el) this.nameField(el, this.titleOf(t), v => { t.custom = v || null; this.set({}); }, 8);
    }
    beginRenameGroup(g) {
      const el = [...this.list.children].find(c => c.dataset.gid === g.id);
      if (el) this.nameField(el, g.name, v => { if (v) g.name = v; this.set({}); }, 22);
    }
    nameField(el, value, done, left) {
      const f = h('input', `position:absolute;left:${left}px;right:6px;top:3px;height:22px;box-sizing:border-box;padding:0 5px;border:0;border-radius:5px;outline:none;background:${T.bg};box-shadow:0 0 0 2px ${T.accent};color:${T.fg};font:500 12.5px ${BM.SANS};z-index:3`, { type: 'text', 'aria-label': 'Tab name' });
      f.value = value;
      let over = false;
      const end = commit => { if (over) return; over = true; f.remove(); if (commit) done(f.value.trim()); };
      f.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') end(true); else if (ev.key === 'Escape') end(false); });
      f.addEventListener('blur', () => end(true));
      f.addEventListener('mousedown', ev => ev.stopPropagation());
      el.appendChild(f);
      f.focus();
      f.select();
    }
    closePane(t, p) {
      const rest = Win.removeLeaf(t.tree, p);
      if (!rest) return;
      // two panes became one: the survivor opens out to the whole area
      const before = this.panesOf(t) === 2 ? this.bodiesBefore(t) : null;
      t.tree = rest; Win.settle(t);
      if (before) this.slideNext(t, before);
      this.set({});
    }
    paneToTab(t, p) {
      const rest = Win.removeLeaf(t.tree, p);
      if (!rest) return;
      const before = this.panesOf(t) === 2 ? this.bodiesBefore(t) : null;
      t.tree = rest; Win.settle(t);
      if (before) this.slideNext(t, before);
      const n = Win.tabOf(p, t.g);
      this.tabs.splice(this.tabs.indexOf(t) + 1, 0, n);
      this.select(n.id);
    }
    // a tab made of a pane (a carried pane let go between rows, Open in New Tab)
    static tabOf(p, g) {
      const n = { id: 'n' + (Win.tid = (Win.tid || 0) + 1) + '-' + Date.now(), g: g || null, ic: p.ic, t: p.title, agents: p.a ? [p.a] : [], panes: 1, tree: { p } };
      if (p.a && p.a.st === 'working') n.edgeAt = 220;
      return n;
    }
    static replaceLeaf(n, p, by) { if (n.p) return n.p === p ? by : n; return { d: n.d, a: Win.replaceLeaf(n.a, p, by), b: Win.replaceLeaf(n.b, p, by), r: n.r }; }
    // the tree without pane `p`; null when it was the last
    static removeLeaf(n, p) {
      if (n.p) return n.p === p ? null : n;
      const a = Win.removeLeaf(n.a, p), b = Win.removeLeaf(n.b, p);
      if (!a) return b;
      if (!b) return a;
      return { d: n.d, a, b, r: n.r };
    }
    // where each pane stands in `box` (split::Tree::layout_spaced): `gap` between two
    static layoutTree(n, box, gap, out = []) {
      if (n.p) { out.push({ p: n.p, x: box.x, y: box.y, w: box.w, h: box.h }); return out; }
      if (n.d === 'h') {
        const w1 = Math.round((box.w - gap) * n.r);
        Win.layoutTree(n.a, { x: box.x, y: box.y, w: w1, h: box.h }, gap, out);
        Win.layoutTree(n.b, { x: box.x + w1 + gap, y: box.y, w: box.w - w1 - gap, h: box.h }, gap, out);
      } else {
        const h1 = Math.round((box.h - gap) * n.r);
        Win.layoutTree(n.a, { x: box.x, y: box.y, w: box.w, h: h1 }, gap, out);
        Win.layoutTree(n.b, { x: box.x, y: box.y + h1 + gap, w: box.w, h: box.h - h1 - gap }, gap, out);
      }
      return out;
    }

    // The handles between panes (split_view Handle): the gap or the line is where a split is dragged;
    // a side keeps at least room for a header and a few rows.
    paintHandles(t, area, carded) {
      if (!this.o.live || t.zoom != null) return;
      const gap = carded ? 8 : 1, MIN = K.HEAD + 80;
      const walk = (n, box) => {
        if (n.p) return;
        const horizontal = n.d === 'h';
        const size = horizontal ? box.w : box.h;
        const first = Math.round((size - gap) * n.r);
        const at = (horizontal ? box.x : box.y) + first;
        const grab = 8; // the hit stands over the gap, a little wider than a line
        const el = h('div', horizontal
          ? `position:absolute;left:${at + gap / 2 - grab / 2}px;top:${box.y}px;width:${grab}px;height:${box.h}px;cursor:col-resize;z-index:2`
          : `position:absolute;left:${box.x}px;top:${at + gap / 2 - grab / 2}px;width:${box.w}px;height:${grab}px;cursor:row-resize;z-index:2`);
        el.addEventListener('mousedown', ev => {
          if (ev.button !== 0) return;
          ev.preventDefault();
          ev.stopPropagation();
          const from = this.local(ev), r0 = n.r;
          const move = e => {
            const p = this.local(e), d = horizontal ? p.x - from.x : p.y - from.y;
            n.r = Math.max(MIN / size, Math.min(1 - MIN / size, r0 + d / (size - gap)));
            this.render();
          };
          const up = () => { removeEventListener('mousemove', move, true); removeEventListener('mouseup', up, true); };
          addEventListener('mousemove', move, true);
          addEventListener('mouseup', up, true);
        });
        this.pane.appendChild(el);
        if (horizontal) {
          walk(n.a, { x: box.x, y: box.y, w: first, h: box.h });
          walk(n.b, { x: box.x + first + gap, y: box.y, w: box.w - first - gap, h: box.h });
        } else {
          walk(n.a, { x: box.x, y: box.y, w: box.w, h: first });
          walk(n.b, { x: box.x, y: box.y + first + gap, w: box.w, h: box.h - first - gap });
        }
      };
      walk(this.treeOf(t), area);
    }

    // One card of a slide: its body from the place it stood, on the app's curve. A drawing in the middle of
    // the slide finds it where it stands, by the slide's own start. While it plays the card shows no ground and
    // no shadow of its own (the shade waits out the slide) and the bodies are not cut at their cards.
    playSlide(card, r, band, carded, foot) {
      const sl = this.sliding;
      // the wall clock says when it is over: the page's timeline only moves with frames
      if (performance.now() - sl.wall >= sl.secs * 1000) { this.sliding = null; return; }
      const to = { x: r.x, y: r.y + band, w: r.w, h: r.h - band };
      const was = sl.before.find(b => b.p === r.p);
      let from = was;
      // split::sliver: a line along the far edge of the split it was made by
      if (!from && sl.grows && sl.grows.pane === r.p) from = sl.grows.d === 'h' ? { x: to.x + to.w, y: to.y, w: 0, h: to.h } : { x: to.x, y: to.y + to.h, w: to.w, h: 0 };
      if (!from || (from.x === to.x && from.y === to.y && from.w === to.w && from.h === to.h)) return;
      const body = card.querySelector('.bt-term');
      const radius = card.style.borderRadius;
      card.style.overflow = 'visible';
      card.style.background = 'transparent';
      card.style.boxShadow = 'none';
      body.style.background = T.bg;
      body.style.borderRadius = radius;
      body.style.transformOrigin = `0 ${band}px`;
      const sx = Math.max(from.w, 0.001) / to.w, sy = Math.max(from.h, 0.001) / to.h;
      const play = body.animate([{ transform: `translate(${from.x - to.x}px,${from.y - to.y}px) scale(${sx},${sy})` }, { transform: 'none' }], { duration: sl.secs * 1000, easing: 'cubic-bezier(.2,.8,.2,1)' });
      play.startTime = sl.t0;
      play.onfinish = () => {
        card.style.overflow = 'hidden';
        card.style.background = T.bg;
        card.style.boxShadow = foot ? foot.slice(0, -1) : 'none';
        body.style.background = '';
      };
    }

    // The focus frame: one line of the container's, over the panes, moved rather than redrawn.
    paintRing(at) {
      const el = this.ringEl || (this.ringEl = this.content.appendChild(h('div', `position:absolute;box-sizing:border-box;pointer-events:none;z-index:3;transition:left 200ms cubic-bezier(.2,.8,.2,1),top 200ms cubic-bezier(.2,.8,.2,1),width 200ms cubic-bezier(.2,.8,.2,1),height 200ms cubic-bezier(.2,.8,.2,1)`)));
      if (!at) { this.ringPending = true; el.style.display = 'none'; return; }
      // shown for the first time it stands where it is meant to; after that it slides
      if (el.style.display === 'none' && this.ringPending && !this.ringWasOn) el.style.transition = 'none';
      this.ringPending = false;
      Object.assign(el.style, { display: '', left: at.x + 'px', top: at.y + 'px', width: at.w + 'px', height: at.h + 'px', borderRadius: at.radius, border: `2px solid ${T.focus}` });
      this.ringWasOn = true;
    }

    // The selected tab's content. Carded, its panes are cards on the ground, 8 apart and 8 from the
    // window's edges (none at the column, none under a title row); otherwise they fill it, one
    // hairline between two. Every pane wears its header. `framed` ([appearance] focus_frame): a split
    // tab's focused pane wears a 2 pt line in the theme's accent, inside its edge, under either style;
    // one pane has none, and the line slides from pane to pane (card::FocusRing, MOVE_SECS).
    renderPane(t, side, carded, framed) {
      this.pane.textContent = '';
      this.lastPanes = null;
      this.paintRing(null);
      if (!t) return;
      const o = this.o;
      const ls = this.panesList(t);
      const n = ls.length;
      // the card gap round the cards (split_view::spacing): none beside the column, whose margin is
      // the gap there, and none at the top under a title row — the cards start right under it;
      // with the column shown no title row stands over them and the top keeps the gap
      const G = K.GUTTER, C = K.CORNER;
      const padT = carded && side ? 8 : 0, padL = carded && !side ? 8 : 0, padR = carded ? 8 : 0, padB = carded ? 8 : 0;
      const area = { x: padL, y: padT, w: o.w - (side ? o.sideW : 0) - padL - padR, h: o.h - (side ? 0 : K.TR) - padT - padB };
      // flush panes meet in a hairline: the container's own colour shows in a 1 pt gap
      this.pane.style.padding = '0';
      this.pane.style.background = carded ? 'transparent' : T.sep;
      // a zoomed pane fills the tab; it keeps its header and its tools (split::Tree::layout_zoomed_spaced)
      const zoomed = t.zoom != null && ls[t.zoom] ? ls[t.zoom] : null;
      const laid = zoomed ? [{ p: zoomed, x: area.x, y: area.y, w: area.w, h: area.h }] : Win.layoutTree(this.treeOf(t), area, carded ? 8 : 1);
      this.lastPanes = { tab: t, area, laid, carded, side };
      const focus = this.paneFocusOf(t);
      laid.forEach(r => {
        const i = ls.indexOf(r.p);
        const L = r.x <= area.x + 0.5, R = r.x + r.w >= area.x + area.w - 0.5, Tp = r.y <= area.y + 0.5, B = r.y + r.h >= area.y + area.h - 0.5;
        // a flush pane takes the window's corner where it has one, so a frame follows the curve
        const radius = carded ? `${C - 8}px` : `0 ${R && Tp && side ? C : 0}px ${R && B ? C : 0}px ${L && B && !side ? C : 0}px`;
        // the grid's margins (CellMetrics::with_corners, from the pane's bottom corners): 8 round
        // a card; a flush pane's side at a window corner keeps 12.5. Under a header the grid
        // starts below its band, 8 in as it starts without one.
        const atCorner = Math.max(G, C - G);
        const left = !carded && L && B && !side ? atCorner : G;
        const right = !carded && R && B ? atCorner : G;
        // the header's band over the pane: the terminal starts under it, 8 in as without one
        const band = K.HEAD;
        // card::footing: a card stands off the ground on its shadow, nearer while it has the keyboard
        const foot = carded ? (i === focus ? 'var(--bt-foot-focus)' : 'var(--bt-foot-rest)') + ',' : '';
        const card = h('div', `position:absolute;left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;background:${T.bg};border-radius:${radius};box-shadow:${foot ? foot.slice(0, -1) : 'none'};overflow:hidden`, { class: 'pcard' });
        card.dataset.pid = r.p.id;
        const s = o.settings || {};
        const redraw = () => this.render();
        card.appendChild(BM.Pane.render(r.p, {
          w: r.w, h: r.h, left, right, top: band, tab: t, now: o.now, settings: s, live: o.live, redraw,
          originX: (side ? o.sideW : 0) + r.x,
          focused: (n < 2 || i === focus) && o.focused !== false,
          dim: n > 1 && i !== focus && !!s.dimUnfocused && o.focused !== false
        }));
        if (this.sliding && this.sliding.tab === t) this.playSlide(card, r, band, carded, foot);
        const panel = BM.Search && r.p.term ? BM.Search.panel(r.p.term, r.w, band, redraw) : null;
        if (panel) card.appendChild(panel);
        // a press in the pane takes the keyboard from the find field
        card.addEventListener('mousedown', ev => { if (r.p.term && r.p.term.search && !ev.target.closest('.bfind')) r.p.term.search.keyboard = false; });
        card.appendChild(this.paneHead(t, i, r.w, { focused: (n < 2 || i === focus) && o.focused !== false, hov: o.headHover === i, tools: Win.toolsFor(n), left, right, carded }));
        // The light over the card (card.rs FrameBox): on a dark theme a sheen under its top, warm and
        // with a faint ring while the card has the keyboard. The pointer goes through it.
        if (carded) {
          const lit = (n < 2 || i === focus) && o.focused !== false;
          card.appendChild(h('div', `position:absolute;inset:0;z-index:2;pointer-events:none;border-radius:inherit;background:var(--bt-card-sheen${lit ? '-focus' : ''});box-shadow:${lit ? 'var(--bt-card-ring-focus)' : 'none'}`));
        }
        if (framed && n > 1 && i === focus && !zoomed) this.paintRing({ x: r.x, y: r.y, w: r.w, h: r.h, radius });
        // a click gives the pane the keyboard (not the click that ends a carry)
        if (n > 1) card.addEventListener('click', () => { if (this.carried) return; if (this.paneFocusOf(t) !== i) { t.focus = i; this.set({}); } });
        this.pane.appendChild(card);
      });
      this.paintHandles(t, area, carded);
    }
  }

  BM.Win = Win;
  BM.STATUS = STATUS;
  BM.ago = ago;
  BM.glyph = glyph;
  BM.fit = fit;
  BM.deck = deck;
})();
