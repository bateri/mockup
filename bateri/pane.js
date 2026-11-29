// What a pane shows: the grid with its command blocks, the dock under it (the plate, the input
// row, the folder row), the caret — or a program's own screen.
//
// The dock's band has three states (session.rs Cursor::band_rows), and a command is not what takes it:
// - the input row and the folder row: at a prompt and while a command runs. A running command's caret is
//   in the grid; it stays in the dock for its first moment (HANDOVER_HOLD), so a short one never moves it;
// - the context row alone: a remote session (its host) or a recognized program that reads the keyboard
//   (a REPL or a database client: its guide bar, ProgramBar);
// - none: an unrecognized program that reads the keyboard (an agent's prompt, band_hidden), and the
//   alternate screen (a full-screen program, vim, less, htop), where the dock is lifted.
//
// Measures from bt-gpu (metrics.rs, frame.rs), bt-core (dock.rs, dock/footer.rs, session.rs) and
// bt-atlas (rules.rs, raster.rs):
// - the cell is the font's advance and ascent + descent, each rounded up to a device pixel (2x),
//   the line height's extra split above and below;
// - the grid's sides are the gutter (8), max(8, corner − 8) at a window corner; its last row ends
//   a gutter above the dock; what is left above its top row (at least a gutter) is the fade;
// - the dock is two rows and four gutters: the input row a gutter under its rim, the folder row
//   two gutters under the input row, the folder row's tone from halfway down the gap between them;
//   a remote dock is the folder row alone;
// - a command's mark is the dock's chevron at column 0 of its prompt row, in its state's colour,
//   and its time right-aligned to the column before the last, dim.
(function () {
  const BM = globalThis.BM;
  const { h, svg, T, K } = BM;

  // ── the cell (bt-atlas rules.rs: Cell::of) ──
  // The browser rounds a font's ascent and descent to whole pixels, CoreText does not; for the
  // fonts the app offers, the em-relative metrics are written here (Menlo's hhea: 1901 / 483 /
  // advance 1233 / x-height 1120 per 2048), others are measured.
  const FONT = {
    Menlo: { asc: 1901 / 2048, desc: 483 / 2048, adv: 1233 / 2048, xh: 1120 / 2048 }
  };
  const metricsCache = new Map();
  function cellMetrics(f) {
    const key = [f.family, f.size, f.lineHeight, f.letterSpacing].join('|');
    if (metricsCache.has(key)) return metricsCache.get(key);
    const first = f.family.split(',')[0].replace(/['"]/g, '').trim();
    let k = FONT[first];
    if (!k) {
      const c = document.createElement('canvas').getContext('2d');
      c.font = `400 100px ${f.family}`;
      const mM = c.measureText('M'), mx = c.measureText('x');
      k = { asc: (mM.fontBoundingBoxAscent || 93) / 100, desc: (mM.fontBoundingBoxDescent || 24) / 100, adv: mM.width / 100, xh: (mx.actualBoundingBoxAscent || 53) / 100 };
    }
    const size = f.size;
    const up = v => Math.ceil(v * 2 - 1e-6) / 2; // up to a whole device pixel at 2x
    const adv = k.adv * size;
    const w = up(adv * (f.letterSpacing || 1));
    const base = up(k.asc * size) + up(k.desc * size);
    // line_height > 1: the extra height, rounded up to a device pixel, split above and below
    const hgt = up(base * (f.lineHeight || 1));
    const baseline = (hgt - base) / 2 + up(k.asc * size);
    // the folder row's face: the same family at 0.8 (CONTEXT_SCALE), its own column step
    const ctxAdv = adv * 0.8, ctxW = up(ctxAdv);
    const m = { w, h: hgt, adv, baseline, xh: k.xh * size, ctxW, ctxAdv, size, family: f.family, rule: 1 };
    metricsCache.set(key, m);
    return m;
  }

  // ── a terminal's content ──
  // A segment is [text, role, weight]; a role is a theme role (fg, dim, quiet, accent, success,
  // error, warning, info, cursor) or an ANSI name (red, green, yellow, blue, magenta, cyan, white,
  // bright_*); 'caret' puts the grid's caret on that cell.
  const ROLE = {
    fg: T.fg, dim: T.dim, quiet: T.quiet, accent: T.accent, success: T.success, error: T.error,
    warning: T.warning, info: T.info, cursor: T.cursor, black: 'var(--bt-ansi0)', red: T.red,
    green: T.green, yellow: T.yellow, blue: T.blue, magenta: T.magenta, cyan: T.cyan, white: T.white,
    bright_black: 'var(--bt-ansi8)', bright_red: 'var(--bt-ansi9)', bright_green: 'var(--bt-ansi10)',
    bright_yellow: 'var(--bt-ansi11)', bright_blue: 'var(--bt-ansi12)', bright_magenta: 'var(--bt-ansi13)',
    bright_cyan: 'var(--bt-ansi14)', bright_white: 'var(--bt-ansi15)'
  };
  const tone = r => ROLE[r] || r || T.fg;
  const segsOf = line => (typeof line === 'string' ? [[line, 'fg']] : line);

  // emoji and CJK take two cells (the width table the grid uses, roughly)
  const wide = ch => { const cp = ch.codePointAt(0); return cp >= 0x1f000 || (cp >= 0x2e80 && cp <= 0xa4cf) || (cp >= 0xac00 && cp <= 0xd7a3) || (cp >= 0xff00 && cp <= 0xff60); };

  // A logical line laid into rows of `cols` cells: [{ cells: [{ ch, role, weight, col, w }] }].
  function wrap(segs, cols, startCol) {
    const rows = [];
    let row = { cells: [] }, col = startCol || 0;
    rows.push(row);
    for (let [text, role, weight] of segs) {
      if (role === 'caret') { row.caret = col; continue; }
      // a rule runs to the row's end, as a program draws one across its screen
      if (role === 'rule') { text = text.repeat(Math.max(0, cols - col)); role = 'quiet'; }
      for (const ch of Array.from(text)) {
        if (ch === '\n') { row = { cells: [] }; rows.push(row); col = startCol || 0; continue; }  // a line break in the dock
        const w = wide(ch) ? 2 : 1;
        if (col + w > cols) { row = { cells: [] }; rows.push(row); col = 0; }
        row.cells.push({ ch, role, weight, col, w });
        col += w;
      }
    }
    return rows;
  }

  // How a letter you type comes in (`[motion] keypress`): what each name does to the glyph.
  const KEYPRESS = {
    fade: () => [{ opacity: 0 }, { opacity: 1 }],
    rise: () => [{ transform: 'translateY(4px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
    pop: () => [{ transform: 'scale(0.3)', opacity: 0.4 }, { transform: 'scale(1)', opacity: 1 }],
    extrude: () => [{ transform: 'scaleX(0)', transformOrigin: 'left center' }, { transform: 'scaleX(1)', transformOrigin: 'left center' }],
    heat: () => [{ color: T.cursor }, {}],
    echo: () => [{ opacity: 0, textShadow: `0 0 8px ${T.fg}` }, { opacity: 1, textShadow: `0 0 0 transparent` }],
    drop: () => [{ transform: 'translateY(-7px)', opacity: 0.5 }, { transform: 'none', opacity: 1 }],
    ink: () => [{ filter: 'blur(1.6px)', opacity: 0.3 }, { filter: 'none', opacity: 1 }],
    squeeze: () => [{ transform: 'scale(0.4,1.4)' }, { transform: 'scale(1,1)' }]
  };
  // How a letter you delete goes (`[motion] erase`), drawn over the place it left.
  const ERASE = {
    iris: () => [{ clipPath: 'circle(70% at 50% 50%)' }, { clipPath: 'circle(0% at 50% 50%)' }],
    undertow: () => [{ transform: 'none', opacity: 1 }, { transform: 'translateY(9px)', opacity: 0 }],
    echo: () => [{ transform: 'scale(1)', opacity: 0.8 }, { transform: 'scale(1.7)', opacity: 0 }],
    bleed: () => [{ filter: 'none', opacity: 1 }, { filter: 'blur(3px)', opacity: 0 }],
    unravel: () => [{ clipPath: 'inset(0 0 0 0)', transform: 'none' }, { clipPath: 'inset(0 0 0 100%)', transform: 'translateX(5px)' }],
    recede: () => [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(0.3)', opacity: 0 }],
    sublime: () => [{ transform: 'none', filter: 'none', opacity: 1 }, { transform: 'translateY(-10px)', filter: 'blur(2px)', opacity: 0 }]
  };

  // One row of cells as runs of spans, each glyph centred in its cell (the advance is narrower
  // than the cell; the extra is spread as letter spacing).
  function rowEl(row, m, y, x0, extra) {
    const el = h('div', `position:absolute;left:${x0}px;top:${y}px;height:${m.h}px;right:0;white-space:pre`);
    const gap = m.w - m.adv;
    let run = null;
    const flush = () => { if (run) { el.appendChild(run.el); run = null; } };
    for (const c of row.cells) {
      const key = c.role + '|' + (c.weight || 400) + (c.fx ? '|fx' : '');
      if (c.w === 2 || c.fx || !run || run.key !== key || run.next !== c.col) {
        flush();
        const span = h('span', `position:absolute;left:${c.col * m.w}px;top:0;height:${m.h}px;line-height:${m.h}px;color:${tone(c.role)};font-weight:${c.weight || 400};letter-spacing:${gap}px;padding-left:${gap / 2}px`);
        // the typing effect (motion.keypress, glyph_fx.rs), 0.24 s
        if (c.fx && KEYPRESS[c.fx]) span.animate(KEYPRESS[c.fx](), { duration: 240, easing: c.fx === 'pop' || c.fx === 'drop' || c.fx === 'squeeze' ? 'cubic-bezier(.34,1.56,.64,1)' : 'cubic-bezier(.2,.8,.2,1)' });
        if (c.w === 2) { span.style.width = 2 * m.w + 'px'; span.style.letterSpacing = '0'; span.style.paddingLeft = '0'; span.style.textAlign = 'center'; }
        run = { el: span, key, next: c.col };
      }
      run.el.textContent += c.ch;
      run.next = c.col + c.w;
      if (c.w === 2) flush();
    }
    flush();
    if (extra) for (const e of extra) el.appendChild(e);
    return el;
  }

  // The dock's prompt mark and a command's mark (raster.rs Chevron): a `>` the x-height tall and
  // half as wide, centred in the cell on the middle of the x-height, stroked a rule thick.
  function chevron(m, color, x, y) {
    const hh = m.xh, ww = hh / 2, cx = m.w / 2, cy = m.baseline - m.xh / 2;
    return svg(m.w, m.h, `0 0 ${m.w} ${m.h}`, `position:absolute;left:${x}px;top:${y}px;overflow:visible`, [
      { d: `M${cx - ww / 2} ${cy - hh / 2}L${cx + ww / 2} ${cy}L${cx - ww / 2} ${cy + hh / 2}`, fill: 'none', stroke: color, 'stroke-width': m.rule, 'stroke-linecap': 'square', 'stroke-linejoin': 'miter' }
    ]);
  }

  // The caret (frame.rs caret_rect): a block the cell, a beam a rule wide at its left, an
  // underline a rule tall at its foot; corners `radius` of the cell's height; hollow (a rule's
  // outline) while the window or pane does not have the keyboard. Under a block the letter is drawn
  // in the background colour.
  function caret(m, s, x, y, ch, focused, term) {
    const shape = s.cursor || 'block';
    const r = Math.min((s.cursorRadius != null ? s.cursorRadius : 0.10) * m.h, m.w / 2);
    let st = `position:absolute;left:${x}px;top:${y}px;border-radius:${r}px;pointer-events:none;`;
    if (!focused && s.cursorUnfocused !== 'solid') st += `width:${m.w}px;height:${m.h}px;box-sizing:border-box;box-shadow:inset 0 0 0 ${m.rule}px ${T.cursor}`;
    else if (shape === 'beam') st += `width:${m.rule * 2}px;height:${m.h}px;background:${T.cursor}`;
    else if (shape === 'underline') st += `top:${y + m.h - m.rule * 2}px;width:${m.w}px;height:${m.rule * 2}px;background:${T.cursor}`;
    else st += `width:${m.w}px;height:${m.h}px;background:${T.cursor}`;
    const glow = s.cursorGlow != null ? s.cursorGlow : 1;
    if (focused && glow > 0) st += `;box-shadow:0 0 ${K.GUTTER * 0.4 * glow}px ${BM.ink(T.cursor, 0.10 * glow * 2)}`;
    const el = h('div', st, { class: 'bt-caret' });
    // cursor_blink: half a period lit, half dark; it stops 15 s after the window last drew anything,
    // with its phase on, and never runs under Reduce Motion or without the keyboard
    if (focused && s.cursorBlink && s.cursorBlink !== 'off' && !s.reduceMotion) {
      const half = (s.cursorBlinkInterval || 0.5) * 1000;
      const blink = el.animate([{ opacity: 1, offset: 0 }, { opacity: 1, offset: 0.5 }, { opacity: 0, offset: 0.5 }, { opacity: 0, offset: 1 }], { duration: 2 * half, iterations: Math.floor(15000 / (2 * half)) });
      if (term) {
        if (term.blinkFrom == null) term.blinkFrom = document.timeline.currentTime;
        blink.startTime = term.blinkFrom;
      }
    }
    if (focused && shape === 'block' && ch && ch !== ' ') {
      const gap = m.w - m.adv;
      el.appendChild(h('span', `position:absolute;left:${gap / 2}px;top:0;line-height:${m.h}px;color:${T.bg}`, null, [ch]));
    }
    return el;
  }

  // A command's time (shell.rs running_counter): 3s while running; 3.4s, 1m 05s, 1h 07m once it ends.
  function duration(ms, running) {
    const s = Math.floor(ms / 1000);
    if (s < 1) return '';
    if (s < 60) return running ? s + 's' : (Math.floor(ms / 100) / 10).toFixed(1) + 's';
    if (s < 3600) return Math.floor(s / 60) + 'm ' + String(s % 60).padStart(2, '0') + 's';
    return Math.floor(s / 3600) + 'h ' + String(Math.floor(s / 60) % 60).padStart(2, '0') + 'm';
  }

  // The grid's logical lines of a shell: each block's prompt row (its mark, its command, its
  // time), then its output.
  function shellLines(term, now, held) {
    const out = [];
    for (const b of term.blocks || []) {
      const ms = b.state === 'running' ? now - (b.started || now) : (b.ms || 0);
      out.push({ mark: b.state || 'none', segs: [[b.cmd, 'fg']], dur: b.dur != null ? b.dur : duration(ms, b.state === 'running') });
      for (const l of b.out || []) out.push({ segs: segsOf(l) });
    }
    // a program that reads the keyboard: its prompt and what is typed at it, the caret after them
    if (term.raw) out.push({ segs: [[term.raw.prompt + term.raw.line, 'fg'], ['', 'caret']] });
    // a running command's cursor stands on the row after what it has printed; while the dock holds the
    // caret (HANDOVER_HOLD) that row is not there yet, so a short command never opens it
    else if (term.busy && !term.remote && !held) out.push({ segs: [['', 'caret']] });
    if (term.remote && !term.busy) out.push({ segs: segsOf(term.remote.prompt || [[`${term.remote.user || BM.term.identity().user}@${term.remote.host}`, 'green'], [':', 'fg'], [term.remote.dir || '~', 'blue'], ['$ ', 'fg'], [term.input ? term.input.text : '', 'fg'], ['', 'caret']]) });
    return out;
  }

  // The folder row (dock/footer.rs LocalPlan): the environment, the folder (its parents quiet,
  // its own name dim), the branch, Node; the listening ports at the right end. Shortened from the
  // path's left when narrow.
  function footerSegs(term, cols, s) {
    const left = [];
    if (term.env && s.pythonEnv !== false) { left.push([term.env.name, 'fg']); if (term.env.version) left.push([' ' + term.env.version, 'dim']); left.push(['  ', 'quiet']); }
    const path = BM.term.tilde(term.path || '~');
    const cut = path.lastIndexOf('/');
    let parent = cut >= 0 ? path.slice(0, cut + 1) : '', leaf = cut >= 0 ? path.slice(cut + 1) : path;
    const tail = [];
    if (term.branch) tail.push([' | ', 'quiet'], [term.branch, 'dim']);
    if (term.node && s.nodeVersion !== false) { tail.push([' | ', 'quiet'], ['node ', 'quiet'], [term.node.version, term.node.want && term.node.want !== term.node.version ? 'warning' : 'dim']); if (term.node.want) tail.push([` (.nvmrc ${term.node.want})`, 'quiet']); }
    const right = term.ports && term.ports.length && s.ports !== false ? [['↗ ', 'quiet']].concat(term.ports.flatMap((p, i) => [[i ? '  ' : '', 'quiet'], [':' + (p.port || p), p.closed ? 'dim' : 'success']])) : [];
    const len = segs => segs.reduce((n, s) => n + Array.from(s[0]).length, 0);
    const room = cols - (right.length ? len(right) + 2 : 0);
    const fixed = len(left) + leaf.length + len(tail);
    if (fixed + parent.length > room) parent = fixed + 2 > room ? '' : '…' + parent.slice(parent.length - Math.max(0, room - fixed - 1));
    return { left: left.concat([[parent, 'quiet'], [leaf, 'dim']], tail), right };
  }

  // ── the pane ──
  // `box`: { w, h, left, right (the grid's side margins), top (a header's band), focused,
  //          settings, now }. Returns an element filling the pane.
  function render(pane, box) {
    const s = box.settings || {};
    const m = cellMetrics({ family: s.fontFamily || BM.MONO, size: s.fontSize || 14, lineHeight: s.lineHeight || 1.2, letterSpacing: s.letterSpacing || 1 });
    const term = BM.term.of(pane, box.tab);
    const G = K.GUTTER, W = box.w, H = box.h, top = box.top || 0;
    const L = box.left != null ? box.left : G;
    // scrollbar = "always" keeps a track of its own that the text makes room for: it takes the place of
    // the right margin, not its sum (scrollbar::track_px)
    const barMode = s.scrollbar === 'always' ? 'always' : s.scrollbar === 'never' ? 'never' : 'auto';
    const R = barMode === 'always' ? BAR.TRACK : box.right != null ? box.right : G;
    const cols = Math.max(4, Math.floor((W - L - R) / m.w));
    const root = h('div', `position:absolute;inset:0;overflow:hidden;font-family:${m.family};font-size:${m.size}px;color:${T.fg};-webkit-font-smoothing:antialiased`);
    root.className = 'bt-term';
    // a program's view covers the whole pane; the terminal under it is not drawn
    if (term.kind === 'view') {
      root.style.fontFamily = BM.MONO;
      if (BM.Page) root.appendChild(BM.Page.render(term, { w: W, h: H, top, left: L, right: box.right != null ? box.right : G, focused: box.focused, settings: s, redraw: box.redraw }));
      if (box.dim) root.appendChild(h('div', `position:absolute;inset:0;background:${BM.ink(T.bg, 0.3)};pointer-events:none`));
      return root;
    }

    const program = term.kind === 'program';
    const remote = !program && !!term.remote;
    const bar = !program && term.raw && term.raw.bar ? term.raw.bar : null;
    // Cursor::band_rows: the whole dock, the context row alone, or none
    const noBand = program || !!term.alt || (!!term.raw && !bar);
    const contextOnly = !noBand && (remote || !!bar);
    const wholeDock = !noBand && !contextOnly;
    // HANDOVER_HOLD: the dock keeps the caret for the first moment of a command
    const held = Date.now() < (term.caretHold || 0);
    const caretInDock = wholeDock && (!term.busy || held);
    // the dock's input: its rows (dock.rs layout_with: text from column 2, wrapping there)
    const input = term.input || { text: '' };
    const inRows = wholeDock ? wrap([[input.text || '', 'fg'], [input.suggest || '', 'dim']], cols, 2) : [];
    const dockRows = Math.max(1, Math.min(inRows.length, 4));
    // a new shell's dock waits, empty, for its first prompt and then comes in (dock_arrival); the card's
    // picture of a pane (no `live`) stands at the scene's end
    const arriving = wholeDock && !!term.arrive && !!box.live;
    // a trial of the first connection's question may ask for a taller plate (bateri/variants/); the base row asks none
    const setupLift = remote && term.remote.setup && BM.serverSetup && BM.serverSetup.lift ? BM.serverSetup.lift(term, m, Math.floor((W - L - R) / m.ctxW), H, G) : 0;
    const dockH = noBand ? 0 : contextOnly ? m.h + 2 * G + setupLift : dockRows * m.h + m.h + 4 * G;
    const dockTop = H - dockH;
    const gridBottom = (noBand ? H : dockTop) - G;
    const rows = Math.max(1, Math.floor((gridBottom - top - G) / m.h));
    const fadeH = gridBottom - top - rows * m.h;

    // the grid
    // The alternate screen is the program's whole, from the top row down, its foot on the last row (a pager's
    // `:`, an editor's status); the blocks wait underneath.
    const altScreen = alt => {
      const head = alt.screen || [], foot = alt.foot || [];
      const gap = Math.max(0, rows - head.length - foot.length);
      return head.concat(Array.from({ length: gap }, () => alt.fill || ''), foot).map(l => ({ segs: segsOf(l) }));
    };
    const lines = program ? (term.screen || []).map(l => ({ segs: segsOf(l) })) : term.alt ? altScreen(term.alt) : shellLines(term, box.now || Date.now(), held);
    const all = [];
    for (const l of lines) {
      const rs = wrap(l.segs, cols, l.mark ? 2 : 0);
      rs[0].mark = l.mark; rs[0].dur = l.dur;
      all.push(...rs);
    }
    // the scroll: how many rows up from the newest (Session::scroll_position)
    const maxScroll = Math.max(0, all.length - rows);
    term.lastRows = all;
    term.lastRowsShown = rows;
    BM.Search.sync(term, all, rows);
    term.scroll = Math.min(term.scroll || 0, maxScroll);
    const end = all.length - term.scroll;
    // Only a live shell's grid glides (motion.js); a picture of a pane is the slide's target. While the grid
    // stands low, the rows above the screen close the strip that opens at its top (the fill band).
    const glides = !!box.live && term.kind === 'shell' && !term.alt;
    if (box.live && !glides) BM.Motion.drop(term);
    const below = glides ? BM.Motion.sync(term, { settings: s, n: all.length, rows, scroll: term.scroll, band: (dockH - (2 * m.h + 4 * G)) / m.h, geometry: [W, H, top, cols, m.w, m.h].join() }) : 0;
    const first = Math.max(0, end - rows - 1 - Math.ceil(Math.max(0, below)));
    const vis = all.slice(first, end);
    // the fade at the content's top edge (edge.wgsl): 0 → 0.12 → 0.42 → 0.80 → 1 over what is
    // left above the top row
    // `content_edge`: "fade" runs the top row out, "cut" clips it at the edge, "line" clips it under a rule
    const edge = s.contentEdge || 'fade';
    const fadeMask = `linear-gradient(to bottom, transparent 0, rgba(0,0,0,.12) ${fadeH * 0.25}px, rgba(0,0,0,.42) ${fadeH * 0.5}px, rgba(0,0,0,.8) ${fadeH * 0.75}px, #000 ${fadeH}px)`;
    // The grid runs on under the dock, whose plate covers it: an arriving row comes out from under the plate's edge.
    const grid = h('div', `position:absolute;left:0;right:0;top:${top}px;height:${H - top}px;overflow:hidden;` + (edge === 'fade' ? `-webkit-mask-image:${fadeMask};mask-image:${fadeMask}` : ''));
    const flow = h('div', 'position:absolute;left:0;right:0;top:0;bottom:0');
    grid.appendChild(flow);
    if (edge === 'line') root.appendChild(h('div', `position:absolute;left:0;right:0;top:${top}px;height:1px;background:${T.sep};z-index:1`));
    const yOf = i => gridBottom - top - (vis.length - i) * m.h;
    // Over the cells' grounds and under the letters: the selection, then what a search found.
    BM.Search.paintFound(flow, term, all, first, vis, m, L, yOf, cols);
    paintSelection(flow, term, first, vis, m, L, yOf, box.focused);

    // the dock's shadow on the content: over the grid's grounds, under its text
    const dockShadow = wholeDock ? h('div', `position:absolute;left:0;right:0;top:${dockTop - 12}px;height:12px;background:var(--bt-dock-shadow-grad)`) : null;
    if (dockShadow) root.appendChild(dockShadow);
    let gridCaret = null;
    vis.forEach((row, i) => {
      const y = yOf(i);
      const extra = [];
      if (row.mark && row.mark !== 'none') {
        const c = row.mark === 'running' ? T.accent : row.mark === 'error' ? T.error : T.success;
        extra.push(chevron(m, c, 0, 0));
      }
      if (row.dur) {
        const d = Array.from(row.dur);
        const at = cols - 1 - d.length;
        if (row.cells.length === 0 || row.cells[row.cells.length - 1].col + 1 < at) row.cells.push(...d.map((ch, k) => ({ ch, role: 'dim', col: at + k, w: 1 })));
      }
      flow.appendChild(rowEl(row, m, y, L, extra));
      if (row.caret != null) gridCaret = { x: L + row.caret * m.w, y: top + y, ch: ' ' };
    });
    root.appendChild(grid);
    if (box.live) listen(root, { term, m, L, top, yOf, first, vis, cols, box, maxScroll });
    if (barMode !== 'never') paintBar(root, term, { mode: barMode, rows, total: all.length, top, bottom: gridBottom, maxScroll, box });

    // the dock
    let dockEl = null, plateEl = null, edgeEl = null, caretTo = null;
    if (!noBand) {
      const dock = dockEl = h('div', `position:absolute;left:0;right:0;top:${dockTop}px;height:${dockH}px;background:var(--bt-dock)`, { class: 'pdock' });
      // while the band is taller than its place, the plate reaches above the dock's text
      plateEl = h('div', 'position:absolute;left:0;right:0;bottom:100%;height:0;background:var(--bt-dock);pointer-events:none');
      dock.appendChild(plateEl);
      if (bar) {
        // a recognized program's guide bar: its title in the bar's tone, the detail dim, the path quiet, the
        // hint at the right, the top hairline `info` (dock::program bar). No input row, no prompt mark.
        dock.appendChild(edgeEl = h('div', `position:absolute;left:0;right:0;top:0;height:1px;background:${T.info}`));
        const ctxCols = Math.floor((W - L - R) / m.ctxW);
        const segs = [[bar.title, 'info']];
        if (bar.detail) segs.push([' · ', 'quiet'], [bar.detail, 'dim']);
        if (bar.path) segs.push(['  ' + bar.path, 'quiet']);
        dock.appendChild(ctxRow(segs, bar.hint ? [[bar.hint, 'dim']] : [], m, ctxCols, L, G));
      } else if (remote && term.remote.setup && BM.serverSetup) {
        // the first connection to a server bateri has not set up: its question, the setup and its end (bateri/server-setup.js)
        edgeEl = BM.serverSetup.draw(dock, term, m, Math.floor((W - L - R) / m.ctxW), L, G);
      } else if (remote) {
        // ssh: the folder row alone, its edge the host's mark (info when the host is unmarked)
        const mark = BM.remoteTone(term.remote.mark);
        dock.appendChild(edgeEl = h('div', `position:absolute;left:0;right:0;top:0;height:1px;background:${mark}`));
        const ctxCols = Math.floor((W - L - R) / m.ctxW);
        const segs = [[BM.remoteName(term.remote.host) + '  ', mark], [(term.remote.path || '/home/' + (term.remote.user || BM.term.identity().user)).replace(/[^/]*$/, ''), 'quiet'], [(term.remote.path || '').split('/').pop() || '~', 'dim']];
        // the server's load at the right, in the style `remote.stats` asks for (two columns kept before it)
        const room = ctxCols - segs.reduce((n, sg) => n + Array.from(sg[0]).length, 0) - 2;
        dock.appendChild(ctxRow(segs, gauge(term.remote, s.remoteStats || 'alerts', room), m, ctxCols, L, G));
      } else {
        const bandTop = Math.round(G + dockRows * m.h + G);
        const bandEl = h('div', `position:absolute;left:0;right:0;top:${bandTop}px;bottom:0;background:var(--bt-band)`);
        const rimEl = h('div', `position:absolute;left:0;right:0;top:0;height:1px;background:var(--bt-rim)`);
        dock.appendChild(bandEl);
        dock.appendChild(edgeEl = rimEl);
        // the input row: the chevron at column 0 (accent at the prompt), the line from column 2
        const shown = inRows.slice(-dockRows);
        // the letter typed this moment pops (motion.keypress), unless motion is reduced
        const fresh = input.typed && Date.now() - input.typed < 60 && !s.reduceMotion;
        const effect = s.keypress || 'pop';
        if (fresh && effect !== 'off') { const last = shown[shown.length - 1]; const c = last && last.cells.filter(c => c.role !== 'dim').pop(); if (c) c.fx = effect; }
        let markEl = null, caretEl = null;
        shown.forEach((row, i) => {
          const y = G + i * m.h;
          const extra = i === 0 ? [markEl = chevron(m, term.sigil === 'error' ? T.error : term.sigil === 'success' ? T.success : T.accent, 0, 0)] : [];
          dock.appendChild(rowEl({ cells: row.cells.map(c => (c.role === 'dim' ? c : Object.assign({}, c, { role: 'fg' }))) }, m, y, L, extra));
        });
        // the caret at the input's place
        const at = caretPlace(input, cols);
        const cell = at.row < shown.length ? (shown[at.row].cells.find(c => c.col === at.col) || {}).ch : ' ';
        if (box.showCaret !== false && caretInDock) {
          const x = L + at.col * m.w, y = G + at.row * m.h;
          const el = caret(m, s, x, y, cell, box.focused, term);
          caretEl = el;
          caretTo = { el, x, y: dockTop + y };
          dock.appendChild(el);
        }
        // the letter just deleted goes as `[motion] erase` says
        const gone = input.erased;
        if (gone && Date.now() - gone.at < 60 && s.erase !== 'off' && !s.reduceMotion) dock.appendChild(eraseGhost(gone, s.erase || 'recede', m, L, G));
        const ctxCols = Math.floor((W - L - R) / m.ctxW);
        const f = footerSegs(term, ctxCols, s);
        const ctx = ctxRow(f.left, f.right, m, ctxCols, L, G + dockRows * m.h + 2 * G, arriving);
        dock.appendChild(ctx);
        // the scene holds the parts back and brings them in
        if (arriving) BM.Arrival.build(root, dock, term, { W, dockH, L, G, m, originX: box.originX || 0 }, { shadow: dockShadow, band: bandEl, rim: rimEl, mark: markEl, caret: caretEl, letters: ctx.letterEls });
      }
      root.appendChild(dock);
    }
    return finish();
    function finish() {
      if (gridCaret && box.showCaret !== false && !caretInDock) {
        const el = caret(m, s, gridCaret.x, gridCaret.y, gridCaret.ch, box.focused, term);
        caretTo = { el, x: gridCaret.x, y: gridCaret.y };
        root.appendChild(el);
      }
      // the caret travels by itself, and each frame moves what is still on its way
      if (glides) {
        BM.Motion.syncCaret(term, caretTo, m);
        BM.Motion.bind(term, { flow, dock: dockEl, plate: plateEl, edge: edgeEl, shadow: dockShadow, caret: caretTo && caretTo.el, cellH: m.h, cellW: m.w, arriving });
      }
      // a split's pane without the keyboard is dimmed (dim_unfocused_splits: 0.3 of the ground)
      if (box.dim) root.appendChild(h('div', `position:absolute;inset:0;background:${BM.ink(T.bg, 0.3)};pointer-events:none`));
      return root;
    }
  }

  // The letter a backspace took, over the place it left, going as the setting says. `shatter` is four
  // pieces of it falling apart.
  function eraseGhost(gone, effect, m, L, G) {
    const x = L + gone.col * m.w, y = G + gone.row * m.h;
    const box = h('div', `position:absolute;left:${x}px;top:${y}px;width:${m.w}px;height:${m.h}px;pointer-events:none;line-height:${m.h}px;text-align:center;color:${T.fg}`);
    const done = () => box.remove();
    if (effect === 'shatter') {
      [[0, 0, -3, 6, -40], [50, 0, 3, 7, 35], [0, 50, -2, 12, 25], [50, 50, 3, 13, -30]].forEach(([cx, cy, dx, dy, turn]) => {
        const piece = h('span', `position:absolute;inset:0;clip-path:inset(${cy}% ${50 - cx}% ${50 - cy}% ${cx}%)`, null, [gone.ch]);
        box.appendChild(piece);
        piece.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) rotate(${turn}deg)`, opacity: 0 }], { duration: 300, easing: 'cubic-bezier(.4,0,.8,.6)', fill: 'forwards' }).onfinish = done;
      });
    } else {
      box.textContent = gone.ch;
      box.animate((ERASE[effect] || ERASE.recede)(), { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }).onfinish = done;
    }
    return box;
  }

  // ── the mouse selection ──
  // A selection is a surface round a block of text: a run per row, its corners rounded where nothing of
  // the selection stands beside them (frame.rs SELECTION_RADIUS, 0.22 of the cell's height).
  function paintSelection(grid, term, first, vis, m, L, yOf, focused) {
    const sel = term.selection;
    if (!sel) return;
    const [a, b] = sel.a.row < sel.b.row || (sel.a.row === sel.b.row && sel.a.col <= sel.b.col) ? [sel.a, sel.b] : [sel.b, sel.a];
    const span = rowIndex => {
      const row = rowIndex - first >= 0 ? vis[rowIndex - first] : null;
      if (!row || rowIndex < a.row || rowIndex > b.row) return null;
      const last = row.cells.length ? row.cells[row.cells.length - 1].col + row.cells[row.cells.length - 1].w : 0;
      const from = rowIndex === a.row ? a.col : 0, to = rowIndex === b.row ? b.col : Math.max(last, 1);
      return to > from ? { from, to } : null;
    };
    const r = Math.min(0.22 * m.h, m.w / 2);
    vis.forEach((_, i) => {
      const at = first + i, me = span(at);
      if (!me) return;
      const up = span(at - 1), down = span(at + 1);
      const corner = (other, x, inward) => (!other || (inward ? other.from > x : other.to < x) ? r : 0);
      const radius = `${corner(up, me.from, true)}px ${corner(up, me.to, false)}px ${corner(down, me.to, false)}px ${corner(down, me.from, true)}px`;
      grid.appendChild(h('div', `position:absolute;left:${L + me.from * m.w}px;top:${yOf(i)}px;width:${(me.to - me.from) * m.w}px;height:${m.h}px;background:${focused ? T.selection : BM.ink(T.selection, 0.6)};border-radius:${radius}`));
    });
  }
  // The pointer over the grid: a drag selects, a click takes the selection away, the wheel scrolls.
  function listen(root, g) {
    const { term, m, L, top, yOf, first, vis, cols, box } = g;
    const cellAt = ev => {
      const r = root.getBoundingClientRect(), k = r.width / box.w;
      const x = (ev.clientX - r.left) / k, y = (ev.clientY - r.top) / k - top;
      const i = Math.max(0, Math.min(vis.length - 1, Math.floor((y - yOf(0)) / m.h)));
      return { row: first + i, col: Math.max(0, Math.min(cols, Math.round((x - L) / m.w))) };
    };
    root.addEventListener('mousedown', ev => {
      if (ev.button !== 0 || ev.target.closest('.phead,.bfind') || ev.metaKey) return;
      const r = root.getBoundingClientRect(), k = r.width / box.w;
      const y = (ev.clientY - r.top) / k;
      if (y < top || y > top + yOf(vis.length - 1) + m.h) { if (term.selection) { term.selection = null; box.redraw(); } return; }
      const a = cellAt(ev);
      const had = !!term.selection;
      term.selection = null;
      let moved = false;
      const move = e => { const b = cellAt(e); if (b.row !== a.row || b.col !== a.col) moved = true; term.selection = moved ? { a, b } : null; box.redraw(); };
      const up = () => { removeEventListener('mousemove', move, true); removeEventListener('mouseup', up, true); };
      addEventListener('mousemove', move, true);
      addEventListener('mouseup', up, true);
      if (had) box.redraw();
    });
    root.addEventListener('wheel', ev => {
      if (!g.maxScroll) return;
      ev.preventDefault();
      term.barAt = Date.now();
      term.scrollFrac = (term.scrollFrac || 0) - ev.deltaY / m.h;
      const steps = Math.trunc(term.scrollFrac);
      term.scrollFrac -= steps;
      term.scroll = Math.max(0, Math.min(g.maxScroll, (term.scroll || 0) + steps));
      box.redraw();
    }, { passive: false });
  }

  // ── the scroll bar (bt-gpu scrollbar.rs) ──
  // Thin while it scrolls and a second after, wider under the pointer; a track of its own in "always".
  const BAR = { THUMB: 6, INSET: 4, WIDE: 10, WIDE_INSET: 3, MIN: 24, PAD: 3, TRACK: 16, ALPHA: 0.36, ALWAYS: 0.30, HOVER: 0.48, TRACK_ALPHA: 0.05, LINE_ALPHA: 0.10, IN: 120, HOLD: 1000, OUT: 320 };
  function paintBar(root, term, q) {
    const now = Date.now();
    const always = q.mode === 'always';
    const since = term.barAt ? now - term.barAt : Infinity;
    if (!always && (!q.maxScroll || since > BAR.HOLD + BAR.OUT)) return;
    const y0 = q.top + BAR.PAD, room = q.bottom - q.top - 2 * BAR.PAD;
    const share = q.rows / Math.max(q.rows, q.total);
    const len = Math.max(BAR.MIN, room * share);
    const at = q.maxScroll ? (1 - (term.scroll || 0) / q.maxScroll) * (room - len) : 0;
    if (always) {
      root.appendChild(h('div', `position:absolute;right:0;top:${q.top}px;width:${BAR.TRACK}px;height:${q.bottom - q.top}px;background:${BM.ink(T.fg, BAR.TRACK_ALPHA)};box-shadow:inset 1px 0 0 ${BM.ink(T.fg, BAR.LINE_ALPHA)}`));
      if (!q.maxScroll) return;
    }
    const el = h('div', `position:absolute;right:${always ? (BAR.TRACK - BAR.THUMB) / 2 : BAR.INSET}px;top:${y0 + at}px;width:${BAR.THUMB}px;height:${len}px;border-radius:${BAR.THUMB / 2}px;background:${BM.ink(T.fg, always ? BAR.ALWAYS : BAR.ALPHA)};transition:width 150ms,right 150ms,background-color 120ms`, { class: 'bbar' });
    root.appendChild(el);
    if (!always) {
      if (since < BAR.IN && !term.barOn) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: BAR.IN });
      term.barOn = true;
      el.animate([{ opacity: 1 }, { opacity: 0 }], { delay: Math.max(0, BAR.HOLD - since), duration: BAR.OUT, fill: 'forwards' }).onfinish = () => { term.barOn = false; };
    }
  }

  // Where the dock's caret stands: after `caret` characters of the text, column 2 on.
  function caretPlace(input, cols) {
    const text = Array.from(input.text || '');
    const n = input.caret != null ? input.caret : text.length;
    let row = 0, col = 2;
    for (let i = 0; i < n; i++) {
      if (text[i] === '\n') { row++; col = 2; continue; }
      const w = wide(text[i]) ? 2 : 1;
      if (col + w > cols) { row++; col = 2; }
      col += w;
    }
    if (col >= cols) { row++; col = 2; }
    return { row, col };
  }

  // The folder row in the small face: its own column step, the row height and baseline the large
  // cells'; the right part ends at the right margin.
  // `apart`: each letter its own span, so the dock's arrival can bring them in one by one (el.letterEls).
  // The load indicator of a server's status bar (dock.rs; SETTINGS.md [remote] stats), from the server's
  // sample (BM.term.statsOf). 'alerts', the default, draws nothing while the server is fine and only the
  // values past their threshold once one is; 'sparkline' is the permanent gauge `cpu ▂▃▅▇▅▃▂▁ 23%  mem 61%`
  // (the CPU's last eight samples and the numbers); 'numbers' `cpu 23%  mem 61%`; 'off' nothing. Disk joins
  // every style only past 85%. Thresholds: cpu 70/90, memory 80/92, disk 85/95. Labels, the graph and a
  // number under its threshold are dim; over the first it is `warning`, over the second `error` with a ▲.
  // In a narrow row the graph goes first, then only the worst value stays, then the indicator goes.
  function gauge(remote, style, room) {
    if (style === 'off') return [];
    const st = BM.term.statsOf(remote), T = BM.T;
    const vals = [['cpu', st.cpu, 70, 90], ['mem', Math.round(st.memUsed / st.memTotal * 100), 80, 92], ['disk', st.disk, 85, 95]];
    const over = v => v[1] >= v[3] ? 2 : v[1] >= v[2] ? 1 : 0;
    const one = (v, graph) => {
      const lvl = over(v), out = [[v[0] + ' ', 'dim']];
      if (graph) out.push([(st.levels || []).map(n => String.fromCodePoint(0x2581 + n)).join('') + ' ', 'dim']);
      out.push([(lvl === 2 ? ' ▲' : '') + v[1] + '%', lvl === 2 ? T.error : lvl === 1 ? T.warning : 'dim']);
      return out;
    };
    const join = parts => parts.reduce((all, p, i) => all.concat(i ? [['  ', 'dim']] : [], p), []);
    const len = segs => segs.reduce((n, sg) => n + Array.from(sg[0]).length, 0);
    const shown = vals.filter(v => v[0] === 'disk' ? over(v) : style !== 'alerts' || over(v));
    if (!shown.length) return [];
    const worst = shown.slice().sort((x, y) => over(y) - over(x) || y[1] / y[2] - x[1] / x[2])[0];
    const forms = [];
    if (style === 'sparkline') forms.push(join(shown.map(v => one(v, v[0] === 'cpu'))));
    forms.push(join(shown.map(v => one(v, false))), one(worst, false));
    return forms.find(f => len(f) <= room) || [];
  }

  function ctxRow(left, right, m, cols, x0, y, apart) {
    const sm = Object.assign({}, m, { w: m.ctxW, adv: m.ctxAdv });
    const el = h('div', `position:absolute;left:0;right:0;top:${y}px;height:${m.h}px;font-size:${m.size * 0.8}px`);
    const parts = [wrap(left, cols, 0)[0]];
    if (right.length) {
      const n = right.reduce((k, s) => k + Array.from(s[0]).length, 0);
      parts.push(wrap(right, cols, cols - n)[0]);
    }
    el.letterEls = [];
    for (const row of parts) {
      if (apart) row.cells.forEach(c => { c.fx = 'apart'; });
      const line = rowEl(row, sm, 0, x0);
      if (apart) Array.from(line.children).forEach((span, i) => { const c = row.cells[i]; if (c) { span.style.display = 'block'; span.style.transformOrigin = 'center'; el.letterEls.push({ el: span, col: c.col }); } });
      el.appendChild(line);
    }
    return el;
  }

  BM.cellMetrics = cellMetrics;
  BM.Pane = { render, duration, chevron, caret, wrap, ctxRow, BAR };
})();
