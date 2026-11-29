// The design kit: a panel beside the window with bateri's own measures, colour rules and marks on sliders.
// Settings (settings.toml, the playground's Settings window) are what a user of bateri changes. The kit is not on
// offer to anyone: it is what a designer tries, and what comes of it goes into the code. Its "default" is
// bateri/'s value. Closed, the window wears bateri/ again; open again, it wears what was remembered.
//
// stage.html?kit=1 opens it (?tune=1 too); a page with the window in an iframe sends { bateriMock: { kit: true } }.
// A row's URL name sets its measure with the kit open or closed: ?radius=14. What the kit does not know is ignored.
//
// The panel is built from a table of sections, and a design variant adds its own: BM.variant.kit = [ … ].
//   { title,
//     note,            a line under the title
//     of,              the object its rows' keys live on, BM.K if none; a function of the appearance
//                      ('dark', 'light') keeps each appearance's values apart
//     rows: [          { key, label, min, max, step, unit, url, format } a slider
//                      { key, label, choices: [[name, value], …] } buttons that set the key
//                      { buttons: [[name, kit => …, kit => lit]] } buttons that do something
//     go: [[name, kit => …]],  buttons that take the window somewhere: kit.toSelected(), toRunning(), toRemote(), toHead()
//     said: () => lines,       what "Copy selection" says of it, if not its rows, one line each
//     apply: () => … }         runs when one of its values changes, before the window is drawn again
(function () {
  const BM = globalThis.BM, { K } = BM;
  const STORE = 'bateri.kit';
  const ASIDE = 316, ROOM = 276, LENS = 5, INSET = 10; // beside the window; the panel's inner width; the lens
  const MODES = ['dark', 'light'], SAID = { dark: 'dark', light: 'light' };

  // ── the table ──
  const measure = (key, url, label, min, max, step, unit = ' pt') => ({ key, url, label, min, max, step, unit });
  const face = (key, label, min, max, step, unit = ' pt') => ({ key, label, min, max, step, unit });
  const footing = (state, key, label, min, max) => ({ id: `${state}.${key}`, key, of: mode => BM.theme.FOOTING[mode][state], label, min, max, step: 0.5, unit: ' pt' });
  const faceSaid = mode => {
    const s = BM.theme.SELECTED[mode];
    return `Selected tab, ${SAID[mode]}: fill ${s.face} %, border ${s.line} % ${s.lineW} pt ${s.out ? 'outside' : 'inside'}, inner glow ${s.glow} % ${s.glowW} pt, shadow ${s.drop} pt down, ${s.blur} pt blur, ${s.shade} %`;
  };
  const footSaid = mode => {
    const { rest: r, focus: f } = BM.theme.FOOTING[mode];
    return `Card shadow, ${SAID[mode]}: at rest ${r.y} pt down, ${r.blur} pt blur, ${r.inset} pt inset; focused ${f.y} pt down, ${f.blur} pt blur, ${f.inset} pt inset`;
  };
  const SECTIONS = [
    {
      id: 'row', title: 'Tab row',
      note: 'The row in the side column and the chip in the title row carry the same measures. The app has two ready-made curves, Circle (1) and Apple (1.4); for any other shape the app draws the curve itself.',
      go: [['Go to selected tab', kit => kit.toSelected()]],
      rows: [
        Object.assign(measure('CORNER_SHAPE', 'shape', 'Corner shape', 0.5, 4, 0.05, ''), { format: v => `superellipse(${v})` }),
        measure('ROW_RADIUS', 'radius', 'Tab corner', 0, 20, 0.1),
        measure('TILE_RADIUS', 'tile', 'Icon corner', 0, 9, 0.1),
        measure('LEAD', 'lead', 'Left of icon', 0, 14, 0.5),
        measure('GAP_ICON', 'gap', 'Icon to text gap', 0, 14, 0.5),
        measure('END', 'end', 'Right of text', 0, 24, 0.5),
        measure('ROW', 'height', 'Row height', 22, 40, 0.5),
        measure('GAP', 'between', 'Between rows', 0, 10, 0.5),
        measure('EDGE', 'edge', 'Column edge', 0, 20, 0.5),
        measure('TITLE_ON', 'weightOn', 'Selected tab weight', 300, 700, 50, ''),
        measure('TITLE_OFF', 'weightOff', 'Other tabs weight', 300, 700, 50, '')
      ]
    },
    {
      id: 'selected', title: 'Selected tab',
      note: 'Dark and light themes have separate values. The sliders change the on-screen theme’s; both are copied.',
      of: mode => BM.theme.SELECTED[mode],
      rows: [
        face('face', 'Fill', 0, 100, 1, ' %'),
        face('line', 'Border strength', 0, 40, 1, ' %'),
        face('lineW', 'Border width', 0, 3, 0.25),
        { key: 'out', label: 'Border position', choices: [['Outside the fill', 1], ['Inside the fill', 0]] },
        face('glow', 'Inner glow strength', 0, 100, 1, ' %'),
        face('glowW', 'Inner glow width', 0, 3, 0.25),
        face('drop', 'Shadow offset down', 0, 8, 0.5),
        face('blur', 'Shadow blur', 0, 24, 1),
        face('shade', 'Shadow strength', 0, 80, 0.5, ' %')
      ],
      said: () => MODES.map(faceSaid)
    },
    {
      id: 'head', title: 'Header icons',
      go: [['Go to header icons', kit => kit.toHead()]],
      rows: [
        measure('HEAD_SIDEBAR', 'sideSize', 'Panel icon', 10, 24, 0.5),
        measure('HEAD_EYE', 'eyeSize', 'Eye icon', 10, 24, 0.5),
        measure('HEAD_PLUS', 'plusSize', 'Plus icon', 8, 20, 0.5),
        measure('HEAD_LINE', 'headLine', 'Panel and eye line', 0.75, 2.5, 0.05),
        measure('HEAD_PLUS_LINE', 'plusLine', 'Plus line', 0.75, 2.5, 0.05)
      ]
    },
    {
      id: 'server', title: 'Remote icon',
      go: [['Go to remote tab', kit => kit.toRemote()]],
      rows: [
        measure('SERVER_LINE', 'sshLine', 'Remote icon line', 0.6, 1.6, 0.05),
        measure('SERVER_SIZE', 'sshSize', 'Remote icon size', 8, 12, 0.5)
      ],
      // Whoever draws the mark reads these: the 12-unit square at that side on the tile's 12 pt, its stroke in pt.
      apply: () => {
        const side = 144 / K.SERVER_SIZE, at = (12 - side) / 2;
        Object.assign(BM.ICONS.server, { vb: `${at} ${at} ${side} ${side}`, width: K.SERVER_LINE * side / 12 });
      }
    },
    {
      id: 'foot', title: 'Card shadow',
      note: 'Separate per theme; the reach is the same in both: it scales the offset and the blur together.',
      rows: [
        measure('FOOT_REACH', 'footReach', 'Card shadow reach', 0.25, 2, 0.05, ' ×'),
        footing('rest', 'y', 'At rest, down', 0, 30),
        footing('rest', 'blur', 'At rest, blur', 0, 40),
        footing('rest', 'inset', 'At rest, inset', 0, 20),
        footing('focus', 'y', 'Focused, down', 0, 30),
        footing('focus', 'blur', 'Focused, blur', 0, 40),
        footing('focus', 'inset', 'Focused, inset', 0, 20)
      ],
      said: () => [`Card shadow reach: ${K.FOOT_REACH} ×`, ...MODES.map(footSaid)]
    },
    {
      id: 'run', title: 'Running line',
      note: 'The choice among the three looks is in Settings (appearance.tab_running); only the measures are here. Ring strength shows in tail_ring, breathing time in breathe.',
      go: [['Go to running tab', kit => kit.toRunning()]],
      rows: [
        measure('RUN_TURN', 'edgeTurn', 'Time per turn', 1, 16, 0.5, ' s'),
        measure('RUN_TAIL', 'edgeTail', 'Tail length', 30, 340, 10, '°'),
        measure('RUN_WIDTH', 'edgeWidth', 'Line width', 0.5, 2.5, 0.25),
        measure('RUN_GAP', 'edgeGap', 'Gap from icon', 0, 3, 0.1),
        measure('RUN_RING', 'edgeBase', 'Fixed ring strength', 0, 50, 1, ' %'),
        measure('RUN_BREATHE', 'edgeBreathe', 'Breathing time', 1, 8, 0.5, ' s')
      ]
    },
    {
      id: 'theme', title: 'Theme',
      rows: [{ buttons: [['Dark', 'bateri'], ['Light', 'bateri-light']].map(([name, theme]) => [name, kit => kit.mock.set({ 'appearance.theme': theme }), kit => kit.mock.themeName() === theme]) }]
    }
  ];

  // ── the values ──
  let sections = [], memoryOf = 'base', mock = null, view = null, tell = () => {}, panel = null;
  const defaults = new Map(), fromUrl = new Map();
  const isThemed = (s, r) => typeof (r.of || s.of) === 'function';
  const holder = (s, r, mode) => { const of = r.of || s.of || K; return typeof of === 'function' ? of(mode) : of; };
  const idOf = (s, r, mode) => [s.id, isThemed(s, r) ? mode : null, r.id || r.key].filter(Boolean).join('.');
  function eachValue(fn) {
    for (const s of sections) for (const r of s.rows || []) {
      if (!r.key) continue;
      for (const mode of isThemed(s, r) ? MODES : [null]) fn(s, r, mode, idOf(s, r, mode));
    }
  }
  const applied = () => { for (const s of sections) if (s.apply) s.apply(); };

  // What is remembered, by variant: a variant's kit does not wear the base's choice. Two windows of the same
  // design share theirs when they open it. Only what differs from the default stands here, and a change writes
  // its own key alone, so neither wipes the other's.
  function remembered() {
    try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; }
  }
  function remember(change) {
    try {
      const all = remembered(), mine = (all[memoryOf] = all[memoryOf] || {});
      change(mine);
      localStorage.setItem(STORE, JSON.stringify(all));
    } catch (e) { /* the choice lasts as long as the page */ }
  }

  // Before the window is made: what bateri/ and a variant say is the default, then what the URL says over it.
  function prepare(q) {
    sections = (BM.variant && BM.variant.kit || []).concat(BM.kitSections || [], SECTIONS).map(s => Object.assign({ id: s.title }, s));
    memoryOf = BM.variant ? BM.variant.title || 'variant' : 'base';
    eachValue((s, r, mode, id) => {
      defaults.set(id, holder(s, r, mode)[r.key]);
      const name = r.url || (mode ? null : r.key), said = name && q.has(name) ? parseFloat(q.get(name)) : NaN;
      if (Number.isFinite(said)) { fromUrl.set(id, said); holder(s, r, mode)[r.key] = said; }
    });
    applied();
  }
  function attach(theMock, theView, told) {
    mock = theMock;
    view = theView;
    if (told) tell = told;
    mock.on('kit', set);
  }
  function set(on) {
    if (on === !!panel) return;
    if (on) open(); else close();
    tell();
  }
  function open() {
    const mine = remembered()[memoryOf] || {};
    eachValue((s, r, mode, id) => { if (id in mine) holder(s, r, mode)[r.key] = mine[id]; });
    applied();
    panel = build();
    document.body.appendChild(panel.el);
    if (parent === window) document.body.style.background = '#161618';
    view.aside = Math.max(view.baseAside, ASIDE);
    view.panel = panel.el;
    mock.applyTheme();
    mock.redraw();
    view.show();
    panel.changed();
  }
  function close() {
    panel.el.remove();
    panel.off();
    panel = null;
    if (parent === window) document.body.style.background = '';
    view.aside = view.baseAside;
    view.panel = view.onShow = null;
    eachValue((s, r, mode, id) => { holder(s, r, mode)[r.key] = fromUrl.has(id) ? fromUrl.get(id) : defaults.get(id); });
    applied();
    mock.applyTheme();
    mock.redraw();
    view.show();
  }

  // What "Copy selection" says: a line `Label: value unit` each.
  function rowSaid(s, r) {
    const v = holder(s, r, mock.theme.dark ? 'dark' : 'light')[r.key];
    if (r.choices) return `${r.label}: ${(r.choices.find(c => c[1] === v) || [v])[0]}`;
    return `${r.label}: ${r.format ? r.format(v) : v + (r.unit || '')}`;
  }
  const said = () => sections.flatMap(s => (s.said ? s.said() : (s.rows || []).filter(r => r.key).map(r => rowSaid(s, r)))).join('\n');

  // ── the panel ──
  function build() {
    const { h, T, ink } = BM, win = mock.win;
    const quiet = ink(T.fg, 0.08), line = ink(T.fg, 0.12);
    const mode = () => (mock.theme.dark ? 'dark' : 'light');
    const fieldStyle = `width:56px;box-sizing:border-box;padding:2px 4px;border:0;border-radius:5px;background:${quiet};color:${T.fg};font:500 12px ${BM.SANS};font-variant-numeric:tabular-nums;text-align:right`;
    const rangeStyle = `display:block;width:100%;margin:0;accent-color:${T.accent}`;
    const el = h('div', `position:fixed;right:16px;top:16px;bottom:16px;width:300px;box-sizing:border-box;padding:12px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;border-radius:12px;background:${T.bg};box-shadow:inset 0 0 0 1px ${line};color:${T.fg};font:12px ${BM.SANS};z-index:99`);
    // The window's keys stay with the window: a digit typed here is a digit in this field.
    for (const type of ['keydown', 'keyup', 'keypress']) el.addEventListener(type, e => e.stopPropagation());

    const heading = text => h('div', `margin-top:4px;font-weight:600;color:${T.dim}`, null, [text]);
    const note = text => h('div', `color:${T.dim};font-size:11px;line-height:15px`, null, [text]);
    const button = (text, onClick) => {
      const b = h('button', `flex:1;padding:5px 6px;border:0;border-radius:6px;background:${quiet};color:${T.fg};font:500 12px ${BM.SANS};white-space:nowrap`, { type: 'button' }, [text]);
      b.addEventListener('click', onClick);
      return b;
    };
    const buttons = list => h('div', 'display:flex;flex-wrap:wrap;gap:6px', null, list);
    const lights = [], sliders = [];

    // ── where the kit's buttons take the window ──
    const selectedRow = () => (win.o.top ? win.topBar.querySelector('.tchip.on') : win.rows.get('t:' + win.o.sel) || win.rows.get('b:' + win.o.sel));
    const kit = {
      mock, view,
      // with the column hidden, the title row says the selected tab
      toSelected: () => { const row = selectedRow(); view.center(row && row.getBoundingClientRect().width ? row : win.titleRow.lastChild); },
      // The first tab whose command runs, near enough to see its line.
      toRunning: () => view.center([...win.rows.values(), ...win.topBar.querySelectorAll('.tchip')].find(r => r.querySelector('.edge-ring') && r.getBoundingClientRect().width), 5),
      // The column head, near enough to see its symbols; the eye stands between the other two.
      toHead: () => view.center([win.bEye, win.bToggle].find(b => !b.hidden) || win.topBar.querySelector('.tbtn'), 4),
      // The first tab on a server, on screen: its row, its header and its dock.
      toRemote: () => {
        const tab = win.tabs.find(t => win.remoteOf(t));
        if (!tab) return;
        win.select(tab.id);
        view.center(selectedRow(), 5);
      }
    };

    // ── the selected tab, five times over: a corner's curve does not show at its own size ──
    // It stays in view while the panel scrolls, since nearly every slider changes it. The margin round the row
    // leaves room for its shadow; the class gives the copy what the window's style says of a row and a chip.
    const glass = h('div', `position:sticky;top:${-12 / LENS}px;z-index:1;width:${ROOM / LENS}px;overflow:hidden;zoom:${LENS};background:${T.bg};box-shadow:inset 0 0 0 0.2px ${line};pointer-events:none`, { class: 'btw' });
    const overlay = h('input', `margin:0;accent-color:${T.accent}`, { type: 'checkbox', id: 'kit-overlay' });
    const paintLens = () => {
      if (!panel) return;
      const row = selectedRow();
      glass.textContent = '';
      // The copy is out of the window: it reads the window's theme and stands on the window's ground here.
      BM.theme.apply(glass, mock.theme);
      glass.style.background = win.halo || T.bg;
      if (!row) return;
      // a hidden column's row has no height of its own
      const tall = row.offsetHeight || K.ROW;
      glass.style.height = tall + 2 * INSET + 'px';
      const copy = row.cloneNode(true);
      Object.assign(copy.style, { left: INSET + 'px', top: INSET + 'px', transition: 'none' });
      glass.appendChild(copy);
      if (overlay.checked) glass.appendChild(h('div', `position:absolute;left:${INSET}px;top:${INSET}px;width:${row.style.width};height:${tall}px;border-radius:${defaults.get('row.ROW_RADIUS')}px;corner-shape:superellipse(${defaults.get('row.CORNER_SHAPE')});box-shadow:inset 0 0 0 0.2px ${T.error}`));
    };
    overlay.addEventListener('change', paintLens);

    // ── rows ──
    function show(source) {
      BM.theme.apply(el, mock.theme);
      for (const { s, r, fields, was } of sliders) {
        for (const field of fields) if (field !== source) field.value = holder(s, r, mode())[r.key];
        was.textContent = `default ${Number(defaults.get(idOf(s, r, mode()))).toLocaleString()}`;
      }
      for (const { b, on } of lights) b.style.background = on() ? ink(T.accent, 0.35) : quiet;
    }
    function changed(source) {
      spare.style.display = 'none';
      show(source);
      applied();
      mock.applyTheme();
      mock.redraw();
      requestAnimationFrame(paintLens);
    }
    function put(s, r, value, source) {
      const id = idOf(s, r, mode());
      holder(s, r, mode())[r.key] = value;
      remember(mine => { if (value === defaults.get(id)) delete mine[id]; else mine[id] = value; });
      changed(source);
    }
    function sliderRow(s, r) {
      const limits = { min: r.min, max: r.max, step: r.step };
      const typed = h('input', fieldStyle, { ...limits, type: 'number', 'aria-label': r.label });
      const dragged = h('input', rangeStyle, { ...limits, type: 'range', 'aria-label': r.label });
      for (const input of [typed, dragged]) {
        input.addEventListener('input', () => {
          const value = parseFloat(input.value);
          if (Number.isFinite(value)) put(s, r, value, input);
        });
      }
      const was = h('span', `color:${T.dim};font-size:11px;font-variant-numeric:tabular-nums`);
      sliders.push({ s, r, fields: [typed, dragged], was });
      return h('div', 'display:grid;grid-template-columns:1fr auto auto;align-items:center;gap:3px 8px', null, [
        h('span', null, null, [r.label]), was, typed, h('div', 'grid-column:1/-1', null, [dragged])
      ]);
    }
    function choiceRow(s, r) {
      const row = buttons(r.choices.map(([name, value]) => {
        const b = button(name, () => put(s, r, value));
        lights.push({ b, on: () => holder(s, r, mode())[r.key] === value });
        return b;
      }));
      return h('div', 'display:flex;flex-direction:column;gap:3px', null, [h('span', null, null, [r.label]), row]);
    }
    function actionRow(r) {
      return buttons(r.buttons.map(([name, act, lit]) => {
        const b = button(name, () => act(kit));
        if (lit) lights.push({ b, on: () => lit(kit) });
        return b;
      }));
    }

    // ── how near the window stands ──
    const zoomFields = [
      h('input', fieldStyle, { min: 100, max: 800, step: 25, type: 'number', 'aria-label': 'Window zoom' }),
      h('input', rangeStyle, { min: 100, max: 800, step: 25, type: 'range', 'aria-label': 'Window zoom' })
    ];
    for (const field of zoomFields) {
      field.value = Math.round(view.zoom * 100);
      field.addEventListener('input', () => {
        const percent = parseFloat(field.value);
        if (Number.isFinite(percent)) view.zoomTo(percent / 100, undefined, field);
      });
    }
    view.onShow = source => { for (const field of zoomFields) if (field !== source) field.value = Math.round(view.zoom * 100); };

    // ── the panel's end: the choice, kept in sight ──
    const spare = h('textarea', `display:none;width:100%;box-sizing:border-box;border:0;border-radius:6px;background:${quiet};color:${T.fg};font:11px ${BM.SANS}`, { readonly: '', rows: 12, 'aria-label': 'Selection' });
    const COPY = 'Copy selection';
    const copyChoice = button(COPY, () => {
      const text = said();
      const fallback = () => { spare.value = text; spare.style.display = 'block'; spare.select(); };
      if (!navigator.clipboard) return fallback();
      navigator.clipboard.writeText(text).then(() => {
        copyChoice.textContent = 'Copied';
        setTimeout(() => { copyChoice.textContent = COPY; }, 1200);
      }, fallback);
    });
    const backToDefault = button('Reset to default', () => {
      eachValue((s, r, m, id) => { holder(s, r, m)[r.key] = defaults.get(id); });
      remember(mine => { for (const id of Object.keys(mine)) delete mine[id]; });
      changed();
    });

    const parts = [
      h('div', 'font-size:13px;font-weight:600', null, ['Design kit']),
      note('bateri’s own measures, colour rules and marks. Not an option offered to users: it is tried here, and the result goes into the code. The default is the mockup’s own value.'),
      glass,
      h('label', 'display:flex;align-items:center;gap:6px', { for: 'kit-overlay' }, [overlay, h('span', null, null, ['Draw the default corner over it in red'])]),
      heading('Window zoom'),
      h('div', 'display:grid;grid-template-columns:1fr auto;align-items:center;gap:3px 8px', null, [
        h('span', `color:${T.dim};font-size:11px`, null, ['percent']), zoomFields[0], h('div', 'grid-column:1/-1', null, [zoomFields[1]])
      ]),
      buttons([button('Fit', () => view.zoomTo(1)), button('Go to selected tab', kit.toSelected)]),
      note('Pinch with two fingers on a trackpad, or use ⌘+ and ⌘−; ⌘0 resets. Works with the kit closed too. When zoomed in, a two-finger scroll pans the window.')
    ];
    if (!CSS.supports('corner-shape', 'superellipse(1.4)')) parts.unshift(note('This browser does not draw the corner shape. Open in Chrome to see it.'));
    for (const s of sections) {
      parts.push(heading(s.title));
      if (s.note) parts.push(note(s.note));
      if (s.go) parts.push(buttons(s.go.map(([name, act]) => button(name, () => act(kit)))));
      for (const r of s.rows || []) parts.push(r.buttons ? actionRow(r) : r.choices ? choiceRow(s, r) : sliderRow(s, r));
    }
    parts.push(h('div', `position:sticky;bottom:-12px;margin:4px -12px -12px;padding:8px 12px 12px;display:flex;flex-direction:column;gap:6px;background:${T.bg};box-shadow:inset 0 1px 0 ${line}`, null, [
      buttons([backToDefault, copyChoice]), spare
    ]));
    for (const part of parts) { part.style.flex = 'none'; el.appendChild(part); }

    // A theme, a tab or a pane that changed elsewhere shows here too.
    const off = mock.on('*', () => { show(); requestAnimationFrame(paintLens); });
    return { el, off, changed };
  }

  BM.kit = { prepare, attach, set, said, get opened() { return !!panel; } };
})();
