// The command palette (⇧⌘P; ⌘P opens it on the tabs, View ▸ Themes… on the themes), drawn over a
// window. Measures from bt-shell-macos palette.rs, model from bt-shell-common palette/:
// - the card: centred in the content (right of the column, or under the title row), 8 under its
//   top, min(600, width − 32) wide; a 52 pt field band, the list (at most 360), a 36 pt bottom band;
//   radius 12, the dock's plate for a fill, the folder row's tone for the bottom band, a 1 pt rim
//   and the same line under the field; it drops 6 pt and fades in over 0.18 s;
// - the field: 20 in, 16 pt, no icon, "Type a command or search";
// - rows 32 (headings 26), 6 above the first and under the last; the highlight 8 in, 30 tall,
//   radius 8, the accent at 22 % (15 % on a light theme); the title 14 pt from 20 in, matched
//   letters semibold in the accent; a second line 12.5 dim 10 after it when it fits whole; at the
//   right, 20 in: ✓, the keys, On/Off, a value, a status, ›, a theme's swatch;
// - the bottom band: each hint its key (11.5 medium) and verb (11.5 dim), 18 apart.
(function () {
  const BM = globalThis.BM;
  const { h, svg, T, K } = BM;
  const C = { TOP: 8, MAX_W: 600, SIDE: 16, FIELD: 52, FOOT: 36, MAX_LIST: 360, PAD: 6, ROW: 32, HEAD: 26, EMPTY: 72, RADIUS: 12, INSET: 20, ROW_INSET: 8, ROW_R: 8, ICON: 16, ICON_GAP: 9, SLIDE: 6, APPEAR: 180 };
  BM.PALETTE = C;

  // The menu's commands (shortcuts::COMMANDS, menu.rs titles); `act` names what the mock does.
  const COMMANDS = [
    ['Settings…', 'bateri', '⌘,', 'openSettings'], ['Open settings.toml', 'bateri'], ['Check for Updates…', 'bateri'],
    ['New Window', 'Shell', '⌘N'], ['New Tab', 'Shell', '⌘T', 'newTab'], ['New Local Tab', 'Shell', '⌥⌘T', 'newTab'],
    ['New Group', 'Shell', '⇧⌘N', 'newGroup'], ['New Ungrouped Tab', 'Shell', null, 'newTab'], ['Open All in New Tab', 'Shell'],
    ['Cancel Upload', 'Shell', '⌘.'], ['Go to Folder…', 'Shell', '⌘O'], ['Copy Folder Path', 'Shell'], ['Install Programs Here', 'Shell', '⌘↩', 'installPrograms', () => BM.appsCard.asking()], ['Don’t Install Programs Here', 'Shell', '⌘⎋', 'programsNotHere', () => BM.appsCard.asking()], ['Show Folder in Finder', 'Shell'],
    ['Split Right', 'Shell', '⌘D', 'splitRight'], ['Split Down', 'Shell', '⇧⌘D', 'splitDown'],
    ['Close Tab', 'Shell', '⌘W', 'closeTab'], ['Close Window', 'Shell', '⇧⌘W'],
    ['Undo', 'Edit', '⌘Z'], ['Cut', 'Edit', '⌘X'], ['Copy', 'Edit', '⌘C'], ['Paste', 'Edit', '⌘V'], ['Paste Escaped Text', 'Edit', '⌃⌘V'], ['Select All', 'Edit', '⌘A'],
    ['Command History…', 'Edit'], ['Copy Last Command', 'Edit'], ['Copy Last Output', 'Edit'], ['Clear to Start', 'Edit', '⌘K', 'clear'], ['Clear Scrollback', 'Edit', '⌥⌘K', 'clear'],
    ['Find…', 'Edit › Find', '⌘F', 'find'], ['Find Next', 'Edit › Find', '⌘G', 'findNext'], ['Find Previous', 'Edit › Find', '⇧⌘G', 'findPrevious'], ['Use Selection for Find', 'Edit › Find', '⌘E', 'useSelection'],
    ['Open Themes Folder', 'View › Theme'], ['Top', 'View › Tabs', null, 'tabsTop'], ['Side', 'View › Tabs', null, 'tabsSide'],
    ['Hide Sidebar', 'View', '⌃⌘S', 'toggleSidebar'], ['Show Activity', 'View', '⇧⌘A', 'toggleActivity'],
    ['Bigger', 'View', '⌘+', 'bigger'], ['Smaller', 'View', '⌘-', 'smaller'], ['Actual Size', 'View', '⌘0', 'actualSize'],
    ['Scroll to Top', 'View', '⌘↖', 'scrollTop'], ['Scroll to Bottom', 'View', '⌘↘', 'scrollBottom'], ['Page Up', 'View', '⌘⇞', 'pageUp'], ['Page Down', 'View', '⌘⇟', 'pageDown'],
    ['Minimize', 'Window', '⌘M'], ['Zoom', 'Window'], ['Show Previous Tab', 'Window', '⇧⌘[', 'prevTab'], ['Show Next Tab', 'Window', '⇧⌘]', 'nextTab'],
    ['Rename Group…', 'Window'], ['Move Group to New Window', 'Window'],
    ['Jump to Command…', 'Window'], ['Show All Tabs', 'Window', '⇧⌘\\', 'showAllTabs'], ['Go to Waiting Tab', 'Window', null, 'goWaiting'], ['Rename Tab…', 'Window', null, 'renameTab'],
    ['Select Previous Split', 'Window', '⌘[', 'prevSplit'], ['Select Next Split', 'Window', '⌘]', 'nextSplit'],
    ['Equalize Splits', 'Window', '⌃⌘=', 'equalize'], ['Zoom Pane', 'Window', '⌥⌘.', 'zoomSplit'],
    ['Float Pane', 'Window', '⌥⌘↩', 'floatPane'], ['New Floating Pane', 'Window', null, 'newFloatingPane'],
    ['Minimize Floating Pane', 'Window', '⌥⌘M', 'minimizeFloatingPane', () => BM.floating.floats().length > 0], ['Hide Floating Panes', 'Window', '⌥⇧⌘↩', 'toggleFloatingPanes', () => BM.floating.floats().length > 0],
    ['Move Split to New Tab', 'Window', null, 'paneToTab'], ['Move Split to New Window', 'Window'], ['Move Split to Previous Tab', 'Window', '⌥⇧⌘['], ['Move Split to Next Tab', 'Window', '⌥⇧⌘]'],
    ['Move Tab to New Window', 'Window'], ['Merge All Windows', 'Window'], ['Bring All to Front', 'Window']
  ].map(([title, path, key, act, when]) => ({ kind: 'command', title, sub: path, key, act, when }));

  // The pages a row opens (palette/pages.rs, targets.rs), in the menu bar's order.
  const PAGES = [
    { kind: 'page', title: 'Go to Folder…', sub: 'Shell', key: '⌘O', page: 'folders' },
    { kind: 'page', title: 'Command History…', sub: 'Edit', page: 'history' },
    { kind: 'page', title: 'Themes…', sub: 'View', page: 'themes' },
    { kind: 'page', title: 'Go to Tab…', sub: 'Window', key: '⌘P', page: 'tabs' },
    { kind: 'page', title: 'Jump to Command…', sub: 'Window', page: 'history' },
    { kind: 'page', title: 'All Settings…', page: 'settings' },
    { kind: 'page', title: 'Hosts…', page: 'hosts' }
  ];

  // All Settings (catalog.rs), in its order; `k` is the settings.toml key the mock draws, the rest
  // are listed as the app lists them.
  const SETTINGS = [
    { title: 'Theme', k: 'appearance.theme', page: 'themes' },
    { title: 'Theme for Dark Appearance', value: 'bateri', sub: 'while Theme is Match System' },
    { title: 'Theme for Light Appearance', value: 'bateri Light', sub: 'while Theme is Match System' },
    { title: 'Font Size', k: 'font.size', choices: [10, 11, 12, 13, 14, 15, 16, 18, 20].map(n => [n, n + ' pt']), dflt: 13 },
    { title: 'Font', k: 'font.family', choices: [['', 'Default (JetBrains Mono)'], ['JetBrains Mono', 'JetBrains Mono'], ['Fira Code', 'Fira Code'], ['Cascadia Code', 'Cascadia Code'], ['Monaspace Neon', 'Monaspace Neon'], ['Geist Mono', 'Geist Mono'], ['Maple Mono', 'Maple Mono'], ['IBM Plex Mono', 'IBM Plex Mono'], ['Obel Mono', 'Obel Mono'], ['Menlo', 'Menlo'], ['SF Mono', 'SF Mono']], dflt: '' },
    { title: 'Bolder Text', on: false },
    { title: 'Line Height', k: 'font.line_height', choices: [1.0, 1.1, 1.2, 1.3, 1.4, 1.5].map(n => [n, n.toFixed(1)]), dflt: 1.0 },
    { title: 'Minimized Panes', k: 'appearance.minimized_panes', choices: [['strip', 'Strip'], ['top_right', 'Top right']], dflt: 'strip' },
    { title: 'Cursor Shape', k: 'terminal.cursor', choices: [['block', 'Block'], ['beam', 'Beam'], ['underline', 'Underline']], dflt: 'block' },
    { title: 'Cursor Blink', k: 'terminal.cursor_blink', choices: [['auto', 'Auto'], ['on', 'On'], ['off', 'Off']], dflt: 'off' },
    { title: 'Cursor Motion', k: 'motion.cursor_motion', choices: [['snap', 'Snap'], ['ease', 'Ease'], ['spring', 'Spring']], dflt: 'spring' },
    { title: 'Typing Effect', k: 'motion.keypress', choices: BM.EFFECTS.keypress.map(n => [n, n[0].toUpperCase() + n.slice(1)]), dflt: 'fade' },
    { title: 'Delete Effect', k: 'motion.erase', choices: BM.EFFECTS.erase.map(n => [n, n[0].toUpperCase() + n.slice(1)]), dflt: 'recede' },
    { title: 'Dock Arrival', k: 'motion.dock_arrival', choices: BM.EFFECTS.arrival.map(n => [n, n[0].toUpperCase() + n.slice(1)]), dflt: 'ripple' },
    { title: 'Reduce Motion', k: 'motion.reduce_motion', toggle: true },
    { title: 'Smooth Scrolling', on: true }, { title: 'Bounce at the Ends', on: false },
    { title: 'Split Style', k: 'appearance.split_style', choices: [['cards', 'Cards'], ['lines', 'Lines']], dflt: 'cards' },
    { title: 'Dim the Other Panes', k: 'appearance.dim_unfocused_splits', toggle: true },
    { title: 'Tab Position', k: 'appearance.tab_position', choices: [['top', 'Top'], ['side', 'Side']], dflt: 'top' },
    { title: 'Details Under a Tab', k: 'appearance.tab_details', choices: [['off', 'Off'], ['smart', 'Smart'], ['always', 'Always']], dflt: 'smart' },
    { title: 'While a Command Runs', k: 'appearance.tab_running', choices: [['tail', 'Tail'], ['tail_ring', 'Tail and Ring'], ['breathe', 'Breathe']], dflt: 'tail' },
    { title: 'Frame the Focused Pane', k: 'appearance.focus_frame', toggle: true },
    { title: 'Program Icons', k: 'appearance.tab_icons', toggle: true },
    { title: 'Tab Icon Colors', k: 'appearance.tab_icon_colors', choices: [['theme', 'Theme'], ['brand', 'Brand']], dflt: 'theme' },
    { title: 'Scroll Bar', k: 'terminal.scrollbar', choices: [['system', 'System'], ['auto', 'Auto'], ['always', 'Always'], ['never', 'Never']], dflt: 'system' },
    { title: 'Where Text Meets the Tab Bar', k: 'appearance.content_edge', choices: [['fade', 'Fade'], ['cut', 'Cut'], ['line', 'Line']], dflt: 'fade' },
    { title: 'Minimum Contrast', value: '3.0' }, { title: 'Resize a Whole Cell at a Time', on: false },
    { title: 'Scrollback', value: '10000' }, { title: 'Ask Before Closing', on: true }, { title: 'Reopen After Quitting', on: true },
    { title: 'Keep Programs Running', value: 'Update' }, { title: 'Let Programs Copy to the Clipboard', on: true },
    { title: 'Shell Integration', value: 'Dock', sub: 'new shells only' }, { title: 'Listening Ports', k: 'shell.ports', toggle: true },
    { title: 'Python Environment', k: 'shell.python_env', toggle: true }, { title: 'Node Version', k: 'shell.node_version', toggle: true },
    { title: 'Set Up Shell Integration on Servers', on: true }, { title: 'Server Load', value: 'Alerts' }, { title: 'Claude Code Integration', k: 'agents.claude_integration', toggle: true, sub: 'new Claude Code sessions only' }
  ];

  // ── matching (matching.rs): a substring scores, a word start and the title's start more; letters
  // in order score less; case and accents do not count. Only the title's letters are marked.
  const fold = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\u0131/g, 'i');
  function match(q, row) {
    if (!q) return { score: 0, marks: [] };
    const t = fold(row.title), w = fold(q);
    const at = t.indexOf(w);
    if (at >= 0) {
      const score = 100 + (at === 0 ? 40 : /\W/.test(t[at - 1] || ' ') ? 25 : 0);
      return { score, marks: Array.from({ length: w.length }, (_, k) => at + k) };
    }
    const marks = [];
    let i = 0;
    for (let k = 0; k < t.length && i < w.length; k++) if (t[k] === w[i]) { marks.push(k); i++; }
    if (i === w.length && marks[marks.length - 1] - marks[0] < w.length * 4) return { score: 40 + marks.filter((m, k) => k && m === marks[k - 1] + 1).length * 4, marks };
    if (row.sub && fold(row.sub).includes(w)) return { score: 45, marks: [] };
    return null;
  }

  class Palette {
    constructor(mock) {
      this.mock = mock;
      this.win = mock.win;
      this.recent = [];
      this.open = false;
    }
    get root() { return this.win.root; }

    // ── the rows of a page ──
    tabRows() {
      const w = this.win;
      return w.tabs.map((t, i) => {
        const g = (w.o.groups || []).find(x => x.id === t.g);
        const ind = w.indOf(t);
        const lead = w.leadOf(t);
        const status = ind === 'q' ? ['Asking', 'warning'] : ind === 'ring' ? ['Running · ' + BM.ago(Date.now() - (lead ? lead.at : Date.now())), 'accent'] : ind === 'dot' ? ['Failed', 'error'] : ind === 'tick' ? ['Done', 'dim'] : null;
        const p = w.panesList(t)[w.paneFocusOf(t)];
        const dir = p.a ? p.a.dir : p.dir;
        return { kind: 'tab', title: w.titleOf(t), sub: ['Window 1', g && g.name, dir].filter(Boolean).join(' · '), key: i < 9 ? '⌘' + (i + 1) : null, status, check: t.id === w.o.sel, tab: t, ic: w.icOf(t) };
      });
    }
    groupRows() {
      const w = this.win, sel = w.tabs.find(t => t.id === w.o.sel);
      return (w.o.groups || []).map((g, i) => {
        const n = w.tabs.filter(t => t.g === g.id).length;
        return { kind: 'group', title: g.name, sub: sel && sel.g === g.id ? 'on screen' : n + (n === 1 ? ' tab' : ' tabs'), key: i < 9 ? '⌃⌘' + (i + 1) : null, group: g };
      });
    }
    themeRows() {
      const cur = this.mock.settings['appearance.theme'];
      const kind = t => (t.group === 0 ? 'bateri' : t.dark ? 'Dark' : 'Light');
      return [{ kind: 'theme', title: 'Match System', sub: 'bateri Light · bateri', name: 'system', check: cur === 'system' }]
        .concat(BM.THEMES.slice().sort((a, b) => a.group - b.group).map(t => ({ kind: 'theme', title: t.title, sub: kind(t), name: t.name, theme: t, check: t.name === cur })));
    }
    settingRows() {
      const s = this.mock.settings;
      return SETTINGS.map(x => {
        const r = Object.assign({ kind: 'setting' }, x);
        if (x.toggle) r.on = !!s[x.k];
        else if (x.k === 'appearance.theme') r.value = (BM.theme.byName(s[x.k]) || {}).title || s[x.k];
        else if (x.choices) { const c = x.choices.find(c => c[0] === s[x.k]); r.value = c ? c[1] : String(s[x.k]); r.more = true; }
        return r;
      });
    }
    choiceRows(set) {
      const cur = this.mock.settings[set.k];
      return set.choices.map(([v, label]) => ({ kind: 'choice', title: label, set, v, check: v === cur, status: v === set.dflt ? ['default', 'dim'] : null }));
    }
    suggested() {
      const out = [];
      for (const r of this.tabRows()) if (r.status && (r.status[0] === 'Asking' || r.status[0] === 'Failed') && out.length < 3) out.push(r);
      return out;
    }

    // The list: [{ head }, row, …], what the page shows for the query.
    list() {
      const q = this.query.trim();
      const page = this.page;
      if (page === 'tabs') {
        const rows = this.tabRows();
        // switch.rs: Recent (the last five looked at, not the one on screen), the groups, then
        // Earlier — the rest, the tab on screen last and ticked
        const groups = this.groupRows();
        const others = rows.filter(r => !r.check);
        if (!q) return [{ head: 'Recent' }].concat(others.slice(0, 5), groups.length ? [{ head: 'Groups' }].concat(groups) : [], [{ head: 'Earlier' }], others.slice(5), rows.filter(r => r.check));
        return this.ranked([['Tabs', rows], ['Groups', groups]], q, 99);
      }
      if (page === 'themes') return q ? this.ranked([['Themes', this.themeRows()]], q, 99) : this.themeRows();
      if (page === 'settings') return q ? this.ranked([['Settings', this.settingRows()]], q, 99) : this.settingRows();
      if (page === 'choices') return this.choiceRows(this.choiceSet);
      // the root
      if (!q) {
        const out = [];
        if (this.recent.length) out.push({ head: 'Recent' }, ...this.recent.slice(0, 5));
        const sug = this.suggested();
        if (sug.length) out.push({ head: 'Suggested' }, ...sug);
        out.push({ head: 'Go to' }, ...PAGES.filter(p => !this.recent.some(r => r.title === p.title)));
        return out;
      }
      const out = this.ranked([['Commands', COMMANDS.filter(c => !c.when || c.when()).concat(PAGES)], ['Settings', this.settingRows()], ['Themes', this.themeRows()], ['Tabs', this.tabRows()]], q, 6);
      out.push({ head: 'Search' }, { kind: 'search', title: `Find “${q}” in This Pane` }, { kind: 'search', title: `Search Command History for “${q}”` });
      return out;
    }
    ranked(groups, q, cap) {
      const scored = groups.map(([head, rows]) => {
        const hits = rows.map(r => { const m = match(q, r); return m && Object.assign({}, r, { score: m.score + (this.recent.some(x => x.title === r.title) ? 12 : 0), marks: m.marks }); }).filter(Boolean);
        hits.sort((a, b) => b.score - a.score);
        return { head, hits: hits.slice(0, head === 'Themes' ? Math.max(cap, 8) : cap) };
      }).filter(g => g.hits.length);
      scored.sort((a, b) => b.hits[0].score - a.hits[0].score);
      if (groups.length === 1) return scored.length ? scored[0].hits : [];
      return scored.flatMap(g => [{ head: g.head }].concat(g.hits));
    }

    // ── opening and closing ──
    show(page, opts) {
      this.focus = !!(opts && opts.focus);
      if (this.open && this.page === (page || 'root')) { if (page === 'tabs') this.move(1); return; }
      this.page = page || 'root';
      this.home = this.page;
      this.query = '';
      this.lit = 0;
      this.before = this.mock.settings['appearance.theme'];
      if (!this.open) this.build();
      this.open = true;
      this.refresh(true);
      this.mock.fire('palette', { open: true, page: this.page });
    }
    hide(keepPreview) {
      if (!this.open) return;
      if (!keepPreview && this.previewing) this.mock.previewTheme(null);
      this.previewing = false;
      this.open = false;
      const el = this.el;
      const fast = this.mock.settings['motion.reduce_motion'];
      el.style.transition = fast ? 'none' : `opacity ${C.APPEAR}ms ease-in, transform ${C.APPEAR}ms ease-in`;
      el.style.opacity = 0; el.style.transform = `translateY(${-C.SLIDE}px)`;
      const scrim = this.scrim; // the one this closing is about: a palette opened again meanwhile has its own
      setTimeout(() => { el.remove(); scrim.remove(); }, fast ? 0 : C.APPEAR);
      this.mock.fire('palette', { open: false });
    }

    build() {
      const w = this.win;
      this.scrim = h('div', 'position:absolute;inset:0;z-index:30');
      this.scrim.addEventListener('mousedown', () => this.hide());
      this.el = h('div', `position:absolute;z-index:31;border-radius:${C.RADIUS}px;background:var(--bt-dock);box-shadow:inset 0 0 0 1px var(--bt-pal-line),var(--bt-pal-shadow);overflow:hidden;font-family:${BM.SANS};color:${T.fg};opacity:0;transform:translateY(${-C.SLIDE}px)`);
      this.field = h('input', `position:absolute;left:${C.INSET}px;top:8px;height:26px;border:0;outline:0;background:transparent;padding:0;font:400 16px ${BM.SANS};color:${T.fg};caret-color:var(--bt-find-caret)`, { placeholder: 'Type a command or search', spellcheck: 'false', autocomplete: 'off' });
      this.field.addEventListener('input', () => { this.query = this.field.value; this.lit = 0; this.refresh(); this.previewSoon(); });
      this.field.addEventListener('keydown', e => this.key(e));
      this.rule = h('div', `position:absolute;left:0;right:0;top:${C.FIELD - 1}px;height:1px;background:var(--bt-pal-line)`);
      this.listEl = h('div', `position:absolute;left:0;right:0;top:${C.FIELD}px;overflow-y:auto;scrollbar-width:none`);
      this.band = h('div', `position:absolute;left:0;right:0;bottom:0;height:${C.FOOT}px;background:var(--bt-band);display:flex;align-items:center;padding-left:${C.INSET}px;white-space:nowrap`);
      this.el.append(this.field, this.rule, this.listEl, this.band);
      w.root.append(this.scrim, this.el);
      const fast = this.mock.settings['motion.reduce_motion'];
      requestAnimationFrame(() => requestAnimationFrame(() => {
        this.el.style.transition = fast ? 'none' : `opacity ${C.APPEAR}ms ease-out, transform ${C.APPEAR}ms ease-out`;
        this.el.style.opacity = 1; this.el.style.transform = 'none';
      }));
      if (this.focus) setTimeout(() => this.field.focus({ preventScroll: true }), 0);
    }

    // The card's frame (card_frame): centred in the content, 8 under its top.
    frame(listH) {
      const w = this.win, o = w.o;
      const side = w.sideShown ? w.sideShown() : (o.side && !o.top);
      const x0 = side ? o.sideW : 0, y0 = side ? 0 : K.TR;
      const cw = Math.min(C.MAX_W, o.w - x0 - 2 * C.SIDE);
      const room = o.h - y0 - C.TOP - 16 - C.FIELD - C.FOOT;
      const lh = Math.min(listH, C.MAX_LIST, room);
      return { x: x0 + (o.w - x0 - cw) / 2, y: y0 + C.TOP, w: cw, list: lh };
    }

    refresh(first) {
      const rows = this.list();
      this.rows = rows;
      const pickable = rows.map((r, i) => (r.head ? -1 : i)).filter(i => i >= 0);
      this.pickable = pickable;
      if (first || this.landOnCheck) { const c = rows.findIndex(r => r.check); if (c >= 0 && this.page !== 'tabs') this.lit = pickable.indexOf(c); else if (this.page === 'tabs' && !this.query) this.lit = 0; this.landOnCheck = false; }
      this.lit = Math.max(0, Math.min(this.lit, pickable.length - 1));
      let y = C.PAD;
      const laid = rows.map(r => { const at = y; y += r.head ? C.HEAD : C.ROW; return at; });
      const listH = rows.length ? y + C.PAD : C.EMPTY;
      const f = this.frame(listH);
      Object.assign(this.el.style, { left: f.x + 'px', top: f.y + 'px', width: f.w + 'px', height: C.FIELD + f.list + C.FOOT + 'px' });
      this.field.style.width = f.w - 2 * C.INSET + 'px';
      if (first) this.field.value = '';
      this.listEl.style.height = f.list + 'px';
      this.listEl.textContent = '';
      const inner = h('div', `position:relative;height:${listH}px`);
      if (!rows.length) inner.appendChild(h('div', `position:absolute;left:${C.INSET}px;right:${C.INSET}px;top:0;height:${C.EMPTY}px;display:flex;align-items:center;justify-content:center;font-size:13px;color:${T.dim}`, null, ['No matches']));
      rows.forEach((r, i) => inner.appendChild(r.head ? this.headEl(r, laid[i]) : this.rowEl(r, laid[i], f.w, pickable[this.lit] === i, i)));
      this.listEl.appendChild(inner);
      const lit = pickable[this.lit];
      if (lit != null) {
        const top = laid[lit], hd = rows[lit - 1] && rows[lit - 1].head ? C.HEAD : 0;
        if (top - hd < this.listEl.scrollTop) this.listEl.scrollTop = top - hd - C.PAD;
        else if (top + C.ROW > this.listEl.scrollTop + f.list) this.listEl.scrollTop = top + C.ROW + C.PAD - f.list;
      }
      this.hints(rows[lit]);
      if (this.page === 'themes' && rows[lit] && !this.typing) this.preview(rows[lit]);
    }

    headEl(r, y) {
      return h('div', `position:absolute;left:${C.INSET}px;top:${y + 2}px;height:${C.HEAD - 2}px;display:flex;align-items:center;font-size:11px;font-weight:500;color:${T.dim}`, null, [r.head]);
    }

    rowEl(r, y, W, lit, index) {
      const el = h('div', `position:absolute;left:0;top:${y}px;width:${W}px;height:${C.ROW}px;cursor:default`);
      if (lit) el.appendChild(h('div', `position:absolute;left:${C.ROW_INSET}px;top:1px;width:${W - 2 * C.ROW_INSET}px;height:${C.ROW - 2}px;border-radius:${C.ROW_R}px;background:var(--bt-pal-lit)`));
      // the right part, from 20 in at the right: swatch, ›, status, value, On/Off, keys, ✓
      let x = W - C.INSET;
      const put = (node, width, gap) => { x -= width; node.style.position = 'absolute'; node.style.left = x + 'px'; el.appendChild(node); x -= gap; };
      const text = (s, size, weight, color) => { const n = h('div', `top:0;height:${C.ROW}px;line-height:${C.ROW}px;font-size:${size}px;font-weight:${weight};color:${color};white-space:nowrap`, null, [s]); return [n, BM.textW(s, weight, size)]; };
      if (r.kind === 'theme' && r.theme) put(this.swatch(r.theme), 72, 12);
      if (r.more || r.page || r.kind === 'page' || (r.kind === 'setting' && r.k === 'appearance.theme')) { if (!r.key) { const [n, tw] = text('›', 12.5, 400, T.dim); put(n, tw, 12); } }
      if (r.status) { const [n, tw] = text(r.status[0], 12.5, 400, `var(--bt-${r.status[1]})`); put(n, tw, 12); }
      if (r.value != null) { const [n, tw] = text(String(r.value), 12.5, 400, T.dim); put(n, tw, 12); }
      if (r.on != null) { const [n, tw] = r.on ? text('On', 14, 600, T.accent) : text('Off', 12.5, 400, T.dim); put(n, tw, 12); }
      if (r.key) { const [n, tw] = text(r.key, 12.5, 400, T.dim); put(n, tw, 12); }
      if (r.check) { const [n, tw] = text('✓', 14, 600, T.accent); put(n, tw, 10); }
      const right = x + 12;
      // the lead: a tab's icon
      let tx = C.INSET;
      if (r.kind === 'tab') {
        const G = BM.ICONS[r.ic] || BM.ICONS.prompt;
        const face = h('div', `position:absolute;left:${C.INSET}px;top:${(C.ROW - 16) / 2}px;width:16px;height:16px;border-radius:4px;background:${G.brand || 'var(--bt-tile)'};box-shadow:inset 0 0 0 0.75px var(--bt-tile-line)`);
        const mark = G.brand ? '#ffffff' : (T[G.tint] || T.fg);
        if (BM.faceParts(G)) face.appendChild(svg(10, 10, '0 0 12 12', 'position:absolute;left:3px;top:3px', BM.faceParts(G)));
        else face.appendChild(svg(10, 10, G.vb, 'position:absolute;left:3px;top:3px', [{ d: G.d, fill: G.fill ? mark : 'none', stroke: G.fill ? 'none' : mark, 'stroke-width': G.fill ? 0 : G.width || 1.35, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]));
        el.appendChild(face);
        tx += C.ICON + C.ICON_GAP;
      }
      // the title, its matched letters marked; the second line 10 after it when it fits whole
      const room = right - 14 - tx;
      const title = h('div', `position:absolute;left:${tx}px;top:0;max-width:${room}px;height:${C.ROW}px;line-height:${C.ROW}px;font-size:14px;color:${T.fg};white-space:nowrap;overflow:hidden;text-overflow:ellipsis`);
      const marks = new Set(r.marks || []);
      Array.from(r.title).forEach((ch, k) => title.appendChild(marks.has(k) ? h('span', `font-weight:600;color:${T.accent}`, null, [ch]) : document.createTextNode(ch)));
      el.appendChild(title);
      const tw = Math.min(room, BM.textW(r.title, 400, 14));
      if (r.sub) {
        const sw = BM.textW(r.sub, 400, 12.5);
        if (tx + tw + 10 + sw <= right - 14) el.appendChild(h('div', `position:absolute;left:${tx + tw + 10}px;top:0;height:${C.ROW}px;line-height:${C.ROW + 1}px;font-size:12.5px;color:${T.dim};white-space:nowrap`, null, [r.sub]));
      }
      el.addEventListener('mousemove', e => { if (e.movementX || e.movementY) { const k = this.pickable.indexOf(index); if (k !== this.lit) { this.lit = k; this.typing = false; this.refresh(); } } });
      el.addEventListener('mouseup', () => { this.lit = this.pickable.indexOf(index); this.choose(); });
      return el;
    }

    // A theme's swatch (themes.rs): 72 × 18, its ground with a rim, six dots of its colours.
    swatch(t) {
      const s = h('div', `top:${(C.ROW - 18) / 2}px;width:72px;height:18px;border-radius:6px;background:${t.background};box-shadow:inset 0 0 0 1px var(--bt-pal-line);display:flex;align-items:center;justify-content:center;gap:3.6px`);
      for (const i of [1, 2, 3, 4, 5, 6]) s.appendChild(h('span', `width:7px;height:7px;border-radius:50%;background:${t.ansi[i]}`));
      return s;
    }

    hints(r) {
      this.band.textContent = '';
      const verb = !r ? null : r.kind === 'command' ? 'Run' : r.kind === 'tab' || r.kind === 'group' ? 'Go to' : r.kind === 'theme' || r.kind === 'choice' ? 'Use' : r.toggle ? 'Switch' : r.kind === 'search' ? 'Find' : 'Open';
      const list = [];
      if (verb) list.push(['↵', verb]);
      if (r && (r.kind === 'command' || r.kind === 'tab')) list.push(['→', 'Actions']);
      if (r && r.kind === 'theme' && r.name !== 'system' && (this.page === 'themes' || this.page === 'root')) list.push(['⌥↵', 'Use for ' + (r.theme && r.theme.dark ? 'Dark' : 'Light')]);
      list.push(['↑↓', 'Move'], ['esc', this.page !== this.home ? 'Back' : 'Close']);
      list.forEach(([k, v], i) => {
        this.band.appendChild(h('span', `font-size:11.5px;font-weight:500;color:${T.fg};margin-left:${i ? 18 : 0}px`, null, [k]));
        this.band.appendChild(h('span', `font-size:11.5px;color:${T.dim};margin-left:6px`, null, [v]));
      });
    }

    // ── keys ──
    key(e) {
      const k = e.key;
      if (k === 'ArrowDown' || (e.ctrlKey && k === 'n')) { e.preventDefault(); this.move(1); }
      else if (k === 'ArrowUp' || (e.ctrlKey && k === 'p')) { e.preventDefault(); this.move(-1); }
      else if (k === 'Enter') { e.preventDefault(); this.choose(e.altKey); }
      else if (k === 'Escape') { e.preventDefault(); if (this.page !== this.home) this.back(); else this.hide(); }
      else if ((k === 'Backspace' || k === 'ArrowLeft') && !this.field.value && this.page !== this.home) { e.preventDefault(); this.back(); }
      else return;
      e.stopPropagation();
    }
    move(d) {
      const n = this.pickable.length;
      if (!n) return;
      this.lit = (this.lit + d + n) % n;
      this.typing = false;
      this.refresh();
    }
    back() { this.page = this.page === 'choices' ? 'settings' : this.home; this.query = ''; this.field.value = ''; this.lit = 0; this.landOnCheck = true; this.refresh(); }
    go(page) { this.page = page; this.query = ''; this.field.value = ''; this.lit = 0; this.landOnCheck = true; this.refresh(true); }

    // ── live theme preview (themes page): the highlighted theme on the window; a field at rest
    // for 380 ms previews again ──
    preview(r) { if (r.kind === 'theme' && r.name !== 'system') { this.previewing = true; this.mock.previewTheme(r.name); } }
    previewSoon() {
      if (this.page !== 'themes') return;
      this.typing = true;
      if (this.previewing) this.mock.previewTheme(null);
      this.previewing = false;
      clearTimeout(this.restTimer);
      this.restTimer = setTimeout(() => { this.typing = false; this.refresh(); }, 380);
    }

    choose() {
      const r = this.rows[this.pickable[this.lit]];
      if (!r) return;
      const m = this.mock;
      const remember = () => { this.recent = [r].concat(this.recent.filter(x => x.title !== r.title)).slice(0, 5); };
      if (r.kind === 'page') { remember(); this.go(r.page); return; }
      if (r.kind === 'setting') {
        if (r.k === 'appearance.theme') { remember(); this.go('themes'); return; }
        if (r.toggle) { m.set({ [r.k]: !m.settings[r.k] }); this.refresh(); return; }
        if (r.choices) { this.choiceSet = r; this.go('choices'); return; }
        return;
      }
      if (r.kind === 'choice') { m.set({ [r.set.k]: r.v }); this.back(); return; }
      if (r.kind === 'theme') { this.previewing = false; m.set({ 'appearance.theme': r.name }); this.hide(true); return; }
      if (r.kind === 'tab') { this.hide(); m.emit({ type: 'select', tab: r.tab.id }); return; }
      if (r.kind === 'group') { this.hide(); this.win.reachGroup(r.group.id); return; }
      if (r.kind === 'command') { remember(); this.hide(); if (r.act) m.command(r.act); return; }
      this.hide();
    }
  }

  BM.Palette = Palette;
  BM.Palette.COMMANDS = COMMANDS;
  BM.Palette.SETTINGS = SETTINGS;
})();
