// The tab summary card: what bateri opens when the pointer rests on a tab's row (side column) or
// chip (title row). Its lines (title, place, host kind, who opened it) and, under them, the map of
// the tab's panes: one tile per pane, each with the pane's live picture, its program's mark, its
// name and what it is doing.
//
// Ported from tab_bar.rs (SummaryCard, MapTile, TabBar::hover_card / place_card / card_arrives /
// close_card, paint_tile, card_beside, card_x, card_arrival) and tabs.rs (Card, CardPane::state,
// card_lines, card_width, card_height, map_top, map_height, map_tile, inset_tile). The comments
// name the Rust constant a number comes from. Colours are the theme's variables (BM.T, BM.P).
//
//   const card = BM.TabCard.attach(win);     // hover on rows and chips, by delegation on win.root
//   card.showFor(tab, anchorEl);             // or open one by hand (no delay)
//   card.hide(); card.open;
//
// Only what the code does is drawn. The server's own card (server_card.rs: load bars, the list of
// terminals the server keeps) is a different surface, a popover that a *click* on the host's name in
// the dock opens; a tab on a server adds only its `host:path` line, the host's kind line and its
// pane's tile here, and that is all this file draws.
(function () {
  const BM = (globalThis.BM = globalThis.BM || {});
  const { h, svg, ink, mix, T, P, K } = BM;

  // ── measures (tabs.rs and tab_bar.rs) ──
  const CARD_WIDTH = 272;        // tabs::CARD_WIDTH (not used: every tab has a map, see CARD_MAP_WIDTH)
  const CARD_PAD_X = 12;         // tabs::CARD_PAD_X
  const CARD_PAD_Y = 10;         // tabs::CARD_PAD_Y
  const CARD_LINE_GAP = 3;       // tabs::CARD_LINE_GAP
  const MAP_LEAD = 7;            // tabs::MAP_LEAD
  const MAP_WIDTH = 276;         // tabs::MAP_WIDTH
  const MAP_MIN_HEIGHT = 120;    // tabs::MAP_MIN_HEIGHT
  const MAP_MAX_HEIGHT = 180;    // tabs::MAP_MAX_HEIGHT
  const MAP_GAP = 3;             // tabs::MAP_GAP
  const MAP_RADIUS = 6;          // tabs::MAP_RADIUS
  const MAP_REFRESH = 500;       // tabs::MAP_REFRESH: the pictures are taken afresh this often
  const CARD_MAP_WIDTH = MAP_WIDTH + 2 * CARD_PAD_X; // tabs::CARD_MAP_WIDTH
  const CHIP_TEXT = 12.5;        // tab_bar CHIP_TEXT: the card's title line
  const CARD_TEXT = 11.5;        // tab_bar CARD_TEXT: the lines below it
  const CARD_RADIUS = 10;        // tab_bar CARD_RADIUS
  const CARD_DROP = 8;           // tab_bar CARD_DROP: under a chip
  const CARD_BESIDE = 8;         // tab_bar CARD_BESIDE: right of the column
  const CARD_RISE = 4;           // tab_bar CARD_RISE: above the row's top
  const CARD_EDGE = 8;           // tab_bar CARD_EDGE: off the window's top and bottom
  // the pointer's rests and the card's motion (tab_bar)
  const CARD_DELAY = 450;        // CARD_DELAY
  const CARD_WARM = 300;         // CARD_WARM
  const CARD_BRIDGE = 180;       // CARD_BRIDGE
  const CARD_IN = 200;           // CARD_IN (0.2 s)
  const CARD_OUT = 120;          // CARD_OUT (0.12 s)
  const CARD_MOVE = 150;         // CARD_MOVE (0.15 s)
  const CARD_SCALE = 0.96;       // CARD_SCALE
  const CARD_SLIDE = 4;          // CARD_SLIDE
  const REDUCED_FADE = 150;      // tabs::REDUCED_FADE (0.15 s)
  const EASE_OUT = 'cubic-bezier(0,0,.58,1)';    // Ease::Out
  const EASE_IN = 'cubic-bezier(.42,0,1,1)';     // Ease::In
  // a pane's tile on the map
  const MAP_TILE_AT = 7;         // MAP_TILE_AT: the mark's left and top
  const MAP_TEXT_AT = 29;        // MAP_TEXT_AT
  const MAP_TEXT_RIGHT = 7;      // MAP_TEXT_RIGHT
  const MAP_NAME_HEIGHT = 16;    // MAP_NAME_HEIGHT
  const MAP_STATE_AT = 23;       // MAP_STATE_AT
  const MAP_STATE_HEIGHT = 14;   // MAP_STATE_HEIGHT
  const MAP_STATE_TEXT = 11;     // MAP_STATE_TEXT
  const LIST_SIDE = 16;          // LIST_SIDE: the mark's tile
  const LIST_DOT = 5;            // LIST_DOT: the dot on its corner
  const TILE_RADIUS = 4.8;       // TILE_RADIUS
  const TILE_LINE = 0.75;        // TILE_LINE
  const MARK_LISTED = 11;        // MARK_LISTED
  // face / hot face / ring strengths of the ink: [dark, light]
  const MAP_FACE = [0.08, 0.035];     // MAP_FACE
  const MAP_FACE_HOT = [0.14, 0.08];  // MAP_FACE_HOT
  const MAP_RING = [0.32, 0.28];      // MAP_RING
  const MAP_SHOT_DIM = 0.86;          // MAP_SHOT_DIM: the picture's strength until the pointer is on the tile
  const MAP_SCRIM_HOLD = 0.55;        // MAP_SCRIM_HOLD
  const MAP_SCRIM_STRENGTH = 0.94;    // MAP_SCRIM_STRENGTH
  const MAP_SCRIM_WITH_STATE = 44;    // MAP_SCRIM_WITH_STATE
  const MAP_SCRIM_NAME_ONLY = 30;     // MAP_SCRIM_NAME_ONLY

  // tabs::map_height: the tab area's shape, kept between the two bounds, whole points
  function mapHeight(aspect) {
    if (!isFinite(aspect)) return MAP_MIN_HEIGHT;
    return Math.round(Math.min(MAP_MAX_HEIGHT, Math.max(MAP_MIN_HEIGHT, MAP_WIDTH * aspect)));
  }
  // tabs::inset_tile (card map: MAP_WIDTH × height, MAP_GAP): a pane's share less half the gap at an
  // inner edge
  function mapTile(pl, height) {
    const EDGE = 0.001, half = MAP_GAP / 2;
    const left = pl.x > EDGE ? half : 0, top = pl.y > EDGE ? half : 0;
    const right = pl.x + pl.w < 1 - EDGE ? half : 0, bottom = pl.y + pl.h < 1 - EDGE ? half : 0;
    return { x: pl.x * MAP_WIDTH + left, y: pl.y * height + top, w: pl.w * MAP_WIDTH - left - right, h: pl.h * height - top - bottom };
  }
  // split::Tree::fractions: each pane's place as fractions of the area, the tree's own proportions
  function fractions(n, box, out) {
    box = box || { x: 0, y: 0, w: 1, h: 1 }; out = out || [];
    if (n.p) { out.push({ p: n.p, x: box.x, y: box.y, w: box.w, h: box.h }); return out; }
    if (n.d === 'h') {
      fractions(n.a, { x: box.x, y: box.y, w: box.w * n.r, h: box.h }, out);
      fractions(n.b, { x: box.x + box.w * n.r, y: box.y, w: box.w * (1 - n.r), h: box.h }, out);
    } else {
      fractions(n.a, { x: box.x, y: box.y, w: box.w, h: box.h * n.r }, out);
      fractions(n.b, { x: box.x, y: box.y + box.h * n.r, w: box.w, h: box.h * (1 - n.r) }, out);
    }
    return out;
  }
  // renderer::shrink::plan: the picture fills the tile, scaled until it covers it both ways; what
  // spills over is cropped, the left edge and the bottom are kept
  const fillOf = (sw, sh, tw, th) => Math.max(tw / sw, th / sh);
  // A label's frame height (NSTextField intrinsicContentSize): AppKit's line height of the system
  // font, rounded up. Not a constant in the code; 15 for 12.5 pt and 14 for 11.5 pt.
  const lineH = size => Math.ceil(size * 1.19);

  // the word under a pane's name and its colour role (CardPane::state, tabs::list_dot)
  function stateOf(ind, exit) {
    if (ind === 'ring') return { text: 'Running', color: T.accent };
    if (ind === 'q') return { text: 'Asking', color: T.warning };
    if (ind === 'tick') return { text: 'Finished', color: T.success };
    if (ind === 'dot') return { text: exit != null ? 'Exit ' + exit : 'Failed', color: T.error };
    return null;
  }
  const dotColor = ind => ({ ring: T.accent, q: T.warning, tick: T.success, dot: T.error })[ind];
  // host_name / the host line's role (Tone::Mark = Theme::mark_rgb: production error, staging
  // warning, development success)
  const HOSTS = { production: ['Production', () => T.error], staging: ['Staging', () => T.warning], development: ['Development', () => T.success] };

  let styled = false;
  function style() {
    if (styled) return;
    styled = true;
    // the face of a tile is the ink at MAP_FACE (MAP_FACE_HOT under the pointer), the picture lies
    // over it at MAP_SHOT_DIM until the pointer is on the tile, the scrim is the face as it looks
    // over the card (paint_tile), the focused pane wears the ring
    const rule = (s, face, hot, ring) =>
      `${s}{--face:${face * 100}%;--hot:${hot * 100}%;--ring:${ring * 100}%}`;
    document.head.appendChild(h('style', null, null, [
      rule('.btc[data-d="1"]', MAP_FACE[0], MAP_FACE_HOT[0], MAP_RING[0]) +
      rule('.btc[data-d="0"]', MAP_FACE[1], MAP_FACE_HOT[1], MAP_RING[1]) +
      `.btc{position:absolute;z-index:30;box-sizing:border-box;cursor:default;border-radius:${CARD_RADIUS}px;` +
        `background:${P.card};box-shadow:inset 0 0 0 1px ${P.cardLine},0 3px 12px ${P.cardShadow}}` +
      `.btc .ln{position:absolute;left:${CARD_PAD_X}px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}` +
      `.btc .tile{--face-now:var(--face);position:absolute;overflow:hidden;border-radius:${MAP_RADIUS}px;cursor:pointer;` +
        `background:color-mix(in srgb,${T.fg} var(--face-now),transparent)}` +
      `.btc .tile:hover{--face-now:var(--hot)}` +
      `.btc .tile .pic{position:absolute;inset:0;opacity:${MAP_SHOT_DIM}}` +
      `.btc .tile:hover .pic{opacity:1}` +
      `.btc .tile .scrim{position:absolute;left:0;right:0;top:0;` +
        `--s:color-mix(in srgb,${T.fg} var(--face-now),${T.bg});` +
        `--on:color-mix(in srgb,var(--s) ${MAP_SCRIM_STRENGTH * 100}%,transparent);` +
        `--off:color-mix(in srgb,var(--s) 0%,transparent);` +
        `background:linear-gradient(to bottom,var(--on) 0,var(--on) ${MAP_SCRIM_HOLD * 100}%,var(--off) 100%)}` +
      `.btc .tile.foc::after{content:'';position:absolute;inset:0;border-radius:${MAP_RADIUS}px;pointer-events:none;` +
        `box-shadow:inset 0 0 0 1px color-mix(in srgb,${T.fg} var(--ring),transparent)}` +
      `.btc .tile .tx{position:absolute;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:2}`
    ]));
  }

  class TabCard {
    constructor(win) {
      this.win = win;
      style();
      this.el = null;          // the card's view, on win.root while it is up
      this.cur = null;         // { tab }: the open card's tab (OpenCard); null once closing
      this.anchor = null;      // the row or chip it opened under
      this.mode = null;        // 'row' | 'chip'
      this.leaving = false;    // fading away (SummaryCard::leaving)
      this.tiles = new Map();  // pane id → tile element
      this.hovered = null;     // TabBar hovered
      this.wait = 0;           // TabBar card_wait: a generation, a pending job is stale when it moved
      this.quiet = null;       // TabBar card_quiet: pressed, stays away until the pointer leaves
      this.inside = false;     // TabBar card_inside: the pointer is on the card
      this.closedAt = null;    // TabBar card_closed: the warm window starts here
      this.out = 0;            // TabBar card_out: a generation for the fade
      this.at = null;          // TabBar card_at: where it stands
      this.clock = null;
    }

    get open() { return !!this.cur; }
    get reduce() { return !!(this.win.o.settings && this.win.o.settings.reduceMotion); }

    // ── the pointer (TabBar::hover, hover_card, pressed, card_entered, card_left) ──
    // The pointer's row or chip changed (`id` null: it left them): the card opens after CARD_DELAY,
    // at once while a card is open or one closed within CARD_WARM, and closes when the pointer
    // leaves; a card is where the pointer is heading and gets CARD_BRIDGE to be reached.
    hover(id, anchor) {
      if (anchor) this.anchorNow = anchor;
      if (this.hovered === id) return;
      this.hovered = id;
      const gen = ++this.wait;
      if (this.quiet !== id) this.quiet = null;
      if (id == null) {
        if (this.open && this.inside) return;
        if (this.open) {
          setTimeout(() => { if (this.wait === gen && !this.inside) this._close(); }, CARD_BRIDGE);
          return;
        }
        this._close();
        return;
      }
      if (this.quiet === id) return;
      const warm = this.open || (this.closedAt != null && performance.now() - this.closedAt < CARD_WARM);
      const go = () => { if (!this.win.carried) this.showFor(id, this.anchorNow); };
      if (warm) { go(); return; }
      setTimeout(() => { if (this.wait === gen && this.hovered === id) go(); }, CARD_DELAY);
    }
    // A press on the row or chip: its card goes and stays away until the pointer leaves it.
    pressed(id) {
      this.wait++;
      this.quiet = id;
      this._close();
    }
    _cardEntered() { this.inside = true; this.wait++; }
    _cardLeft() {
      this.inside = false;
      if (this.cur && this.hovered === this.cur.tab.id) return;
      this.wait++;
      this._close();
    }

    // ── opening (TabBar::open_card) ──
    // Opens (or turns) the card to `tab` (a tab or its id), under the chip or beside the row
    // `anchorEl`, at once.
    showFor(tab, anchorEl) {
      const win = this.win;
      const t = typeof tab === 'string' ? win.tabs.find(x => x.id === tab) : tab;
      if (!t || win.carried) { this._close(); return; }
      this.anchor = anchorEl || this.anchor || null;
      this.mode = this.anchor && this.anchor.classList.contains('tchip') ? 'chip' : 'row';
      this.cur = { tab: t };
      this._build();
      this._place();
      this._arm();
    }
    // Takes the card away; the warm window starts (TabBar::close_card). It fades out over CARD_OUT.
    hide() { this._close(); }

    _arm() {
      if (this.clock) return;
      // the pictures are taken afresh twice a second while the card is open (Clock::map)
      this.clock = setInterval(() => this._tick(), MAP_REFRESH);
    }
    _tick() {
      if (!this.cur) { clearInterval(this.clock); this.clock = null; return; }
      const win = this.win, t = this.cur.tab;
      if (win.carried || !win.tabs.includes(t)) { this._close(); return; }
      // the row or chip may have been drawn again, or moved (a scroll, a closed tab above)
      const found = this._find(t.id);
      if (found) this.anchor = found; else if (!this.anchor || !this.anchor.isConnected) { this._close(); return; }
      this._build();
      this._place();
    }
    _find(id) {
      const win = this.win, q = CSS.escape(id);
      return this.mode === 'chip' ? win.root.querySelector(`.tchip[data-id="${q}"]`) : win.list.querySelector(`[data-id="${q}"]`);
    }

    // ── what the card tells (TerminalTab::card, tabs::card_lines) ──
    _model(t) {
      const win = this.win, o = win.o;
      const ps = win.panesList(t), n = ps.length, focus = win.paneFocusOf(t);
      const fp = ps[focus];
      const termOf = p => BM.term.of(p, t);
      // tabs::place: `host:path` in a remote session, else the directory with the home as `~`
      const tilde = path => (path && path.startsWith(BM.term.HOME) ? '~' + path.slice(BM.term.HOME.length) : path);
      const placeOf = p => {
        if (p.a) return p.a.dir ? tilde(BM.term.abs(p.a.dir)) : null;
        const term = termOf(p);
        if (term.kind === 'shell' && term.remote) return term.remote.host + ':' + (term.remote.path || '/home/' + (term.remote.user || BM.term.identity().user));
        return tilde(term.path || BM.term.abs(p.dir));
      };
      const fterm = fp.a ? null : termOf(fp);
      const remote = fterm && fterm.kind === 'shell' && fterm.remote ? fterm.remote : null;
      // card_lines keeps the title, the directory, the host's kind and who opened it: what each
      // pane is doing is on the map
      const lines = [{ text: fp.title, color: T.fg, size: CHIP_TEXT, weight: 600 }];
      const place = placeOf(fp);
      if (place) lines.push({ text: place, color: T.dim, size: CARD_TEXT, weight: 400 });
      const kind = remote && HOSTS[remote.mark];
      if (kind) lines.push({ text: kind[0] + ' host', color: kind[1](), size: CARD_TEXT, weight: 400 });
      const by = fp.openedBy || t.openedBy;
      if (by) lines.push({ text: 'Opened by ' + by, color: T.dim, size: CARD_TEXT, weight: 400 });
      lines.forEach(l => { l.h = lineH(l.size); });
      // the tab area's shape (Card::aspect): the container the window gives a tab
      const side = !o.top && o.side;
      const aw = o.w - (side ? o.sideW : 0), ah = o.h - (side ? 0 : K.TR);
      const panes = fractions(win.treeOf(t)).map(f => {
        const p = f.p, i = ps.indexOf(p);
        const pi = win.paneOf(t, i);
        // what it reports; a shell's unseen end is the tab's, kept on the pane with the keyboard
        let ind = pi.ind;
        if (!ind && i === focus && !p.a && (t.ind === 'tick' || t.ind === 'dot')) ind = t.ind;
        let exit = null;
        if (ind === 'dot' && !p.a) { const b = (p.term && p.term.blocks || []).filter(x => x.state === 'error').pop(); if (b && b.exit) exit = b.exit; }
        return { p, i, place: { x: f.x, y: f.y, w: f.w, h: f.h }, ic: p.ic, name: p.title, ind, state: stateOf(ind, exit), focused: i === focus };
      });
      return { lines, panes, aspect: ah / aw, n, focus };
    }

    // Where each pane stands in the window now (renderPane): the picture is the pane's own size.
    _laid(t) {
      const win = this.win, o = win.o, side = !o.top && o.side, carded = o.panes !== 'lines';
      const padT = carded && side ? 8 : 0, padL = carded && !side ? 8 : 0, padR = carded ? 8 : 0, padB = carded ? 8 : 0;
      const area = { x: padL, y: padT, w: o.w - (side ? o.sideW : 0) - padL - padR, h: o.h - (side ? 0 : K.TR) - padT - padB };
      return BM.Win.layoutTree(win.treeOf(t), area, carded ? 8 : 1);
    }

    // ── drawing (SummaryCard::write, set_tiles, MapTile::set) ──
    _build() {
      const win = this.win, o = win.o, t = this.cur.tab;
      const m = this._model(t);
      if (!this.el) {
        this.el = h('div', null, { class: 'btc' });
        this.el.addEventListener('mouseenter', () => { if (!this.leaving) this._cardEntered(); });
        this.el.addEventListener('mouseleave', () => { if (!this.leaving) this._cardLeft(); });
        this.el.addEventListener('mousedown', ev => ev.stopPropagation());
      }
      const el = this.el;
      const dark = (win.root.closest('[data-bt-dark]') || { dataset: {} }).dataset.btDark;
      el.dataset.d = dark === '0' ? '0' : '1';
      // the lines, top to bottom
      el.querySelectorAll('.ln').forEach(x => x.remove());
      let y = CARD_PAD_Y;
      for (const l of m.lines) {
        el.appendChild(h('div', `top:${y}px;width:${CARD_MAP_WIDTH - 2 * CARD_PAD_X}px;height:${l.h}px;line-height:${l.h}px;font-size:${l.size}px;font-weight:${l.weight};color:${l.color}`, { class: 'ln' }, [l.text]));
        y += l.h + CARD_LINE_GAP;
      }
      const bottom = y - CARD_LINE_GAP;
      const top = bottom + CARD_LINE_GAP + MAP_LEAD;         // tabs::map_top
      const mh = mapHeight(m.aspect);
      this.size = { w: CARD_MAP_WIDTH, h: top + mh + CARD_PAD_Y }; // tabs::card_height
      el.style.width = this.size.w + 'px';
      el.style.height = this.size.h + 'px';
      // the map: the same tiles stay while the panes are the same (the pointer may be on one)
      const same = this.tiles.size === m.panes.length && m.panes.every(q => this.tiles.has(q.p.id));
      if (!same) { for (const x of this.tiles.values()) x.remove(); this.tiles.clear(); }
      const laid = this._laid(t);
      for (const q of m.panes) {
        const r = mapTile(q.place, mh);
        let tile = this.tiles.get(q.p.id);
        if (!tile) {
          tile = h('div', null, { class: 'tile' });
          tile.addEventListener('click', ev => { ev.stopPropagation(); this._pick(this.cur && this.cur.tab, tile.__idx); });
          el.appendChild(tile);
          this.tiles.set(q.p.id, tile);
        }
        tile.__idx = q.i;
        tile.className = q.focused ? 'tile foc' : 'tile';
        Object.assign(tile.style, { left: CARD_PAD_X + r.x + 'px', top: top + r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
        this._fillTile(tile, t, q, r, laid.find(x => x.p === q.p), m);
      }
    }

    // MapTile::set and paint_tile: the picture, the scrim, then the mark, the name and the state.
    _fillTile(tile, t, q, r, rect, m) {
      tile.textContent = '';
      tile.appendChild(this._picture(t, q, r, rect, m));
      tile.appendChild(h('div', `height:${q.state ? MAP_SCRIM_WITH_STATE : MAP_SCRIM_NAME_ONLY}px`, { class: 'scrim' }));
      const room = r.w - MAP_TEXT_AT - MAP_TEXT_RIGHT;
      if (!(r.h < MAP_TILE_AT + LIST_SIDE || r.w < MAP_TILE_AT + LIST_SIDE)) {
        const mk = this._mark(q.ic, q.ind);
        mk.style.left = mk.style.top = MAP_TILE_AT + 'px';
        mk.style.zIndex = 2;
        tile.appendChild(mk);
      }
      if (!(r.h < MAP_TILE_AT + MAP_NAME_HEIGHT || room < 12)) {
        // a focused pane's name is in the title ink, semibold; the others' halfway to dim, medium
        tile.appendChild(h('div', `left:${MAP_TEXT_AT}px;top:${MAP_TILE_AT}px;width:${room}px;height:${MAP_NAME_HEIGHT}px;line-height:${MAP_NAME_HEIGHT}px;font-size:${CARD_TEXT}px;font-weight:${q.focused ? 600 : 500};color:${q.focused ? T.fg : mix(T.fg, T.dim, 0.5)}`, { class: 'tx' }, [q.name]));
      }
      if (q.state && !(r.h < MAP_STATE_AT + MAP_STATE_HEIGHT || room < 12)) {
        tile.appendChild(h('div', `left:${MAP_TEXT_AT}px;top:${MAP_STATE_AT}px;width:${room}px;height:${MAP_STATE_HEIGHT}px;line-height:${MAP_STATE_HEIGHT}px;font-size:${MAP_STATE_TEXT}px;font-weight:400;color:${q.state.color}`, { class: 'tx' }, [q.state.text]));
      }
    }

    // The pane's picture: the pane drawn at its own size and shrunk to fill the tile, anchored at
    // the left and the bottom (renderer::shrink::plan). The pane under its header band (the band
    // belongs to the card), so a picture is the pane's width and the card's height less HEAD_PT.
    _picture(t, q, r, rect, m) {
      const win = this.win, o = win.o, G = K.GUTTER;
      const pic = h('div', null, { class: 'pic' });
      if (!rect) return pic;
      const sw = rect.w, sh = Math.max(1, rect.h - K.HEAD);
      const fill = fillOf(sw, sh, r.w, r.h);
      const s = o.settings || {};
      const view = BM.Pane.render(q.p, {
        w: sw, h: sh, left: G, right: G, top: 0, tab: t, now: o.now, settings: s,
        focused: (m.n < 2 || q.i === m.focus) && o.focused !== false,
        dim: m.n > 1 && q.i !== m.focus && s.dimUnfocused !== false && o.focused !== false
      });
      const inner = h('div', `position:absolute;left:0;bottom:0;width:${sw}px;height:${sh}px;transform-origin:0 100%;transform:scale(${fill});overflow:hidden`, null, [view]);
      pic.appendChild(inner);
      return pic;
    }

    // A program's mark on its tile with what it reports as a dot on the corner, LIST_SIDE across
    // (listed_image / draw_listed): the tile's face, the mark MARK_LISTED, the dot LIST_DOT with the
    // tile cut clear round it.
    _mark(ic, ind) {
      const o = this.win.o;
      const G = BM.ICONS[ic] || BM.ICONS.prompt;
      const brand = !!G.brand && o.iconColors === 'brand';
      const face = brand ? G.brand : P.tile;
      const ink2 = brand ? '#ffffff' : (T[G.tint] || T.fg);
      const dot = ind && ind !== 'none' ? dotColor(ind) : null;
      const cx = LIST_SIDE - LIST_DOT / 2, cy = LIST_DOT / 2, cut = (LIST_DOT + 2) / 2;
      const mask = dot ? `-webkit-mask-image:radial-gradient(circle at ${cx}px ${cy}px,transparent ${cut}px,#000 ${cut + 0.4}px);mask-image:radial-gradient(circle at ${cx}px ${cy}px,transparent ${cut}px,#000 ${cut + 0.4}px);` : '';
      const box = h('span', `position:absolute;width:${LIST_SIDE}px;height:${LIST_SIDE}px`);
      const tile = h('span', `position:absolute;inset:0;border-radius:${TILE_RADIUS}px;background:${face};box-shadow:0 0.75px 1.5px ${P.tileShadow},inset 0 0 0 ${TILE_LINE}px ${P.tileLine};${mask}`);
      const at = (LIST_SIDE - MARK_LISTED) / 2;
      if (BM.faceParts(G)) tile.appendChild(svg(MARK_LISTED, MARK_LISTED, '0 0 12 12', `position:absolute;left:${at}px;top:${at}px`, BM.faceParts(G)));
      else tile.appendChild(svg(MARK_LISTED, MARK_LISTED, G.vb, `position:absolute;left:${at}px;top:${at}px`, [{ d: G.d, fill: G.fill ? ink2 : 'none', stroke: G.fill ? 'none' : ink2, 'stroke-width': G.fill ? 0 : G.width || 1.35, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]));
      box.appendChild(tile);
      if (dot) box.appendChild(h('span', `position:absolute;left:${cx - LIST_DOT / 2}px;top:${cy - LIST_DOT / 2}px;width:${LIST_DOT}px;height:${LIST_DOT}px;border-radius:50%;background:${dot}`));
      return box;
    }

    // A press on a pane of the map: the card goes, the tab is shown with that pane focused
    // (TabBar::pick_pane).
    _pick(t, idx) {
      if (!t || this.win.carried) return;
      this.wait++;
      this._close();
      this.win.select(t.id);
      t.focus = idx;
      this.win.set({});
    }

    // ── placing (TabBar::place_card, card_beside, card_x, card_arrives) ──
    _geom() {
      const root = this.win.root, rr = root.getBoundingClientRect();
      const k = rr.width / root.offsetWidth || 1;
      const a = this.anchor.getBoundingClientRect();
      return { left: (a.left - rr.left) / k, top: (a.top - rr.top) / k, bottom: (a.bottom - rr.top) / k, W: root.offsetWidth, H: root.offsetHeight };
    }
    _place() {
      const win = this.win, o = win.o;
      if (!this.anchor || !this.anchor.isConnected) { this._close(); return; }
      const g = this._geom(), { w, h: hh } = this.size;
      let x, y;
      if (this.mode === 'row') {
        // tab_bar::card_beside: CARD_BESIDE right of the column, CARD_RISE above the row, slid to fit
        // the window with CARD_EDGE to spare (the top wins when the card is taller)
        const colRight = o.sideW;
        x = Math.max(Math.min(colRight + CARD_BESIDE, g.W - w - CARD_BESIDE), colRight);
        y = Math.max(Math.min(g.top - CARD_RISE, g.H - hh - CARD_EDGE), CARD_EDGE);
      } else {
        // tab_bar::card_x: under the chip's left edge, kept CARD_PAD_X inside both window edges;
        // CARD_DROP under the chip
        x = Math.max(Math.min(g.left, g.W - w - CARD_PAD_X), CARD_PAD_X);
        y = g.bottom + CARD_DROP;
      }
      const el = this.el, reduce = this.reduce;
      const up = el.isConnected;
      const was = this.at;
      this.at = { x, y };
      const moved = was && (Math.abs(was.x - x) > 0.5 || Math.abs(was.y - y) > 0.5);
      if (up) {
        if (this.leaving) this._returns(reduce);
        el.style.left = x + 'px'; el.style.top = y + 'px';
        // standing at another place, it glides there (only its origin); the lines are the new ones already
        if (moved && !reduce) el.animate([{ transform: `translate(${was.x - x}px,${was.y - y}px)` }, { transform: 'none' }], { duration: CARD_MOVE, easing: EASE_OUT });
      } else {
        el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.opacity = '';
        win.root.appendChild(el);
        this._arrives(reduce);
      }
    }
    // It fades in; unless Reduce Motion asks for the fade alone it grows from CARD_SCALE of its size
    // about the middle of the edge that faces its chip and slides CARD_SLIDE from the chip's side
    // (card_arrival; CHIP_ABOVE for a chip, ROW_LEFT for a row).
    _arrives(reduce) {
      const el = this.el;
      el.getAnimations().forEach(a => a.cancel());
      const secs = reduce ? REDUCED_FADE : CARD_IN;
      if (reduce) { el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: secs, easing: EASE_OUT }); return; }
      const [dx, dy] = this.mode === 'row' ? [-1, 0] : [0, -1];
      const { w, h: hh } = this.size, S = CARD_SCALE;
      const tx = dx * (w / 2 * (1 - S) + CARD_SLIDE), ty = dy * (hh / 2 * (1 - S) + CARD_SLIDE);
      el.animate([{ opacity: 0, transform: `translate(${tx}px,${ty}px) scale(${S})` }, { opacity: 1, transform: 'none' }], { duration: secs, easing: EASE_OUT });
    }
    // A card that was fading away is wanted again: it fades back in from where it stands.
    _returns(reduce) {
      const el = this.el;
      this.leaving = false;
      this.out++;
      const light = parseFloat(getComputedStyle(el).opacity);
      el.getAnimations().forEach(a => a.cancel());
      el.style.opacity = '';
      el.animate([{ opacity: isNaN(light) ? 0 : light }, { opacity: 1 }], { duration: reduce ? REDUCED_FADE : CARD_OUT, easing: EASE_OUT });
    }
    // TabBar::close_card: the card fades out over CARD_OUT and is taken off the screen only then.
    _close() {
      if (this.cur) { this.closedAt = performance.now(); this.cur = null; }
      this.inside = false;
      if (this.clock) { clearInterval(this.clock); this.clock = null; }
      const el = this.el;
      if (!el || !el.isConnected || this.leaving) return;
      const secs = this.reduce ? REDUCED_FADE : CARD_OUT;
      const gen = ++this.out;
      this.leaving = true;
      const light = parseFloat(getComputedStyle(el).opacity);
      el.getAnimations().forEach(a => a.cancel());
      el.style.opacity = '0';
      el.animate([{ opacity: isNaN(light) ? 1 : light }, { opacity: 0 }], { duration: secs, easing: EASE_IN });
      setTimeout(() => { if (this.out === gen && this.leaving) this._down(); }, secs + 50);
    }
    // The card leaves the screen at once, with whatever it was playing.
    _down() {
      const el = this.el;
      this.leaving = false;
      this.at = null;
      if (el) { el.getAnimations().forEach(a => a.cancel()); el.remove(); el.style.opacity = ''; }
      for (const x of this.tiles.values()) x.remove();
      this.tiles.clear();
    }

    // ── hover on rows and chips, by delegation on win.root ──
    // Rows carry dataset.id and live in win.list; chips are `.tchip` with dataset.id. Returns the
    // card (also win.tabCard). A second call returns the first card.
    static attach(win) {
      if (win.tabCard) return win.tabCard;
      const card = (win.tabCard = new TabCard(win));
      const root = win.root;
      const anchorOf = target => {
        const el = target && target.closest ? target.closest('.tchip,[data-id]') : null;
        if (!el || !el.dataset.id || !root.contains(el)) return null;
        return el.classList.contains('tchip') || win.list.contains(el) ? el : null;
      };
      const inCard = target => !!(card.el && card.el.contains(target));
      const over = ev => {
        if (inCard(ev.target)) return;
        const el = anchorOf(ev.target);
        card.hover(el ? el.dataset.id : null, el);
      };
      const leave = () => card.hover(null, null);
      const press = ev => {
        if (ev.button !== 0 || inCard(ev.target)) return;
        const el = anchorOf(ev.target);
        if (el) card.pressed(el.dataset.id);
      };
      root.addEventListener('mouseover', over);
      root.addEventListener('mouseleave', leave);
      root.addEventListener('mousedown', press, true);
      card.detach = () => {
        root.removeEventListener('mouseover', over);
        root.removeEventListener('mouseleave', leave);
        root.removeEventListener('mousedown', press, true);
        card._close(); card._down();
        delete win.tabCard;
      };
      return card;
    }
  }

  BM.TabCard = TabCard;
  BM.TabCard.measures = { CARD_WIDTH, CARD_MAP_WIDTH, mapHeight, mapTile, fractions };
})();
