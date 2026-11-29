// The big view (Window ▸ Show All Tabs, ⇧⌘\), drawn over a window: the left column of machines,
// the grid of every tab as a picture of its panes, the search plate at the bottom. Measures and
// motion are bt-shell-macos overview.rs and overview/motion.rs, the model bt-shell-common
// overview.rs (the Rust constant a number comes from is named where it stands):
// - a cover over the whole window, the side column included; only the title row is left to the
//   window (the lights stay), the ground is the dock's (palette::Look::of);
// - the pictures are the panes' real screens, each drawn at the size it has in the window and
//   scaled to fill its place in the tile, the left edge and the bottom kept (bt_gpu::tile_crop);
// - one search row takes the keyboard: arrows move the selection, ↵ goes to the tab, ⇥ / ⇧⇥ the
//   next / previous machine, Esc clears the search and then closes; a press on a tab goes to it.
//
//   const ov = new BM.Overview(mock);   // mock = BM.create(…)
//   ov.show(); ov.hide(); ov.toggle(); ov.open;
//
// Not drawn: the servers' terminals in the background (their sections, Open All in New Tab, End
// Terminal, dragging a terminal onto a pane), a server's load block under its row, ⌥↵ and ⌘↵.
(function () {
  const BM = globalThis.BM;
  const { h, T, P, K } = BM;

  // bt-shell-macos overview.rs
  const C = {
    TOP_AIR: 16, BOTTOM_AIR: 8,                     // TOP_AIR, BOTTOM_AIR
    PLATE_HEIGHT: 44, PLATE_GAP: 16, PLATE_SIDE: 24, PLATE_RADIUS: 12, PLATE_PAD: 18, // PLATE_*
    FIELD_SIZE: 14, FIELD_TEXT_X: 2, FIELD_TEXT_Y: -2.5, // FIELD_SIZE, FIELD_TEXT_X, FIELD_TEXT_Y
    KEYS_SHARE: 0.45, KEYS_MAX: 340,                // KEYS_SHARE, KEYS_MAX
    RADIUS: 8, RING: 2.5, RING_AIR: 4,              // RADIUS, RING, RING_AIR
    REVEAL_AIR: 16, LINE_SCROLL: 12,                // REVEAL_AIR, LINE_SCROLL
    OPEN_SCALE: 1.06, OPEN_SECS: 0.16,              // OPEN_SCALE, OPEN_SECS
    DIM_COVER: 0.62,                                // DIM_COVER
    NAME_SIZE: 13, SMALL_SIZE: 12, GAP_AFTER_ICON: 7, GAP_AFTER_NAME: 10, // NAME_SIZE, SMALL_SIZE, GAP_AFTER_*
    SIDE: 244, SIDE_INSET: 14, MACHINE_ROW: 46, MACHINE_GAP: 2, ROW_TEXT: 12, // SIDE, SIDE_INSET, MACHINE_*, ROW_TEXT
    LOAD_LINE: 17, LOAD_PAD: 8, SPARK_HEIGHT: 22, SPARK_BAR: 4, SPARK_GAP: 2, STATS_MS: 3000, // LOAD_LINE, LOAD_PAD, SPARK_*, [remote] stats_interval
    HINT: '⇥ next machine   ⇧⇥ previous',           // HINT
    RETURN_KEY: '↵', NAME_LEAST: 48,                // RETURN_KEY, NAME_LEAST
    // bt-shell-common overview.rs
    MIN_TILE: 240, MAX_TILE: 400, GAP: 28, ROW_GAP: 22, MARGIN: 48, // MIN_TILE, MAX_TILE, GAP, ROW_GAP, MARGIN
    NAME_ROW: 30, HEADING_ROW: 40, PANE_GAP: 2,     // NAME_ROW, HEADING_ROW, PANE_GAP
    MIN_ASPECT: 0.35, MAX_ASPECT: 1.2,              // MIN_ASPECT, MAX_ASPECT
    // overview/motion.rs
    SELECT_SECS: 0.14, FILTER_SECS: 0.26,           // SELECT_SECS, FILTER_SECS
    LEAVE_SHARE: 0.6, LEAVE_SCALE: 0.96, ARRIVE_DELAY: 0.2, ARRIVE_SCALE: 0.96, // LEAVE_SHARE, LEAVE_SCALE, ARRIVE_DELAY, ARRIVE_SCALE
    // bt-shell-common tabs.rs / bt-shell-macos tab_bar.rs
    MAP_REFRESH: 500,                               // tabs::MAP_REFRESH (ms): the pictures are taken afresh this often
    TAB_RADIUS: 7,                                  // tabs::BUTTON_RADIUS: the selected machine row's corner
    ICON_SIDE: 16, TILE_RADIUS: 4.8, MARK_LISTED: 11, LIST_DOT: 5, // PALETTE_ICON_SIDE (LIST_SIDE), TILE_RADIUS, MARK_LISTED, LIST_DOT
    TILE_LINE: 0.75, TILE_DROP: 0.75, TILE_BLUR: 1.5 // TILE_LINE, TILE_DROP, TILE_BLUR
  };
  C.PLATE_AREA = C.PLATE_HEIGHT + 2 * C.PLATE_GAP;  // PLATE_AREA
  BM.OVERVIEW = C;

  // motion.rs `ease`: ease-out quart, 1 − (1 − t)⁴
  const EASE = 'cubic-bezier(.25,1,.5,1)';
  const ms = secs => Math.round(secs * 1000);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const quart = t => 1 - Math.pow(1 - clamp(t, 0, 1), 4);

  // ── the model (bt-shell-common overview.rs) ──

  const ALL = { k: 'all' }, LOCAL = { k: 'local' };
  // ── what the column says of a server (overview::load, server_card::used_of, cpu_label) ──
  function uptimeText(seconds) {
    const days = Math.floor(seconds / 86400), hours = Math.floor(seconds / 3600) % 24, minutes = Math.floor(seconds / 60) % 60;
    if (!days && !hours) return `${minutes} min`;
    if (!days) return `${hours} h ${minutes} min`;
    return days === 1 ? '1 day' : `${days} days`;
  }
  function usedOf(used, total) {
    const GIB = Math.pow(2, 30), MIB = Math.pow(2, 20);
    if (!total) return '—';
    const big = total >= GIB, unit = big ? GIB : MIB;
    const text = v => (v / unit).toFixed(big ? 1 : 0);
    return `${text(used)} / ${text(total)} ${big ? 'GB' : 'MB'}`;
  }
  // { rows: [[label, value]], os, levels: the CPU's last levels, 0–7 }
  function loadOf(st) {
    const rows = [[st.cores ? `CPU · ${st.cores} cores` : 'CPU', st.cpu + '%'], ['Memory', usedOf(st.memUsed, st.memTotal)]];
    if (st.disk != null) rows.push(['Disk', st.disk + '%']);
    if (st.uptime != null) rows.push(['Up', uptimeText(st.uptime)]);
    return { rows, os: st.os || null, levels: st.levels || [] };
  }
  // overview.rs load_height: the block under the selected server's row
  const loadHeight = l => 2 * C.LOAD_PAD + (l.rows.length + (l.os ? 1 : 0)) * C.LOAD_LINE + (l.levels.length ? C.SPARK_HEIGHT + 4 : 0);

  const same = (a, b) => a.k === b.k && a.host === b.host;
  const title = m => (m.k === 'all' ? 'All tabs' : m.k === 'local' ? 'This Computer' : BM.remoteName(m.host)); // ALL_TABS, LOCAL, Machine::title
  const holds = (m, pane) => m.k === 'all' || (m.k === 'local' ? !pane.host : pane.host === m.host); // Machine::holds
  const tabsText = n => `${n} ${n === 1 ? 'tab' : 'tabs'}`;   // tabs_text

  // The search's matching (palette/matching.rs, as bateri/palette.js has it): a substring scores, a word
  // start and the title's start more; letters in order score less; case and accents do not count.
  const fold = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\u0131/g, 'i');
  function match(q, title, sub) {
    const t = fold(title), w = fold(q);
    const at = t.indexOf(w);
    if (at >= 0) return { score: 100 + (at === 0 ? 40 : /\W/.test(t[at - 1] || ' ') ? 25 : 0), marks: Array.from({ length: w.length }, (_, k) => at + k) };
    const marks = [];
    let i = 0;
    for (let k = 0; k < t.length && i < w.length; k++) if (t[k] === w[i]) { marks.push(k); i++; }
    if (i === w.length && marks[marks.length - 1] - marks[0] < w.length * 4) return { score: 40 + marks.filter((m, k) => k && m === marks[k - 1] + 1).length * 4, marks };
    if (sub && fold(sub).includes(w)) return { score: 45, marks: [] };
    return null;
  }
  // hit_of: found when the tab's name matches or a pane on the machine has a program or a folder that does
  function hitOf(tab, machine, q) {
    const own = match(q, tab.name);
    const panes = [];
    let best = null;
    for (const p of tab.panes.filter(p => holds(machine, p))) {
      const found = match(q, p.name, p.dir || '');
      if (!found) continue;
      panes.push(p.id);
      if (!best || found.score > best.score) best = { score: found.score, p, marks: found.marks };
    }
    if (!own && !panes.length) return null;
    return { nameMarks: own ? own.marks : [], panes, program: best ? { text: best.p.name, marks: best.marks } : null };
  }

  // columns / tile_width: how many pictures fit along a row of a view `width` wide, and how wide each is
  function columnsOf(width) {
    const room = width - 2 * C.MARGIN + C.GAP;
    if (!isFinite(room) || room <= 0) return 1;
    return Math.max(1, Math.floor(room / (C.MIN_TILE + C.GAP)));
  }
  function tileWidth(width, columns) {
    const room = (width - 2 * C.MARGIN - (columns - 1) * C.GAP) / Math.max(1, columns);
    return isFinite(room) ? Math.floor(clamp(room, 1, C.MAX_TILE)) : 1;
  }
  // Layout::new: rows from the top (origin 0, before any scroll) — a group's heading, then tiles
  function layoutOf(tabs, width, aspect) {
    const columns = columnsOf(width), tw = tileWidth(width, columns);
    const a = isFinite(aspect) ? clamp(aspect, C.MIN_ASPECT, C.MAX_ASPECT) : C.MIN_ASPECT;
    const tile = [tw, Math.round(tw * a)];
    const rows = [], cells = [];
    let group = null;
    tabs.forEach((tab, index) => {
      const g = tab.group ? tab.group.id : null;
      const fresh = g !== group;
      if (fresh) {
        group = g;
        if (tab.group) { const n = tabs.filter(o => o.group && o.group.id === g).length; rows.push({ kind: 'heading', text: `${tab.group.name} · ${tabsText(n)}` }); }
      }
      const last = rows[rows.length - 1];
      if (last && last.kind === 'tiles' && !fresh && last.cells.length < columns) { cells.push([rows.length - 1, last.cells.length]); last.cells.push(index); }
      else { cells.push([rows.length, 0]); rows.push({ kind: 'tiles', cells: [index] }); }
    });
    const tops = [];
    let bottom = 0;
    rows.forEach((row, at) => {
      const top = at === 0 ? 0 : bottom + C.ROW_GAP;
      tops.push(top);
      bottom = top + (row.kind === 'heading' ? C.HEADING_ROW : tile[1] + C.NAME_ROW);
    });
    const grid = columns * tile[0] + (columns - 1) * C.GAP;
    return {
      columns, tile, rows, cells, tops, height: bottom,
      left: Math.max(0, Math.floor((width - grid) / 2)),
      picture(i) { const c = cells[i]; return c && { x: this.left + c[1] * (tile[0] + C.GAP), y: tops[c[0]], w: tile[0], h: tile[1] }; },
      heading(row) { return { x: this.left, y: tops[row], w: columns * (tile[0] + C.GAP) - C.GAP, h: C.HEADING_ROW }; },
      tabAt(x, y) { for (let i = 0; i < cells.length; i++) { const p = this.picture(i); if (x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h + C.NAME_ROW) return i; } return -1; },
      visible(scroll, height) { return cells.map((_, i) => i).filter(i => { const p = this.picture(i); return p.y + p.h + C.NAME_ROW > scroll && p.y < scroll + height; }); },
      maxScroll(height) { return Math.max(0, bottom - height); },
      reveal(i, scroll, height, pad) { // the scroll that has cell i in a viewport `height` tall, moving as little as it can
        const p = this.picture(i);
        if (!p) return clamp(scroll, 0, this.maxScroll(height));
        const top = p.y - pad, bot = p.y + p.h + C.NAME_ROW + pad;
        return clamp(top < scroll ? top : bot > scroll + height ? bot - height : scroll, 0, this.maxScroll(height));
      }
    };
  }
  // tabs::inset_tile: a pane's share of the picture less half of `gap` at each inner edge
  function insetTile(place, w, hh, gap) {
    const E = 0.001, half = gap / 2;
    const l = place.x > E ? half : 0, t = place.y > E ? half : 0;
    const r = place.x + place.w < 1 - E ? half : 0, b = place.y + place.h < 1 - E ? half : 0;
    return { x: place.x * w + l, y: place.y * hh + t, w: place.w * w - l - r, h: place.h * hh - t - b };
  }

  let styled = false;
  // the motion the pointer and the keys make is CSS; Reduce Motion drops it (`still`)
  function style() {
    if (styled) return;
    styled = true;
    document.head.appendChild(h('style', null, null, [
      `.btov.still *{transition:none!important}` +
      `.btov input::placeholder{color:${T.dim};opacity:1}` +
      `.btov input::selection{background:${BM.ink(T.accent, 0.35)}}`
    ]));
  }

  class Overview {
    constructor(mock) {
      this.mock = mock;
      this.win = mock.win;
      this.isOpen = false;
    }
    get open() { return this.isOpen; }
    get still() { return !!this.mock.settings['motion.reduce_motion']; }
    toggle() { if (this.isOpen) this.hide(); else this.show(); }

    // ── opening and closing ──
    // The view over the window's content, the tab the window shows selected, the keyboard on its field;
    // it settles from OPEN_SCALE larger and fades in over OPEN_SECS.
    show() {
      if (this.isOpen) return;
      const pal = this.mock.palette;
      if (pal && pal.open) pal.hide(); // the palette and this view are not open at once
      style();
      this.isOpen = true;
      const here = this.win.o.sel;
      this.m = { all: this.facts(), machine: ALL, glance: null, query: '', hits: new Map(), shown: [], selected: here, pointed: null };
      this.scroll = 0;
      this.cells = new Map();
      this.heads = new Map();
      this.build();
      this.reshow();
      this.relayout();
      this.setScroll(this.lay.reveal(this.selIndex(), 0, this.viewport(), C.REVEAL_AIR), false);
      this.win.root.appendChild(this.el);
      this.paintSel(false);
      this.fillPics();
      this.appear();
      this.sig = this.signature();
      this.timer = setInterval(() => this.wake(), C.MAP_REFRESH);
      this.offSettings = this.mock.on('settings', () => this.refit());
      setTimeout(() => this.field.focus({ preventScroll: true }), 0);
      this.mock.fire('overview', { open: true });
    }
    // The view leaves the way it came — growing a little and fading — and is taken off at the end.
    hide() {
      if (!this.isOpen) return;
      this.isOpen = false;
      clearInterval(this.timer);
      if (this.offSettings) this.offSettings();
      const el = this.el, quick = this.still;
      this.mock.fire('overview', { open: false });
      if (quick) { el.remove(); return; }
      el.style.pointerEvents = 'none';
      const a = el.animate([{ transform: 'none', opacity: 1 }, { transform: `scale(${C.OPEN_SCALE})`, opacity: 0 }], { duration: ms(C.OPEN_SECS), easing: 'cubic-bezier(.42,0,1,1)', fill: 'forwards' }); // CAMediaTimingFunction EaseIn
      a.onfinish = () => el.remove();
      setTimeout(() => el.remove(), ms(C.OPEN_SECS) + 60); // where animations do not run
    }
    appear() {
      if (this.still) return;
      this.el.animate([{ transform: `scale(${C.OPEN_SCALE})`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: ms(C.OPEN_SECS), easing: 'cubic-bezier(0,0,.58,1)' }); // tab_bar Ease::Out
    }

    // ── what the window holds ──
    // The tabs in the strip's order — the ungrouped first, then each group's — with their panes where
    // the split tree puts them (fractions of the content), the machine each is on, and what they report.
    facts() {
      const w = this.win, groups = w.o.groups || [];
      const S = 10000; // layoutTree rounds: ask for a big box and take fractions
      const order = w.tabs.filter(t => !t.g);
      const ids = groups.map(g => g.id).concat(w.tabs.filter(t => t.g && !groups.some(g => g.id === t.g)).map(t => t.g));
      for (const id of ids.filter((id, k) => ids.indexOf(id) === k)) order.push(...w.tabs.filter(t => t.g === id));
      return order.map(t => {
        const at = w.tabs.indexOf(t), g = t.g ? (groups.find(x => x.id === t.g) || { id: t.g, name: t.g }) : null;
        const focus = w.paneFocusOf(t);
        const laid = BM.Win.layoutTree(w.treeOf(t), { x: 0, y: 0, w: S, h: S }, 0);
        const ls = w.panesList(t);
        return {
          id: t.id, t, name: w.titleOf(t), ic: w.icOf(t), ind: w.indOf(t),
          group: g && { id: g.id, name: g.name },
          key: at < 9 ? '⌘' + (at + 1) : null, // the digit that reaches it
          panes: laid.map(r => {
            const term = BM.term.of(r.p, t);
            return { id: r.p.id, p: r.p, place: { x: r.x / S, y: r.y / S, w: r.w / S, h: r.h / S }, host: term.remote ? term.remote.host : null, stats: term.remote ? BM.term.statsOf(term.remote) : null, name: r.p.title, dir: r.p.a ? r.p.a.dir : r.p.dir, focused: ls.indexOf(r.p) === focus };
          })
        };
      });
    }
    signature() { return JSON.stringify(this.facts().map(t => [t.id, t.name, t.ic, t.ind, t.key, t.group && t.group.name, t.panes.map(p => [p.id, p.host, p.place, p.name])])); }
    // The aspect of a tab's picture: the window's content, height over width
    contentSize() {
      const o = this.win.o, side = !o.top && o.side;
      return { w: o.w - (side ? o.sideW : 0), h: o.h - (side ? 0 : K.TR) };
    }
    // Where a tab's panes stand in the window (split_view::spacing: cards 8 apart and 8 from the edges,
    // none under a title row nor beside the column; flush panes a hairline apart): the sizes the pictures are taken at.
    paneSizes(tab) {
      const w = this.win, o = w.o, side = !o.top && o.side, carded = o.panes !== 'lines';
      const padT = carded && side ? 8 : 0, padL = carded && !side ? 8 : 0, padR = carded ? 8 : 0, padB = carded ? 8 : 0;
      const area = { x: padL, y: padT, w: o.w - (side ? o.sideW : 0) - padL - padR, h: o.h - (side ? 0 : K.TR) - padT - padB };
      const out = new Map();
      for (const r of BM.Win.layoutTree(w.treeOf(tab.t), area, carded ? 8 : 1)) out.set(r.p.id, { w: r.w, h: r.h });
      return out;
    }

    // ── the state: which tabs the machine and the search leave, the selection ──
    machines() {
      const all = this.m.all;
      const count = m => all.filter(t => t.panes.some(p => holds(m, p))).length;
      const rows = [{ machine: ALL, count: all.length }];
      if (count(LOCAL)) rows.push({ machine: LOCAL, count: count(LOCAL) });
      const hosts = [];
      for (const p of all.flatMap(t => t.panes)) if (p.host && !hosts.includes(p.host)) hosts.push(p.host);
      hosts.sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
      for (const host of hosts) rows.push({ machine: { k: 'host', host }, count: count({ k: 'host', host }), stats: all.flatMap(t => t.panes).find(p => p.host === host).stats });
      return rows.map(r => Object.assign(r, { title: title(r.machine), text: tabsText(r.count) }));
    }
    selIndex() { return this.m.shown.findIndex(t => t.id === this.m.selected); }
    // reshow: the tabs the machine leaves (and the search finds); the selection stays on a tab still among them
    reshow() {
      const m = this.m, q = m.query.trim();
      const on = m.all.filter(t => t.panes.some(p => holds(m.machine, p)));
      m.hits = new Map();
      if (!q) m.shown = on;
      else m.shown = on.filter(t => { const hit = hitOf(t, m.machine, q); if (hit) m.hits.set(t.id, hit); return !!hit; });
      if (!m.shown.some(t => t.id === m.selected)) m.selected = m.shown.length ? m.shown[0].id : null;
      const sel = m.shown.find(t => t.id === m.selected);
      if (!sel || !sel.panes.some(p => p.id === m.pointed)) m.pointed = null;
    }
    // Overview::dim: not on the machine the grid is of (or the one the pointer is over in the column), or the
    // search found other panes of the tab, or the pointer is over another pane of the selected tab
    dim(tab, pane) {
      const m = this.m, lit = m.glance || m.machine, hit = m.hits.get(tab.id);
      return !holds(lit, pane) || (!!hit && hit.panes.length > 0 && !hit.panes.includes(pane.id)) || (m.selected === tab.id && m.pointed != null && m.pointed !== pane.id);
    }

    // ── building ──
    build() {
      const o = this.win.o, W = o.w, H = o.h;
      const el = this.el = h('div', `position:absolute;inset:0;z-index:4;overflow:hidden;background:var(--bt-dock);font-family:${BM.SANS};color:${T.fg};user-select:none;-webkit-user-select:none;cursor:default;outline:0`, { class: 'btov' + (this.still ? ' still' : ''), tabindex: '-1' });
      // The grid scrolls under the title row, and stops above the plate; the lights (z 5) stay over it.
      this.clip = h('div', `position:absolute;left:0;top:${K.TR}px;width:${W}px;height:${H - K.TR - C.PLATE_AREA}px;overflow:hidden`);
      this.scrollEl = h('div', `position:absolute;left:0;top:${C.TOP_AIR}px;width:${W}px;height:0`);
      this.clip.appendChild(this.scrollEl);
      this.ring = h('div', `position:absolute;box-sizing:border-box;pointer-events:none;z-index:2;opacity:0;transition:left ${ms(C.SELECT_SECS)}ms ${EASE},top ${ms(C.SELECT_SECS)}ms ${EASE},width ${ms(C.SELECT_SECS)}ms ${EASE},height ${ms(C.SELECT_SECS)}ms ${EASE},opacity ${ms(C.SELECT_SECS)}ms`);
      this.scrollEl.appendChild(this.ring);
      this.col = h('div', `position:absolute;left:0;top:0;width:${C.SIDE}px;height:${H}px`);
      // a new column: its rows and its load block are drawn anew
      this.loadEl = null;
      this.colSig = null;
      this.fill = h('div', `position:absolute;left:${C.SIDE_INSET}px;width:${C.SIDE - 2 * C.SIDE_INSET}px;height:${C.MACHINE_ROW}px;border-radius:${C.TAB_RADIUS}px;background:${P.selected};box-shadow:inset 0 0 0 1px ${P.selectedLine};transition:top ${ms(C.FILTER_SECS)}ms ${EASE}`);
      this.col.appendChild(this.fill);
      this.rowsEl = h('div', 'position:absolute;inset:0');
      this.col.appendChild(this.rowsEl);
      // On the search row's line, level with the plate's words.
      this.col.appendChild(h('div', `position:absolute;left:${C.SIDE_INSET + C.ROW_TEXT}px;top:${H - C.PLATE_GAP - C.PLATE_HEIGHT}px;height:${C.PLATE_HEIGHT}px;line-height:${C.PLATE_HEIGHT}px;font-size:${C.SMALL_SIZE - 0.5}px;color:${T.dim};white-space:nowrap`, null, [C.HINT]));
      this.plate = h('div', `position:absolute;left:${C.SIDE + C.PLATE_SIDE}px;top:${H - C.PLATE_GAP - C.PLATE_HEIGHT}px;width:${W - C.SIDE - 2 * C.PLATE_SIDE}px;height:${C.PLATE_HEIGHT}px;border-radius:${C.PLATE_RADIUS}px;background:var(--bt-band);box-shadow:inset 0 0 0 1px var(--bt-pal-line)`);
      // the field: its text sits on the plate's middle line (FIELD_TEXT_Y puts it there); it is as wide as the plate less the keys' room
      const keys = this.keysRoom();
      this.field = h('input', `position:absolute;left:${C.PLATE_PAD}px;top:${(C.PLATE_HEIGHT - 22) / 2}px;width:${Math.max(40, W - C.SIDE - 2 * C.PLATE_SIDE - 2 * C.PLATE_PAD - keys)}px;height:22px;box-sizing:border-box;border:0;outline:0;background:transparent;padding:0 0 0 ${C.FIELD_TEXT_X}px;font:400 ${C.FIELD_SIZE}px ${BM.SANS};color:${T.fg};caret-color:AccentColor`, { spellcheck: 'false', autocomplete: 'off' });
      this.field.addEventListener('input', () => this.queried());
      this.hintsEl = h('div', 'position:absolute;inset:0;pointer-events:none');
      this.plate.append(this.field, this.hintsEl);
      el.append(this.clip, this.col, this.plate);
      el.addEventListener('keydown', e => this.key(e));
      // A press on the cover keeps the keyboard on the field.
      el.addEventListener('mousedown', e => { if (e.target !== this.field) e.preventDefault(); this.field.focus({ preventScroll: true }); this.press(e); });
      el.addEventListener('mousemove', e => this.moved(e));
      el.addEventListener('mouseleave', () => this.left());
      el.addEventListener('wheel', e => { e.preventDefault(); this.setScroll(this.scroll + e.deltaY * (e.deltaMode === 1 ? C.LINE_SCROLL : 1), false); }, { passive: false });
    }
    keysRoom() { return Math.min((this.win.o.w - C.SIDE - 2 * C.PLATE_SIDE) * C.KEYS_SHARE, C.KEYS_MAX); } // keys_room

    viewport() { return Math.max(1, this.win.o.h - K.TR - C.TOP_AIR - C.PLATE_AREA); } // viewport
    maxScroll() { return Math.max(0, this.lay.height + C.BOTTOM_AIR - this.viewport()); } // max_scroll
    setScroll(v, animate) {
      this.scroll = clamp(v, 0, this.maxScroll());
      this.scrollEl.style.transition = animate && !this.still ? `transform ${ms(C.SELECT_SECS)}ms ${EASE}` : 'none';
      this.scrollEl.style.transform = `translateY(${-this.scroll}px)`;
      this.fillPics();
    }

    // The grid for the window as it is now, and the elements of its cells and headings moved to their places:
    // those that stay slide, those that go fade and shrink a little, those that come fade in once the others
    // are clearing (motion.rs); `moving` is false at the opening, a resize and a wake, which do not move.
    relayout(moving) {
      const o = this.win.o, m = this.m, c = this.contentSize();
      const was = this.lay, wasScroll = this.laidAt == null ? 0 : this.laidAt;
      this.lay = layoutOf(m.shown, o.w - C.SIDE, c.h / c.w);
      this.scroll = clamp(this.scroll, 0, this.maxScroll());
      this.scrollEl.style.transition = 'none';
      this.scrollEl.style.transform = `translateY(${-this.scroll}px)`;
      const lay = this.lay, fx = moving && !this.still, dur = ms(C.FILTER_SECS);
      const tileKey = lay.tile.join('x');
      // cells
      const keep = new Set();
      m.shown.forEach((tab, i) => {
        const p = lay.picture(i);
        let cell = this.cells.get(tab.id);
        const fresh = !cell;
        if (fresh) { cell = { id: tab.id, el: h('div', 'position:absolute'), rect: null }; this.cells.set(tab.id, cell); this.scrollEl.appendChild(cell.el); }
        cell.i = i;
        const sig = JSON.stringify([tab.name, tab.ic, tab.ind, tab.key, tileKey, tab.panes.map(q => [q.id, q.place]), m.hits.has(tab.id) ? m.hits.get(tab.id) : null]);
        if (cell.sig !== sig) { cell.sig = sig; this.fillCell(cell, tab, lay); }
        cell.tab = tab;
        cell.el.dataset.i = i;
        Object.assign(cell.el.style, { left: p.x + C.SIDE + 'px', top: p.y + 'px', width: p.w + 'px', height: p.h + C.NAME_ROW + 'px' });
        if (fx && fresh) {
          cell.el.animate([{ opacity: 0, transform: `scale(${C.ARRIVE_SCALE})` }, { opacity: 1, transform: 'none' }], { duration: dur * (1 - C.ARRIVE_DELAY), delay: dur * C.ARRIVE_DELAY, easing: EASE, fill: 'backwards' });
        } else if (fx && cell.rect) {
          const dx = cell.rect.x - p.x, dy = (cell.rect.y - wasScroll) - (p.y - this.scroll);
          if (dx || dy) cell.el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: dur, easing: EASE });
        }
        cell.rect = p;
        keep.add(tab.id);
      });
      for (const [id, cell] of this.cells) {
        if (keep.has(id)) continue;
        this.cells.delete(id);
        this.ghost(cell.el, cell.rect, wasScroll, fx, dur, 'cell');
      }
      // headings
      const hkeep = new Set();
      lay.rows.forEach((row, at) => {
        if (row.kind !== 'heading') return;
        const r = lay.heading(at);
        let head = this.heads.get(row.text);
        const fresh = !head;
        if (fresh) {
          const el = h('div', `position:absolute;height:${C.HEADING_ROW}px`);
          // draw_text at rect.y + 0.35 h, 0.65 h tall, 2 in from the heading's left; SMALL_SIZE semibold, dim
          el.appendChild(h('div', `position:absolute;left:2px;top:${C.HEADING_ROW * 0.35}px;height:${C.HEADING_ROW * 0.65}px;line-height:${C.HEADING_ROW * 0.65}px;font-size:${C.SMALL_SIZE}px;font-weight:600;color:${T.dim};white-space:nowrap`, null, [row.text]));
          head = { el, rect: null };
          this.heads.set(row.text, head);
          this.scrollEl.appendChild(el);
        }
        Object.assign(head.el.style, { left: r.x + C.SIDE + 'px', top: r.y + 'px', width: r.w + 'px' });
        if (fx && fresh) head.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur * (1 - C.ARRIVE_DELAY), delay: dur * C.ARRIVE_DELAY, easing: EASE, fill: 'backwards' });
        else if (fx && head.rect) {
          const dx = head.rect.x - r.x, dy = (head.rect.y - wasScroll) - (r.y - this.scroll);
          if (dx || dy) head.el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: dur, easing: EASE });
        }
        head.rect = r;
        hkeep.add(row.text);
      });
      for (const [text, head] of this.heads) {
        if (hkeep.has(text)) continue;
        this.heads.delete(text);
        this.ghost(head.el, head.rect, wasScroll, fx, dur, 'heading');
      }
      this.laidAt = this.scroll;
      this.paintColumn(fx);
    }
    // A cell or heading that goes: it stays where it was on screen, fading and shrinking a little, and is gone
    // after LEAVE_SHARE of the motion.
    ghost(el, rect, wasScroll, fx, dur, kind) {
      if (!fx || !rect) { el.remove(); return; }
      el.style.top = rect.y - wasScroll + this.scroll + 'px';
      el.style.pointerEvents = 'none';
      const a = el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `scale(${kind === 'cell' ? C.LEAVE_SCALE : 1})` }], { duration: dur * C.LEAVE_SHARE, easing: EASE, fill: 'forwards' });
      a.onfinish = () => el.remove();
    }

    // ── a cell: the tab's picture and the name row under it ──
    fillCell(cell, tab, lay) {
      const el = cell.el, [tw, th] = lay.tile, hit = this.m.hits.get(tab.id);
      el.textContent = '';
      cell.covers = new Map();
      cell.slots = [];
      // The picture: each pane where the tab's tree puts it, a thin gap between neighbours showing the band.
      const pic = h('div', `position:absolute;left:0;top:0;width:${tw}px;height:${th}px;border-radius:${C.RADIUS}px;overflow:hidden;background:var(--bt-band)`);
      for (const p of tab.panes) {
        const r = insetTile(p.place, tw, th, C.PANE_GAP);
        const slot = h('div', `position:absolute;left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;overflow:hidden;background:${T.bg}`);
        // A pane that gives way to another is covered with DIM_COVER of the ground (paint_tab)
        const cover = h('div', `position:absolute;inset:0;z-index:1;background:${BM.ink('var(--bt-dock)', C.DIM_COVER)};opacity:0;transition:opacity ${ms(C.SELECT_SECS)}ms ${EASE}`);
        slot.appendChild(cover);
        cell.covers.set(p.id, cover);
        cell.slots.push({ pane: p, slot, r });
        pic.appendChild(slot);
      }
      // The hairline round the picture (edge_of): the ink at 10 %, one device pixel, inside the rounded edge
      pic.appendChild(h('div', `position:absolute;inset:0;z-index:3;border-radius:${C.RADIUS}px;box-shadow:inset 0 0 0 ${1 / (globalThis.devicePixelRatio || 2)}px ${BM.ink(T.fg, 0.1)};pointer-events:none`));
      el.appendChild(pic);
      cell.pic = pic;
      cell.filled = false;
      // The name row: the icon and name from the left, the key at the right and, while it is the selected one,
      // what ↵ does just left of the key — a place of its own, so it stands still whatever the name's length.
      const rowW = tw, small = C.SMALL_SIZE;
      const row = h('div', `position:absolute;left:0;top:${th}px;width:${rowW}px;height:${C.NAME_ROW}px`);
      let left = 2;
      row.appendChild(this.icon(tab.ic, tab.ind, left, (C.NAME_ROW - C.ICON_SIDE) / 2));
      left += C.ICON_SIDE + C.GAP_AFTER_ICON;
      let right = rowW - 2;
      if (tab.key) {
        const kw = BM.textW(tab.key, 400, small);
        row.appendChild(h('div', `position:absolute;left:${right - kw}px;top:0;height:${C.NAME_ROW}px;line-height:${C.NAME_ROW}px;font-size:${small}px;color:${T.dim};white-space:nowrap`, null, [tab.key]));
        right = right - kw - C.GAP_AFTER_NAME;
      }
      // paint_verb: the verb's room is taken from the name's by as much as the cell is selected; a row too short to hold it beside the name gets none
      const verb = ' Go to Tab', vw = BM.textW(C.RETURN_KEY, 600, small) + BM.textW(verb, 400, small);
      const hasVerb = !(right - vw - C.GAP_AFTER_NAME < left + C.NAME_LEAST);
      cell.verb = null;
      if (hasVerb) {
        cell.verb = h('div', `position:absolute;left:${right - vw}px;top:0;height:${C.NAME_ROW}px;line-height:${C.NAME_ROW}px;font-size:${small}px;color:${T.accent};white-space:pre;opacity:0;transition:opacity ${ms(C.SELECT_SECS)}ms ${EASE}`, null, [h('span', 'font-weight:600', null, [C.RETURN_KEY]), verb]);
        row.appendChild(cell.verb);
      }
      cell.geo = { left, off: right - left, on: hasVerb ? right - (vw + C.GAP_AFTER_NAME) - left : right - left };
      const nameStyle = `position:absolute;left:${left}px;top:0;height:${C.NAME_ROW}px;line-height:${C.NAME_ROW}px;font-size:${C.NAME_SIZE}px;font-weight:500;white-space:nowrap;overflow:hidden;transition:width ${ms(C.SELECT_SECS)}ms ${EASE},color ${ms(C.SELECT_SECS)}ms ${EASE}`;
      cell.name = h('div', nameStyle);
      this.marked(cell.name, tab.name, hit ? hit.nameMarks : [], 500);
      row.appendChild(cell.name);
      cell.nameW = BM.textW(tab.name, 500, C.NAME_SIZE);
      // The program the search found in a pane, beside the name: `api  cargo test` (placed by paintSel: it
      // takes what the name leaves of its room, and only when that is more than 24)
      cell.prog = null;
      if (hit && hit.program) {
        cell.prog = h('div', `position:absolute;top:0;height:${C.NAME_ROW}px;line-height:${C.NAME_ROW}px;font-size:${small}px;color:${T.dim};white-space:nowrap;overflow:hidden;display:none`);
        this.marked(cell.prog, hit.program.text, hit.program.marks, 400);
        row.appendChild(cell.prog);
      }
      el.appendChild(row);
    }
    // `text` with the letters at `marks` semibold in the accent
    marked(el, text, marks, weight) {
      const set = new Set(marks || []);
      Array.from(text).forEach((ch, k) => el.appendChild(set.has(k) ? h('span', `font-weight:600;color:${T.accent}`, null, [ch]) : document.createTextNode(ch)));
    }
    // The tab's icon (palette_icon, LIST_SIDE across): its mark on its tile as the chips wear it, and what the tab
    // reports as a dot on the corner with the icon cut clear round it (draw_corner_dot).
    icon(ic, ind, x, y) {
      const G = BM.ICONS[ic] || BM.ICONS.prompt;
      const brand = !!G.brand && this.win.o.iconColors === 'brand';
      const mark = brand ? '#ffffff' : (T[G.tint] || T.fg);
      const S = C.ICON_SIDE, role = { ring: T.accent, q: T.warning, dot: T.error, tick: T.success }[ind];
      const cut = C.LIST_DOT / 2 + 1; // the dot's circle, and a ring of 1 pt clear round it
      const mask = role ? `-webkit-mask-image:radial-gradient(circle at ${S - C.LIST_DOT / 2}px ${C.LIST_DOT / 2}px, transparent ${cut}px, #000 ${cut + 0.4}px);mask-image:radial-gradient(circle at ${S - C.LIST_DOT / 2}px ${C.LIST_DOT / 2}px, transparent ${cut}px, #000 ${cut + 0.4}px);` : '';
      const box = h('div', `position:absolute;left:${x}px;top:${y}px;width:${S}px;height:${S}px`);
      const face = h('div', `position:absolute;inset:0;border-radius:${C.TILE_RADIUS}px;background:${brand ? G.brand : P.tile};box-shadow:0 ${C.TILE_DROP}px ${C.TILE_BLUR}px ${P.tileShadow},inset 0 0 0 ${C.TILE_LINE}px ${P.tileLine};${mask}`);
      const m = C.MARK_LISTED, at = (S - m) / 2;
      if (BM.faceParts(G)) face.appendChild(BM.svg(m, m, '0 0 12 12', `position:absolute;left:${at}px;top:${at}px`, BM.faceParts(G)));
      else face.appendChild(BM.svg(m, m, G.vb, `position:absolute;left:${at}px;top:${at}px`, [{ d: G.d, fill: G.fill ? mark : 'none', stroke: G.fill ? 'none' : mark, 'stroke-width': G.fill ? 0 : G.width || 1.35, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]));
      box.appendChild(face);
      if (role) box.appendChild(h('span', `position:absolute;left:${S - C.LIST_DOT}px;top:0;width:${C.LIST_DOT}px;height:${C.LIST_DOT}px;border-radius:50%;background:${role}`));
      return box;
    }

    // ── the pictures ──
    // Each pane of a cell in the viewport is drawn at the size it has in the window and scaled to fill its place
    // in the tile, the left edge and the bottom kept (bt_gpu::tile_crop); the pane's header is the card's, not the
    // picture's. A cell out of the viewport lets go of its pictures.
    fillPics() {
      if (!this.lay) return;
      const vis = new Set(this.lay.visible(this.scroll, this.viewport()));
      for (const cell of this.cells.values()) {
        if (vis.has(cell.i)) this.shoot(cell);
        else if (cell.filled) { for (const s of cell.slots) for (const x of Array.from(s.slot.querySelectorAll('.px'))) x.remove(); cell.filled = false; }
      }
    }
    shoot(cell) {
      const w = this.win, o = w.o, sizes = this.paneSizes(cell.tab);
      for (const s of cell.slots) {
        const real = sizes.get(s.pane.id);
        if (!real) continue;
        const pw = real.w, ph = Math.max(1, real.h - K.HEAD); // card::HEAD_PT
        const scale = Math.max(s.r.w / pw, s.r.h / ph);
        const px = h('div', `position:absolute;left:0;bottom:0;width:${pw}px;height:${ph}px;transform-origin:0 100%;transform:scale(${scale})`, { class: 'px' });
        px.appendChild(BM.Pane.render(s.pane.p, { w: pw, h: ph, top: 0, tab: cell.tab.t, now: Date.now(), settings: o.settings || {}, focused: false, dim: false }));
        for (const old of Array.from(s.slot.querySelectorAll('.px'))) old.remove();
        s.slot.insertBefore(px, s.slot.firstChild);
      }
      cell.filled = true;
    }
    // The wake: the tabs and what they report are read again and the pictures taken afresh (tabs::MAP_REFRESH);
    // a window that changed shape, a tab that came or went, a new name moves the grid.
    wake() {
      if (!this.isOpen || !this.win.root.isConnected) return;
      const sig = this.signature();
      if (sig !== this.sig) { this.sig = sig; this.reload(); }
      else this.fillPics();
      this.sampleLoad();
    }
    // reload: the tabs read afresh; the selection stays on its tab, the machine unless it has no tab left
    reload() {
      const m = this.m, at = Math.max(0, this.selIndex()), before = m.selected;
      m.all = this.facts();
      if (!this.machines().some(r => same(r.machine, m.machine))) m.machine = ALL;
      if (m.glance && !this.machines().some(r => same(r.machine, m.glance))) m.glance = null;
      this.reshow();
      if (before != null && m.selected !== before) m.selected = m.shown.length ? m.shown[Math.min(at, m.shown.length - 1)].id : null;
      this.relayout(false);
      this.setScroll(this.scroll, false);
      this.paintSel(false);
    }
    // The window changed size or shape: the view takes the window's, and the selected cell stays in sight.
    refit() {
      if (!this.isOpen) return;
      const o = this.win.o, W = o.w, H = o.h, keys = this.keysRoom();
      this.sig = this.signature();
      Object.assign(this.clip.style, { width: W + 'px', height: H - K.TR - C.PLATE_AREA + 'px' });
      this.scrollEl.style.width = W + 'px';
      Object.assign(this.col.style, { height: H + 'px' });
      this.col.lastChild.style.top = H - C.PLATE_GAP - C.PLATE_HEIGHT + 'px';
      Object.assign(this.plate.style, { top: H - C.PLATE_GAP - C.PLATE_HEIGHT + 'px', width: W - C.SIDE - 2 * C.PLATE_SIDE + 'px' });
      this.field.style.width = Math.max(40, W - C.SIDE - 2 * C.PLATE_SIDE - 2 * C.PLATE_PAD - keys) + 'px';
      this.m.all = this.facts();
      this.reshow();
      this.relayout(false);
      this.setScroll(this.lay.reveal(this.selIndex(), this.scroll, this.viewport(), C.REVEAL_AIR), false);
      this.paintSel(false);
    }

    // ── painting the selection ──
    paintSel(animate) {
      const m = this.m, lay = this.lay, sel = this.selIndex();
      const rg = this.ring;
      if (sel < 0) rg.style.opacity = 0;
      else {
        // paint_ring: the ring is stroked round the picture RING_AIR out, on the picture's corner plus RING_AIR; the stroke is centred on that line
        const p = lay.picture(sel), out = C.RING_AIR + C.RING / 2;
        if (!animate || this.still || rg.style.opacity === '0') { rg.style.transition = 'none'; }
        Object.assign(rg.style, { left: p.x + C.SIDE - out + 'px', top: p.y - out + 'px', width: p.w + 2 * out + 'px', height: p.h + 2 * out + 'px', border: `${C.RING}px solid ${T.accent}`, borderRadius: C.RADIUS + C.RING_AIR + C.RING / 2 + 'px', opacity: 1 });
        if (rg.style.transition === 'none') { void rg.offsetWidth; rg.style.transition = this.ringTransition(); }
      }
      for (const cell of this.cells.values()) {
        const chosen = cell.id === m.selected;
        // the name's ink goes from dim to the text's; the verb comes in and the name gives it room (paint_verb)
        cell.name.style.color = chosen ? T.fg : T.dim;
        cell.name.style.width = (chosen ? cell.geo.on : cell.geo.off) + 'px';
        const room = chosen ? cell.geo.on : cell.geo.off, over = cell.nameW > room && room >= 1;
        cell.name.style.webkitMaskImage = cell.name.style.maskImage = over ? BM.FADE : 'none';
        if (cell.verb) cell.verb.style.opacity = chosen ? 1 : 0;
        if (cell.prog) {
          const end = Math.min(cell.nameW, room), spare = room - end - C.GAP_AFTER_NAME;
          cell.prog.style.display = spare > 24 ? '' : 'none';
          // draw_marked: a text longer than its room fades out at the room's end
          const over = BM.textW(cell.tab.panes.length ? this.m.hits.get(cell.id).program.text : '', 400, C.SMALL_SIZE) > spare;
          cell.prog.style.webkitMaskImage = cell.prog.style.maskImage = over ? BM.FADE : 'none';
          Object.assign(cell.prog.style, { left: cell.geo.left + end + C.GAP_AFTER_NAME + 'px', width: Math.max(0, spare) + 'px' });
        }
        for (const p of cell.tab.panes) cell.covers.get(p.id).style.opacity = this.dim(cell.tab, p) ? 1 : 0;
      }
      this.paintColumn(false);
      this.paintPlate();
    }
    ringTransition() { return `left ${ms(C.SELECT_SECS)}ms ${EASE},top ${ms(C.SELECT_SECS)}ms ${EASE},width ${ms(C.SELECT_SECS)}ms ${EASE},height ${ms(C.SELECT_SECS)}ms ${EASE},opacity ${ms(C.SELECT_SECS)}ms`; }

    // The left column: the machines, the selected one wearing the side column's selected row (its fill glides to it).
    paintColumn(slide) {
      if (this.choosing) return; // a choice paints the column once, after the grid has moved
      const rows = this.machines(), m = this.m;
      const sig = JSON.stringify(rows.map(r => [r.title, r.text]));
      if (this.colSig !== sig) {
        this.colSig = sig;
        this.rowsEl.textContent = '';
        rows.forEach((r, k) => {
          const y = K.TR + C.TOP_AIR + k * (C.MACHINE_ROW + C.MACHINE_GAP);
          const el = h('div', `position:absolute;left:${C.SIDE_INSET}px;top:${y}px;width:${C.SIDE - 2 * C.SIDE_INSET}px;height:${C.MACHINE_ROW}px`, { 'data-row': k });
          el.appendChild(h('div', `position:absolute;left:${C.ROW_TEXT}px;top:6px;height:20px;line-height:20px;font-size:${C.NAME_SIZE}px;font-weight:500;white-space:nowrap;transition:color ${ms(C.FILTER_SECS)}ms ${EASE}`, { class: 'mt' }, [r.title]));
          el.appendChild(h('div', `position:absolute;left:${C.ROW_TEXT}px;top:25px;height:16px;line-height:16px;font-size:${C.SMALL_SIZE}px;color:${T.dim};white-space:nowrap`, null, [r.text]));
          this.rowsEl.appendChild(el);
        });
      }
      const at = rows.findIndex(r => same(r.machine, m.machine));
      // the selected server's row has its load block under it, which moves the rows below (column)
      const chosen = at >= 0 && rows[at].stats ? loadOf(rows[at].stats) : null;
      const block = chosen ? loadHeight(chosen) : 0;
      const pace = slide && !this.mock.settings['motion.reduce_motion'] ? `top ${ms(C.FILTER_SECS)}ms ${EASE}` : 'none';
      let y = K.TR + C.TOP_AIR;
      Array.from(this.rowsEl.children).forEach((el, k) => {
        el.style.transition = pace;
        el.style.top = y + 'px';
        el.firstChild.style.color = k === at ? T.fg : T.dim;
        if (k === at) {
          this.fill.style.top = y + 'px';
          this.paintLoad(chosen, y + C.MACHINE_ROW + C.LOAD_PAD, slide);
        }
        y += C.MACHINE_ROW + C.MACHINE_GAP + (k === at ? block : 0);
      });
      this.fill.style.opacity = at < 0 ? 0 : 1;
      if (!chosen) this.paintLoad(null);
    }

    // A server's load under its row: the CPU's last levels as bars, then label and value for the CPU, memory,
    // disk and uptime, and the operating system last (paint_load). It fades in under a newly selected server.
    paintLoad(load, top, arriving) {
      if (!this.loadEl) { this.loadEl = h('div', `position:absolute;left:0;top:0;width:${C.SIDE}px;pointer-events:none`); this.col.appendChild(this.loadEl); }
      const el = this.loadEl;
      el.textContent = '';
      el.style.display = load ? '' : 'none';
      if (!load) return;
      el.style.top = top + 'px';
      const left = C.SIDE_INSET + C.ROW_TEXT, right = C.SIDE_INSET + C.ROW_TEXT;
      let y = 0;
      if (load.levels.length) {
        load.levels.forEach((level, k) => {
          const hgt = (level + 1) / 8 * C.SPARK_HEIGHT;
          el.appendChild(h('span', `position:absolute;left:${left + k * (C.SPARK_BAR + C.SPARK_GAP)}px;top:${C.SPARK_HEIGHT - hgt}px;width:${C.SPARK_BAR}px;height:${hgt}px;background:${T.accent}`));
        });
        y += C.SPARK_HEIGHT + 4;
      }
      const line = (css, text) => el.appendChild(h('div', `position:absolute;top:${y}px;height:${C.LOAD_LINE}px;line-height:${C.LOAD_LINE}px;font-size:${C.SMALL_SIZE}px;white-space:nowrap;${css}`, null, [text]));
      for (const [label, value] of load.rows) {
        line(`left:${left}px;color:${T.dim}`, label);
        line(`right:${right}px;color:${T.fg}`, value);
        y += C.LOAD_LINE;
      }
      if (load.os) line(`left:${left}px;right:${right}px;color:${T.dim};overflow:hidden;text-overflow:ellipsis`, load.os);
      if (arriving && !this.mock.settings['motion.reduce_motion']) el.animate([{ opacity: 0, offset: 0 }, { opacity: 0, offset: C.ARRIVE_DELAY }, { opacity: 1, offset: 1 }], { duration: ms(C.FILTER_SECS), easing: EASE });
    }
    // While the view shows a server its load is asked for: a new sample every `stats_interval`.
    sampleLoad() {
      const r = this.machines().find(x => same(x.machine, this.m.machine));
      if (!r || !r.stats) return;
      const now = Date.now();
      if (now - (r.stats.sampled || 0) < C.STATS_MS) return;
      const st = r.stats, was = st.sampled;
      st.sampled = now;
      if (!was) return;
      st.cpu = Math.max(0, Math.min(100, st.cpu + Math.round((Math.random() - 0.5) * 6)));
      st.levels = (st.levels || []).concat([Math.min(7, Math.floor(st.cpu * 8 / 100))]).slice(-8);
      this.paintColumn(false);
    }

    // The search plate's words: what the row finds while nothing is typed, the count and the keys at its right.
    paintPlate() {
      const m = this.m, small = C.SMALL_SIZE;
      this.field.placeholder = m.machine.k === 'all' ? 'Find a tab by name, program or folder' : 'Find on ' + title(m.machine); // FIND, Overview::placeholder
      const el = this.hintsEl;
      el.textContent = '';
      const hints = [];
      if (m.selected != null) hints.push(['↵', 'Go to Tab']); // Overview::hints
      if (this.machines().length > 1) hints.push(['⇥', 'Next machine']);
      hints.push(['esc', m.query ? 'Clear' : 'Close']);
      const W = parseFloat(this.plate.style.width);
      let right = W - C.PLATE_PAD;
      const least = W - this.keysRoom();
      const put = (text, x, weight, color) => { el.appendChild(h('div', `position:absolute;left:${x}px;top:0;height:${C.PLATE_HEIGHT}px;line-height:${C.PLATE_HEIGHT}px;font-size:${small}px;font-weight:${weight};color:${color};white-space:pre`, null, [text])); };
      for (const [glyph, verb] of hints.slice().reverse()) {
        // Esc says Close or Clear as the search empties and fills: it keeps the wider word's room, so the keys left of it stay where they are
        const room = glyph === 'esc' ? Math.max(BM.textW(' Close', 400, small), BM.textW(' Clear', 400, small)) : BM.textW(' ' + verb, 400, small);
        const left = right - room - BM.textW(glyph, 600, small);
        if (left < least) break;
        put(glyph, left, 600, T.fg);
        put(' ' + verb, left + BM.textW(glyph, 600, small), 400, T.dim);
        right = left - 14;
      }
      if (m.query.trim()) { const f = `${m.shown.length} found`; put(f, right - BM.textW(f, 400, small), 400, T.dim); }
    }

    // ── doing things ──
    // ↵ (or a press) on a tab: it is shown with the pane the pointer is over focused, and the view is gone.
    goTab(id, pane) {
      const t = this.win.tabs.find(x => x.id === id);
      if (!t) return;
      this.hide();
      if (pane != null) { const k = this.win.panesList(t).findIndex(p => p.id === pane); if (k >= 0) t.focus = k; }
      this.mock.emit({ type: 'select', tab: id });
    }
    activate() { const m = this.m; if (m.selected != null) this.goTab(m.selected, m.pointed); }

    // Overview::step: the selection one cell along an arrow, along a row without wrapping at its ends, up and down to
    // the nearest column of the next row of tabs; the ring glides, and the grid with it when that one was out of sight.
    step(dir) {
      const lay = this.lay, m = this.m;
      const at = this.selIndex();
      if (at < 0) return;
      const [row, col] = lay.cells[at];
      const len = r => (lay.rows[r].kind === 'tiles' ? lay.rows[r].cells.length : 0);
      let to = null;
      if (dir === 'ArrowLeft') to = col > 0 ? [row, col - 1] : null;
      else if (dir === 'ArrowRight') to = col + 1 < len(row) ? [row, col + 1] : null;
      else if (dir === 'ArrowUp') { for (let r = row - 1; r >= 0; r--) if (len(r)) { to = [r, Math.min(col, len(r) - 1)]; break; } }
      else { for (let r = row + 1; r < lay.rows.length; r++) if (len(r)) { to = [r, Math.min(col, len(r) - 1)]; break; } }
      if (!to) return;
      m.selected = m.shown[lay.rows[to[0]].cells[to[1]]].id;
      m.pointed = null;
      this.setScroll(lay.reveal(this.selIndex(), this.scroll, this.viewport(), C.REVEAL_AIR), true);
      this.paintSel(true);
    }
    // ⇥ / ⇧⇥ (cycle) and a press on a machine's row (choose): the grid is of another machine, from the top
    cycle(forward) {
      const rows = this.machines(), at = Math.max(0, rows.findIndex(r => same(r.machine, this.m.machine)));
      this.choose(rows[(at + (forward ? 1 : rows.length - 1)) % rows.length].machine);
    }
    choose(machine) {
      const m = this.m;
      if (!this.machines().some(r => same(r.machine, machine))) return;
      m.machine = machine;
      m.glance = null;
      this.reshow();
      this.scroll = 0;
      this.choosing = true;
      this.relayout(true);
      this.choosing = false;
      this.setScroll(this.lay.reveal(this.selIndex(), 0, this.viewport(), C.REVEAL_AIR), false);
      this.paintSel(true);
      this.paintColumn(true);
    }
    // The letters changed: the grid keeps the tabs the search finds, the first of them selected, from the top.
    queried() {
      const m = this.m, text = this.field.value;
      if (m.query === text) return;
      m.query = text;
      this.reshow();
      if (text.trim()) { m.selected = m.shown.length ? m.shown[0].id : null; m.pointed = null; }
      this.scroll = 0;
      this.relayout(true);
      this.paintSel(true);
    }
    // Esc: the search first (the machine stays), then the view.
    escape() {
      if (!this.m.query) { this.hide(); return; }
      this.field.value = '';
      this.queried();
    }

    // ── the keyboard and the pointer ──
    key(e) {
      const k = e.key;
      let done = true;
      if (e.metaKey && !e.shiftKey && /^[1-9]$/.test(k)) { const t = this.win.tabs[+k - 1]; if (t) this.goTab(t.id); } // ⌘1…⌘9: the tab the strip's digit reaches
      else if (e.metaKey || e.ctrlKey || e.altKey) done = false;
      else if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') this.step(k);
      else if (k === 'Enter') this.activate();
      else if (k === 'Escape') this.escape();
      else if (k === 'Tab') this.cycle(!e.shiftKey);
      else done = false;
      if (done) { e.preventDefault(); e.stopPropagation(); }
    }
    // The pointer moved: the cell under it is selected, and a split tab's pane under it lit; over a machine's row that
    // machine's panes light without selecting it. Only a move does it, never a scroll that slid a cell under a still pointer.
    moved(e) {
      if (!e.movementX && !e.movementY) return;
      const m = this.m, cellEl = e.target.closest && e.target.closest('[data-i]'), rowEl = e.target.closest && e.target.closest('[data-row]');
      let glance = null;
      if (rowEl) { const r = this.machines()[+rowEl.dataset.row]; if (r && !same(r.machine, m.machine)) glance = r.machine; }
      const glanced = (m.glance ? 1 : 0) !== (glance ? 1 : 0) || (glance && m.glance && !same(glance, m.glance));
      m.glance = glance;
      let changed = glanced;
      if (cellEl) {
        const cell = Array.from(this.cells.values()).find(c => c.el === cellEl);
        if (cell) {
          const r = cell.pic.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
          const pane = fx >= 0 && fx < 1 && fy >= 0 && fy < 1 && cell.tab.panes.length > 1 ? cell.tab.panes.find(p => fx >= p.place.x && fx < p.place.x + p.place.w && fy >= p.place.y && fy < p.place.y + p.place.h) : null;
          const before = [m.selected, m.pointed];
          m.selected = cell.id;
          m.pointed = pane ? pane.id : null;
          changed = changed || before[0] !== m.selected || before[1] !== m.pointed;
        }
      }
      if (changed) this.paintSel(true);
    }
    // mouseExited: the pointer is the window's again; nothing is pointed at nor glanced at
    left() {
      const m = this.m;
      if (!m.glance && m.pointed == null) return;
      m.glance = null;
      m.pointed = null;
      this.paintSel(true);
    }
    // A press on a tab is ↵ on it; on a machine's row it selects the machine.
    press(e) {
      const rowEl = e.target.closest && e.target.closest('[data-row]');
      if (rowEl) { const r = this.machines()[+rowEl.dataset.row]; if (r) this.choose(r.machine); return; }
      const cellEl = e.target.closest && e.target.closest('[data-i]');
      if (!cellEl) return;
      const cell = Array.from(this.cells.values()).find(c => c.el === cellEl);
      if (!cell) return;
      this.moved({ target: cellEl, clientX: e.clientX, clientY: e.clientY, movementX: 1, movementY: 0 });
      this.activate();
    }
  }

  BM.Overview = Overview;
})();
