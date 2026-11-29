// The history search (⌘F): the panel riding over a pane, what it found painted under the grid's
// letters. Measures from bt-shell-macos search_bar.rs; the query's rules from bt-core search.
// - the panel stands at the pane's top right, 10 in (INSET), under the pane's header; it never leaves
//   the pane's left edge, so in a narrow pane its right end is cut;
// - field 190, Aa and .* 24 each, the count 96, two arrows and a close button 24 each, with the stack's
//   spacing between them; padding 7 and 6, radius 11, a 1 pt border, a soft shadow;
// - it descends 6 pt and fades in over 0.18 s; the state is the pane's: closing keeps the query.
(function () {
  const BM = globalThis.BM;
  const { h, svg, T } = BM;
  const S = { INSET: 10, PAD_X: 7, PAD_Y: 6, RADIUS: 11, FIELD: 190, COUNT: 96, BUTTON: 24, H: 24, SLIDE: 6, APPEAR: 180 };
  S.W = S.PAD_X * 2 + 2 + S.FIELD + 6 + S.BUTTON + 2 + S.BUTTON + 8 + S.COUNT + 4 + S.BUTTON + 2 + S.BUTTON + 6 + S.BUTTON;

  const state = term => term.search || (term.search = { open: false, query: '', case: false, regex: false, index: null, found: [] });

  // A row's text and, for each UTF-16 index of it, the column it stands in (a wide letter takes two).
  function rowText(row) {
    let text = '';
    const cols = [];
    for (const c of row.cells) {
      for (let k = 0; k < c.ch.length; k++) cols.push(c.col);
      text += c.ch;
    }
    return { text, cols, end: row.cells.length ? row.cells[row.cells.length - 1].col + row.cells[row.cells.length - 1].w : 0 };
  }
  // Every match in `rows`, top to bottom: { row, from, to } in columns. A match never crosses a row
  // here (the app's crosses a wrap; the mock's text is too short to show it). An empty match is none.
  function find(st, rows) {
    st.invalid = false;
    if (!st.query) return [];
    let re;
    try {
      const flags = 'g' + (st.case ? '' : 'i');
      re = new RegExp(st.regex ? st.query : st.query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags);
    } catch (e) {
      st.invalid = true;
      return [];
    }
    const out = [];
    rows.forEach((row, i) => {
      const { text, cols, end } = rowText(row);
      for (const m of text.matchAll(re)) {
        if (!m[0].length || !m[0].trim()) continue;
        const stop = m.index + m[0].length;
        out.push({ row: i, from: cols[m.index], to: stop < cols.length ? cols[stop] : end });
      }
    });
    return out;
  }

  // Before the window of rows is cut: the matches over all of them, and the scroll that shows the one
  // that has just become current.
  function sync(term, all, rows) {
    const st = term.search;
    if (!st || !st.open) return;
    st.found = find(st, all);
    if (!st.found.length) { st.index = null; return; }
    if (st.index == null || st.index >= st.found.length) { st.index = st.found.length - 1; st.reveal = true; }
    if (st.reveal) {
      st.reveal = false;
      const at = st.found[st.index].row;
      const bottom = all.length - (term.scroll || 0);
      if (at < bottom - rows || at >= bottom) term.scroll = Math.max(0, all.length - at - Math.ceil(rows / 2));
    }
  }

  // The vivid ground of what was found: all of them in `search_match`, the current in `search_current`,
  // a run per match with the selection's corners.
  function paintFound(grid, term, all, first, vis, m, L, yOf) {
    const st = term.search;
    if (!st || !st.open || !st.found || !st.found.length) return;
    const r = Math.min(0.22 * m.h, m.w / 2);
    st.found.forEach((f, k) => {
      const i = f.row - first;
      if (i < 0 || i >= vis.length) return;
      grid.appendChild(h('div', `position:absolute;left:${L + f.from * m.w}px;top:${yOf(i)}px;width:${(f.to - f.from) * m.w}px;height:${m.h}px;border-radius:${r}px;background:var(--bt-search-${k === st.index ? 'current' : 'match'})`));
    });
  }

  // search_bar::count_label
  function countLabel(st) {
    if (!st.query) return '';
    if (st.invalid) return 'Invalid pattern';
    const n = st.found.length;
    if (!n) return 'No matches';
    return `${n - st.index} of ${n}`;
  }

  // Older is ⏎ and ⌘G and the up arrow; newer is ⇧⏎, ⇧⌘G and the down arrow.
  function step(st, by) {
    const n = st.found.length;
    if (!n) return;
    st.index = (st.index + by + n) % n;
    st.reveal = true;
  }

  const CHEV = { up: 'M3 8 7 4l4 4', down: 'M3 5l4 4 4-4', x: 'M3.5 3.5l7 7M10.5 3.5l-7 7' };
  function iconButton(kind, label, act) {
    const b = h('button', `flex:none;width:${S.BUTTON}px;height:${S.H}px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--bt-fg);opacity:.6;display:flex;align-items:center;justify-content:center;cursor:default`, { type: 'button', title: label, 'aria-label': label });
    b.appendChild(svg(14, 14, '0 0 14 14', 'display:block', [{ d: CHEV[kind], fill: 'none', stroke: 'currentColor', 'stroke-width': 1.15, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]));
    b.addEventListener('mousedown', ev => ev.preventDefault());
    b.addEventListener('click', ev => { ev.stopPropagation(); act(); });
    return b;
  }
  function toggle(text, label, on, act) {
    const b = h('button', `flex:none;width:${S.BUTTON}px;height:20px;padding:0;border:0;border-radius:6px;font:500 12px ${BM.MONO};background:${on ? BM.ink(T.accent, 0.35) : BM.ink(T.fg, 0.09)};color:${T.fg};cursor:default`, { type: 'button', title: label, 'aria-label': label }, [text]);
    b.addEventListener('mousedown', ev => ev.preventDefault());
    b.addEventListener('click', ev => { ev.stopPropagation(); act(); });
    return b;
  }

  // The panel of a pane `w` wide whose grid starts `band` down. `redraw` draws the window again.
  // Each draw makes it anew, as the pane's picture is; the keyboard stays in its field.
  function panel(term, w, band, redraw) {
    const st = state(term);
    if (!st.open) return null;
    const x = Math.max(0, w - S.INSET - S.W);
    const el = h('div', `position:absolute;left:${x}px;top:${band + S.INSET}px;width:${S.W}px;height:${S.H + 2 * S.PAD_Y + 2}px;box-sizing:border-box;padding:${S.PAD_Y}px ${S.PAD_X}px ${S.PAD_Y}px ${S.PAD_X + 1}px;display:flex;align-items:center;border-radius:${S.RADIUS}px;background:var(--bt-find-fill);box-shadow:inset 0 0 0 1px var(--bt-find-line),0 3px 14px rgba(0,0,0,0.28);z-index:2;font-family:${BM.SANS};cursor:default`, { class: 'bfind' });
    if (st.justOpened) {
      st.justOpened = false;
      el.animate([{ transform: `translateY(-${S.SLIDE}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: S.APPEAR, easing: 'ease-out' });
    }
    // the search field: a system control, its focus ring the system's accent
    const field = h('div', `position:relative;flex:none;width:${S.FIELD}px;height:${S.H}px;margin-right:6px`);
    field.appendChild(svg(14, 14, '0 0 14 14', `position:absolute;left:7px;top:5px;color:${BM.ink(T.fg, 0.6)}`, [{ d: 'M9.1 9.1 12 12M10 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.2, 'stroke-linecap': 'round' }]));
    const input = h('input', `position:absolute;inset:0;width:100%;height:100%;box-sizing:border-box;padding:0 ${st.query ? 22 : 8}px 0 25px;border:0;border-radius:${S.H / 2}px;outline:none;background:transparent;color:${T.fg};font:13px ${BM.SANS};caret-color:var(--bt-find-caret)`, { type: 'text', placeholder: 'Find', 'aria-label': 'Find', spellcheck: 'false' });
    input.value = st.query;
    input.addEventListener('focus', () => { input.style.boxShadow = '0 0 0 3px var(--bt-find-ring)'; });
    input.addEventListener('blur', () => { input.style.boxShadow = 'none'; });
    input.addEventListener('input', () => {
      st.query = input.value;
      st.caretAt = input.selectionStart;
      st.index = null;
      redraw();
    });
    input.addEventListener('keydown', ev => {
      ev.stopPropagation();
      if (ev.key === 'Enter') { ev.preventDefault(); step(st, ev.shiftKey ? 1 : -1); redraw(); }
      else if (ev.key === 'Escape') { ev.preventDefault(); close(term); redraw(); }
      else if (ev.metaKey && ev.key.toLowerCase() === 'g') { ev.preventDefault(); step(st, ev.shiftKey ? 1 : -1); redraw(); }
    });
    field.appendChild(input);
    // the field comes before its icon on the z order of a control: the icon stands over it
    field.appendChild(field.firstChild);
    if (st.query) {
      const clear = h('button', `position:absolute;right:5px;top:5px;width:14px;height:14px;padding:0;border:0;border-radius:7px;background:${BM.ink(T.fg, 0.35)};color:var(--bt-find-fill);display:flex;align-items:center;justify-content:center;cursor:default`, { type: 'button', 'aria-label': 'Clear' });
      clear.appendChild(svg(8, 8, '0 0 8 8', null, [{ d: 'M1.5 1.5l5 5M6.5 1.5l-5 5', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.3, 'stroke-linecap': 'round' }]));
      clear.addEventListener('mousedown', ev => ev.preventDefault());
      clear.addEventListener('click', ev => { ev.stopPropagation(); st.query = ''; st.caretAt = 0; st.index = null; redraw(); });
      field.appendChild(clear);
    }
    el.appendChild(field);
    const aa = toggle('Aa', 'Match Case', st.case, () => { st.case = !st.case; st.index = null; redraw(); });
    aa.style.marginRight = '2px';
    el.appendChild(aa);
    const dot = toggle('.*', 'Use Regular Expression', st.regex, () => { st.regex = !st.regex; st.index = null; redraw(); });
    dot.style.marginRight = '8px';
    el.appendChild(dot);
    el.appendChild(h('div', `flex:none;width:${S.COUNT}px;margin-right:4px;font-size:11px;font-variant-numeric:tabular-nums;color:${BM.ink(T.fg, 0.55)};white-space:nowrap;overflow:hidden`, null, [countLabel(st)]));
    const older = iconButton('up', 'Find Next (Older)', () => { step(st, -1); redraw(); });
    older.style.marginRight = '2px';
    el.appendChild(older);
    const newer = iconButton('down', 'Find Previous (Newer)', () => { step(st, 1); redraw(); });
    newer.style.marginRight = '6px';
    el.appendChild(newer);
    el.appendChild(iconButton('x', 'Close', () => { close(term); redraw(); }));
    el.addEventListener('mousedown', ev => ev.stopPropagation());
    el.addEventListener('click', ev => ev.stopPropagation());
    // the keyboard stays in the field as the picture is drawn anew
    if (st.keyboard) {
      requestAnimationFrame(() => {
        if (!input.isConnected) return;
        input.focus({ preventScroll: true });
        const at = st.caretAt != null ? st.caretAt : input.value.length;
        if (st.selectAll) { input.select(); st.selectAll = false; } else input.setSelectionRange(at, at);
      });
    }
    return el;
  }

  // ⌘F: opens, or takes the keyboard back to the field with its text selected.
  function open(term, query) {
    const st = state(term);
    st.justOpened = !st.open;
    st.open = true;
    st.keyboard = true;
    st.selectAll = !!st.query;
    if (query != null) { st.query = query; st.index = null; st.selectAll = false; st.caretAt = query.length; }
  }
  function close(term) {
    const st = state(term);
    st.open = false;
    st.keyboard = false;
  }

  BM.Search = { state, sync, paintFound, panel, open, close, step, find, rowText, S };
})();
