// The mock as one object: a window with its theme and settings, events that change it from
// outside, scripts that play a scene, and a postMessage bridge so a page (the landing's, a
// variant's) can drive one in an iframe.
//
//   const m = BM.create(host, { data: 'demo', theme: 'bateri', settings: { 'font.size': 13 } });
//   m.set({ 'appearance.tab_position': 'top' });        // settings.toml keys, and mock.* switches
//   m.emit({ type: 'agent', tab: 'api', state: 'waiting', msg: 'approve Bash: npm test' });
//   m.play([{ type: 'type', text: 'git status -sb' }, { wait: 400 }, { type: 'run' }]);
//
// Settings speak the app's own keys and values (settings.toml); `mock.*` keys are the mockup's
// own switches (the window's size and state), not app settings.
(function () {
  const BM = globalThis.BM;

  BM.SETTINGS = {
    'appearance.theme': 'bateri',
    'appearance.minimized_panes': 'strip',
    'appearance.light_theme': 'bateri-light',
    'appearance.dark_theme': 'bateri',
    'appearance.tab_position': 'side',
    'appearance.split_style': 'cards',
    'appearance.dim_unfocused_splits': false,
    'appearance.tab_details': 'smart',
    'agents.claude_integration': true,      // Settings > Agents: the last reply under a Claude Code tab
    'appearance.tab_running': 'tail',       // the line round a running tab's tile: tail, tail_ring, breathe
    'appearance.focus_frame': false,
    'appearance.tab_icon_colors': 'brand',
    'appearance.tab_icons': true,
    'appearance.content_edge': 'fade',
    'font.family': '',
    'font.size': 14,
    'font.line_height': 1.2,
    'font.letter_spacing': 1.0,
    'terminal.cursor': 'block',
    'terminal.cursor_radius': 0.05,
    'terminal.cursor_glow': 0,
    'terminal.cursor_blink': 'off',         // the user's is "auto"; a still blink would hide the caret in a picture
    'terminal.cursor_blink_interval': 0.5,
    'terminal.cursor_unfocused': 'hollow',
    'terminal.scrollbar': 'auto',
    'motion.reduce_motion': false,
    'motion.keypress': 'pop',
    'motion.erase': 'shatter',
    'motion.dock_arrival': 'ripple',
    'motion.cursor_motion': 'spring',
    'shell.ports': true,
    'shell.python_env': true,
    'shell.node_version': true,
    // the mockup's own
    'mock.w': 1000, 'mock.h': 620,
    'mock.sidebar': true,                   // the column shown (⌃⌘S)
    'mock.activity': false,                 // Show Activity (⇧⌘A)
    'mock.focused': true,                   // the window has the keyboard
    'mock.appearance': 'dark'               // the system appearance, for theme = "system"
  };
  // What the app ships with where the mockup's defaults are the user's own settings.toml.
  BM.APP_DEFAULTS = { 'font.size': 13, 'font.line_height': 1.0, 'terminal.cursor_radius': 0.10, 'terminal.cursor_glow': 1.0, 'appearance.tab_position': 'top', 'appearance.tab_icon_colors': 'theme', 'motion.keypress': 'fade', 'motion.erase': 'recede', 'terminal.cursor_blink': 'off', 'terminal.scrollbar': 'system', 'remote.stats': 'alerts' };

  class Mock extends BM.Emitter {
    constructor(host, opts) {
      super();
      opts = opts || {};
      this.opts = opts;
      this.host = host;
      this.settings = Object.assign({}, BM.SETTINGS, opts.settings || {});
      if (opts.theme) this.settings['appearance.theme'] = opts.theme;
      const now = Date.now();
      // The window's tabs come from outside: { tabs, groups, sel }, a function of now, or a name in BM.demos.
      const given = typeof opts.data === 'string' ? BM.demos && BM.demos[opts.data] : opts.data;
      const data = (typeof given === 'function' ? given(now) : given) || { groups: [], sel: 't1', tabs: [{ id: 't1', ic: 'prompt', t: '~', term: BM.term.shell() }] };
      this.frame = BM.h('div', 'position:relative');
      host.appendChild(this.frame);
      this.applyTheme();
      this.win = new BM.Win(this.frame, Object.assign(this.winOptions(), {
        tabs: data.tabs, groups: data.groups, sel: data.sel, now, live: opts.live !== false,
        onChange: () => { this.syncWindowState(); this.fire('change', this.state()); }
      }));
      this.win.o.onSetting = patch => this.set(patch);
      if (BM.Palette) this.palette = new BM.Palette(this);
      if (BM.Menu) this.menu = new BM.Menu(this.win);
      if (BM.Overview) this.overview = new BM.Overview(this);
      if (BM.TabCard && opts.live !== false) this.tabCard = BM.TabCard.attach(this.win);
      this.timers = new Set();
      this.resume();
      if (opts.keys !== false) this.listenKeys();
      if (opts.bridge !== false) this.listenMessages();
    }

    // The clock's second, which redraws what runs; a page stops it while the window is out of sight.
    resume() { if (!this.tick && this.opts.live !== false) this.tick = setInterval(() => this.clock(), 1000); }
    pause() { clearInterval(this.tick); this.tick = null; }

    // ── settings ──
    themeName() {
      const s = this.settings;
      if (this.preview) return this.preview;
      if (s['appearance.theme'] === 'system') return s['mock.appearance'] === 'light' ? s['appearance.light_theme'] : s['appearance.dark_theme'];
      return s['appearance.theme'];
    }
    applyTheme() {
      const t = this.customTheme && !this.preview ? this.customTheme : this.themeName();
      this.theme = BM.theme.apply(this.frame, t);
    }
    winOptions() {
      const s = this.settings;
      return {
        w: s['mock.w'], h: s['mock.h'],
        top: s['appearance.tab_position'] === 'top', side: s['mock.sidebar'], activity: s['mock.activity'],
        details: s['appearance.tab_details'], lastReply: s['agents.claude_integration'], frame: s['appearance.focus_frame'], iconColors: s['appearance.tab_icon_colors'],
        panes: s['appearance.split_style'] === 'lines' ? 'lines' : 'plain',
        focused: s['mock.focused'], icons: s['appearance.tab_icons'],
        settings: {
          fontFamily: s['font.family'] ? `'${s['font.family']}', Menlo, monospace` : BM.MONO,
          fontSize: s['font.size'], lineHeight: s['font.line_height'], letterSpacing: s['font.letter_spacing'],
          cursor: s['terminal.cursor'], cursorRadius: s['terminal.cursor_radius'], cursorGlow: s['terminal.cursor_glow'],
          cursorBlink: s['terminal.cursor_blink'], cursorBlinkInterval: s['terminal.cursor_blink_interval'], cursorUnfocused: s['terminal.cursor_unfocused'],
          scrollbar: s['terminal.scrollbar'], contentEdge: s['appearance.content_edge'],
          keypress: s['motion.keypress'], erase: s['motion.erase'], dockArrival: s['motion.dock_arrival'], cursorMotion: s['motion.cursor_motion'],
          ports: s['shell.ports'], pythonEnv: s['shell.python_env'], nodeVersion: s['shell.node_version'],
          dimUnfocused: s['appearance.dim_unfocused_splits'], reduceMotion: s['motion.reduce_motion'],
          tabRunning: s['appearance.tab_running'], remoteStats: s['remote.stats']
        }
      };
    }
    // Changes settings (settings.toml keys, mock.* switches) and draws again.
    set(patch) {
      Object.assign(this.settings, patch);
      if (Object.keys(patch).some(k => /theme|appearance$/.test(k))) { this.preview = null; this.customTheme = null; }
      this.applyTheme();
      const o = this.winOptions();
      if (o.top) o.list = false;
      this.win.set(o);
      this.fire('settings', Object.assign({}, this.settings));
    }
    // A theme for a moment (the palette's preview); null puts the setting's back.
    previewTheme(name) { this.preview = name; this.applyTheme(); this.fire('theme', this.theme); }
    // A theme made here (the playground's colour fields): roles over a base.
    useTheme(theme) { this.customTheme = theme || null; this.applyTheme(); this.win.render(); this.fire('theme', this.theme); }

    state() {
      const w = this.win;
      return { sel: w.o.sel, side: w.o.side, activity: w.o.activity, tabs: w.tabs.map(t => ({ id: t.id, title: w.titleOf(t), group: t.g || null, panes: w.panesOf(t), indicator: w.indOf(t) })), settings: Object.assign({}, this.settings) };
    }

    // ── the tab and pane an event is about ──
    tab(id) { const w = this.win; return w.tabs.find(t => t.id === (id || w.o.sel)) || w.tabs.find(t => t.id === w.o.sel); }
    pane(tabId) { const w = this.win, t = this.tab(tabId); return w.panesList(t)[w.paneFocusOf(t)]; }
    termOf(tabId) { const p = this.pane(tabId); return BM.term.of(p, this.tab(tabId)); }
    redraw() { this.win.o.now = Date.now(); this.win.render(); }

    // ── commands (the menu's, by the palette's names) ──
    command(act) {
      const w = this.win;
      const t = this.tab();
      const p = this.pane();
      ({
        newTab: () => w.newTab(),
        floatPane: () => BM.floating.act('float', w),
        newFloatingPane: () => BM.floating.act('new', w),
        minimizeFloatingPane: () => BM.floating.act('minimize', w),
        toggleFloatingPanes: () => BM.floating.act('all', w),
        floatingScene: () => BM.floating.act('seed', w),
        floatingClear: () => BM.floating.act('clear', w),
        installPrograms: () => BM.appsCard.install(),
        programsNotHere: () => BM.appsCard.notHere(),
        openSettings: () => { if (parent !== window) parent.postMessage({ bateriMockOpen: 'settings' }, '*'); else w.toast('Settings: settings.html'); },
        splitRight: () => w.splitPane(t, p, 'h'), splitDown: () => w.splitPane(t, p, 'v'),
        closeTab: () => (w.panesOf(t) > 1 ? w.closePane(t, p) : w.closeTab(t.id)),
        paneToTab: () => w.panesOf(t) > 1 && w.paneToTab(t, p),
        nextSplit: () => w.nextSplit(),
        toggleSidebar: () => this.set({ 'mock.sidebar': !this.settings['mock.sidebar'] }),
        toggleActivity: () => this.set({ 'mock.activity': !this.settings['mock.activity'], 'mock.sidebar': true }),
        tabsTop: () => this.set({ 'appearance.tab_position': 'top' }), tabsSide: () => this.set({ 'appearance.tab_position': 'side' }),
        bigger: () => this.set({ 'font.size': this.settings['font.size'] + 1 }), smaller: () => this.set({ 'font.size': Math.max(8, this.settings['font.size'] - 1) }),
        actualSize: () => this.set({ 'font.size': BM.SETTINGS['font.size'] }),
        nextTab: () => { const i = w.tabs.indexOf(t); w.select(w.tabs[(i + 1) % w.tabs.length].id); },
        prevTab: () => { const i = w.tabs.indexOf(t); w.select(w.tabs[(i - 1 + w.tabs.length) % w.tabs.length].id); },
        goWaiting: () => { for (const k of ['waiting', 'failed', 'done']) if (w.waiting(k).some(x => x.id !== w.o.sel)) return w.goState(k); },
        clear: () => { const term = this.termOf(); term.blocks = []; this.redraw(); },
        prevSplit: () => { const n = w.panesOf(t); if (n > 1) { t.focus = (w.paneFocusOf(t) - 1 + n) % n; w.set({}); } },
        zoomSplit: () => w.zoomSplit(), equalize: () => w.equalize(),
        renameTab: () => w.beginRename(t),
        newGroup: () => w.newGroup(t),
        showAllTabs: () => this.overview && this.overview.toggle(),
        find: () => this.find(), findNext: () => this.findStep(-1), findPrevious: () => this.findStep(1), useSelection: () => this.useSelection(),
        pageUp: () => this.scrollBy(-1), pageDown: () => this.scrollBy(1), scrollTop: () => this.scrollBy(-Infinity), scrollBottom: () => this.scrollBy(Infinity)
      }[act] || (() => {}))();
      this.syncWindowState();
    }
    // ── the history search and the scroll (⌘F, ⌘G, ⌘E, ⌘Home) ──
    find(query) { const term = this.termOf(); if (term.kind === 'view') return; BM.Search.open(term, query); this.redraw(); }
    findStep(by) { const term = this.termOf(); const st = term.search; if (!st || !st.open) return this.find(); BM.Search.step(st, by); this.redraw(); }
    // ⌘E: the selection's first line is the query
    useSelection() {
      const term = this.termOf(), sel = term.selection;
      if (!sel || !term.lastRows) return;
      const [a, b] = sel.a.row < sel.b.row || (sel.a.row === sel.b.row && sel.a.col <= sel.b.col) ? [sel.a, sel.b] : [sel.b, sel.a];
      const cells = term.lastRows[a.row] ? term.lastRows[a.row].cells : [];
      const line = cells.filter(c => c.col >= a.col && (a.row !== b.row || c.col < b.col)).map(c => c.ch).join('');
      if (line.trim()) this.find(line);
    }
    scrollBy(pages) {
      const term = this.termOf();
      const rows = term.lastRowsShown || 20;
      term.barAt = Date.now();
      const by = pages === Infinity ? -1e9 : pages === -Infinity ? 1e9 : -pages * rows;
      term.scroll = Math.max(0, (term.scroll || 0) + by);
      this.redraw();
    }

    // The window's own state back into the mock's switches (a header button changes them too).
    syncWindowState() { this.settings['mock.sidebar'] = this.win.o.side; this.settings['mock.activity'] = this.win.o.activity; }

    // ── events from outside ──
    // { type: 'agent', tab, state: 'working' | 'waiting' | 'done' | 'failed' | 'idle', msg, title }
    // { type: 'type', text, tab, speed }        types into the dock, letter by letter
    // { type: 'run', cmd?, tab, out, exit, ms } runs the dock's line (or `cmd`): a block, its output, its end
    // { type: 'ssh', host, mark, tab } / { type: 'exit', tab }
    // { type: 'select', tab } { type: 'newTab', title } { type: 'closeTab', tab } { type: 'split', dir }
    // { type: 'palette', page, focus } { type: 'closePalette' } { type: 'theme', name } { type: 'set', patch }
    // { type: 'cmd', on } — ⌘ held: the tabs' numbers   { type: 'ports', ports, tab }
    // { type: 'command', name } — a menu command by the palette's act name
    // { type: 'serverSetup', scene: 'login' | 'ask' | 'putting' | 'done' | 'plain', host, mark, tab } — the first ssh to a server
    // { type: 'upload', scene: 'screenshot' | 'files' | 'failed' | 'quick', tab } — a paste or a drop going up, on its card
    emit(ev) {
      const w = this.win;
      const T = ev.tab ? this.tab(ev.tab) : this.tab();
      switch (ev.type) {
        case 'agent': {
          const t = T;
          w.treeOf(t);
          if (!t.agents || !t.agents.length) { t.agents = [{ st: 'idle', at: Date.now(), dir: '~' }]; t.tree = null; }
          const a = t.agents[ev.agent || 0];
          Object.assign(a, { st: ev.state, at: Date.now(), seen: t.id === w.o.sel });
          if (ev.msg) a.msg = ev.msg;
          if (ev.title) a.title = ev.title;
          if (ev.state === 'working' && t.edgeAt == null) t.edgeAt = 0;
          if (t.ic === 'prompt') t.ic = 'claude';
          this.redraw();
          break;
        }
        case 'type': return this.typeInto(T, ev.text, ev.speed);
        case 'run': return this.run(T, ev);
        case 'ssh': { const term = this.termOf(T.id); term.input = { text: '' }; term.remote = { host: ev.host || 'prod-eu-1', user: ev.user || 'deploy', path: ev.path || '/srv/app', mark: ev.mark || null, stats: ev.stats }; term.blocks.push({ cmd: 'ssh ' + (ev.host || 'prod-eu-1'), state: 'running', started: Date.now(), out: [] }); this.redraw(); break; }
        case 'exit': { const term = this.termOf(T.id); if (term.remote) { const b = term.blocks.filter(b => b.state === 'running').pop(); if (b) { b.state = 'success'; b.ms = Date.now() - b.started; } term.remote = null; } this.redraw(); break; }
        case 'select': w.select(T.id); break;
        case 'newTab': w.newTab(); if (ev.title) { this.tab().t = ev.title; this.redraw(); } break;
        case 'closeTab': w.closeTab(T.id); break;
        case 'split': this.command(ev.dir === 'down' ? 'splitDown' : 'splitRight'); break;
        case 'palette': this.palette.show(ev.page || 'root', { focus: !!ev.focus }); break;
        case 'closePalette': this.palette.hide(); break;
        case 'theme': this.set({ 'appearance.theme': ev.name }); break;
        case 'set': this.set(ev.patch || {}); break;
        case 'cmd': w.set({ cmd: ev.on !== false }); break;
        case 'ports': { this.termOf(T.id).ports = ev.ports || []; this.redraw(); break; }
        case 'command': this.command(ev.name); break;
        case 'appsCard': BM.appsCard.scene(ev.scene || 'ask', this); break;
        case 'serverSetup': BM.serverSetup.scene(ev, this, T); break;
        case 'upload': BM.uploadCard.scene(ev, this, T); break;
        // the playground's colour fields: roles over the current theme; null goes back to it
        case 'theme-roles': if (ev.roles) this.useTheme(BM.theme.edited(this.themeName(), ev.roles)); else this.useTheme(null); break;
      }
      this.fire('event', ev);
    }

    // Types `text` into the dock of a tab's focused pane, a letter at a time.
    typeInto(t, text, speed) {
      const term = this.termOf(t.id);
      if (term.kind !== 'shell') return Promise.resolve();
      term.input = term.input || { text: '' };
      const letters = Array.from(text || '');
      return new Promise(done => {
        const step = () => {
          if (!letters.length) return done();
          term.input.text += letters.shift();
          term.input.caret = null;
          term.input.typed = Date.now();
          this.redraw();
          this.later(step, speed || 55 + Math.random() * 45);
        };
        step();
      });
    }
    // Runs the dock's line (or `cmd`): it goes up as a block that runs, prints, and ends.
    run(t, ev) {
      const term = this.termOf(t.id);
      if (term.kind !== 'shell') return Promise.resolve();
      const cmd = (ev.cmd || (term.input && term.input.text) || '').trim();
      term.input = { text: '' };
      term.selection = null;
      term.scroll = 0;
      if (cmd === 'clear') { term.blocks = []; this.redraw(); return Promise.resolve(); }
      const known = BM.term.RECIPES[cmd];
      // A command the mock does not know does what a shell does with one, unless the event says otherwise.
      const simple = { pwd: [term.path || BM.term.HOME], whoami: [BM.term.identity().user] }[cmd] || (/^echo( |$)/.test(cmd) ? [cmd.slice(5)] : null);
      const asleep = /^sleep (\d+(?:\.\d+)?)$/.exec(cmd); // the plainest way to see a command run
      const unknown = !known && !simple && !asleep && !ev.out && ev.exit == null && ev.ms == null;
      const r = known || (asleep ? { out: [], ms: +asleep[1] * 1000 } : {});
      const out = (ev.out || r.out || simple || (unknown ? [[[`zsh: command not found: ${cmd.split(' ')[0]}`, 'fg']]] : [])).slice();
      const ms = ev.ms != null ? ev.ms : r.ms != null ? r.ms : unknown || simple ? 10 : 600;
      const exit = ev.exit != null ? ev.exit : unknown ? 127 : r.state === 'error' ? 1 : 0;
      const b = { cmd, state: 'running', started: Date.now(), out: [] };
      // what a short command prints comes in one read, with its prompt row: one slide, as `ls` does
      if (ms <= 150 && !r.alt && !r.raw) b.out = out.splice(0);
      term.blocks.push(b);
      term.busy = true;
      // The dock keeps the caret (HANDOVER_HOLD): a command shorter than that never moves it. The constant is
      // 150 ms from the command's mark; in the real window's frames the caret leaves 290 ms after the prompt row
      // (the hold's clock is armed only when the slide has settled).
      term.caretHold = Date.now() + 290;
      this.later(() => this.redraw(), 300);
      const pane = this.pane(t.id);
      if (r.ic) { pane.icWas = pane.ic; pane.ic = r.ic; }
      // what the keyboard reaches now, until the program ends (leave)
      if (r.alt) { term.alt = Object.assign({ block: b, pane }, r.alt); this.redraw(); return Promise.resolve(); }
      if (r.raw) { b.out = out.slice(); term.raw = Object.assign({ line: '', block: b, pane }, r.raw); this.redraw(); return Promise.resolve(); }
      this.redraw();
      return new Promise(done => {
        const each = Math.max(30, ms / Math.max(1, out.length + 1));
        const next = () => {
          if (b.state !== 'running') return done(); // ⌃C ended it
          if (out.length) { b.out.push(out.shift()); this.redraw(); return this.later(next, each); }
          if (r.state === 'running' && ev.ms == null) return done(); // a server: it keeps running
          const left = b.started + ms - Date.now();
          if (left > 0) return this.later(next, left);
          b.state = exit ? 'error' : 'success';
          b.ms = Date.now() - b.started;
          term.busy = false;
          this.redraw();
          done();
        };
        this.later(next, Math.min(each, 300));
      });
    }
    // A program that held the keyboard or the screen ends: the shell's prompt and the dock come back.
    leave(term, code) {
      const held = term.alt || term.raw;
      const running = (term.blocks || []).filter(x => x.state === 'running').pop();
      const b = (held && held.block) || running;
      if (b) { b.state = code ? 'error' : 'success'; b.ms = Date.now() - b.started; }
      if (held && held.pane && held.pane.icWas) { held.pane.ic = held.pane.icWas; held.pane.icWas = null; }
      term.alt = null;
      term.raw = null;
      term.busy = false;
      this.redraw();
    }

    // ── scripts ──
    // [{ wait: ms } | event, …]; each event waits for what it starts (typing, a run) to finish.
    async play(script, opts) {
      const id = (this.playing = (this.playing || 0) + 1);
      do {
        for (const step of script) {
          if (this.playing !== id) return;
          if (step.wait) await new Promise(r => this.later(r, step.wait));
          else await this.emit(step);
        }
      } while (opts && opts.loop && this.playing === id);
    }
    stop() { this.playing = (this.playing || 0) + 1; for (const t of this.timers) clearTimeout(t); this.timers.clear(); }
    later(fn, ms) { const t = setTimeout(() => { this.timers.delete(t); fn(); }, ms); this.timers.add(t); return t; }

    // a running block's time and Activity's ages move on
    clock() { if (this.win.tabs.some(t => this.win.panesList(t).some(p => p.term && p.term.blocks && p.term.blocks.some(b => b.state === 'running')) || (t.agents || []).some(a => a.st === 'working'))) this.redraw(); }

    // ── keys: the app's own where the browser lets them through ──
    listenKeys() {
      this.onKey = e => {
        if (!this.frame.isConnected || e.defaultPrevented) return;
        const k = e.key.toLowerCase(), cmd = e.metaKey, sh = e.shiftKey, ctl = e.ctrlKey;
        const inField = /input|textarea|select/i.test((e.target && e.target.tagName) || '') && !this.palette.el?.contains(e.target);
        if (inField) return;
        if (e.key === 'Meta' && !this.win.o.cmd) { this.win.set({ cmd: true }); return; }
        let act = null;
        if (cmd && !sh && !ctl && e.key === ',') act = () => this.command('openSettings');
        else if (cmd && sh && k === 'p') act = () => this.palette.open ? this.palette.hide() : this.palette.show('root', { focus: true });
        else if (cmd && !sh && k === 'p') act = () => this.palette.show('tabs', { focus: true });
        else if (cmd && ctl && k === 's') act = () => this.command('toggleSidebar');
        else if (cmd && sh && k === 'a') act = () => this.command('toggleActivity');
        else if (cmd && !sh && /^[1-9]$/.test(e.key)) act = () => this.win.reach(+e.key);
        else if (cmd && !sh && (e.key === ']' || e.code === 'BracketRight')) act = () => this.win.nextSplit();
        else if (cmd && !sh && k === 'd') act = () => this.command('splitRight');
        else if (cmd && sh && k === 'd') act = () => this.command('splitDown');
        else if (cmd && !sh && k === 't') act = () => this.command('newTab');
        else if (cmd && !sh && (e.key === '[' || e.code === 'BracketLeft')) act = () => this.command('prevSplit');
        else if (cmd && !sh && k === 'f') act = () => this.find();
        else if (cmd && k === 'g') act = () => this.findStep(sh ? 1 : -1);
        else if (cmd && !sh && k === 'e') act = () => this.useSelection();
        else if (cmd && sh && (e.key === '\\' || e.key === '|' || e.key === ';' || e.code === 'Backslash')) act = () => this.command('showAllTabs');
        else if (cmd && ctl && e.key === '=') act = () => this.command('equalize');
        else if (cmd && !sh && k === 'k') act = () => this.command('clear');
        else if (!cmd && !ctl && !e.altKey) act = this.typing(e);
        else if (ctl && !cmd && (k === 'c' || k === 'd')) act = this.interrupt(k);
        if (act) { e.preventDefault(); act(); }
      };
      this.offKey = e => { if (e.key === 'Meta' && this.win.o.cmd) this.win.set({ cmd: false }); };
      addEventListener('keydown', this.onKey);
      addEventListener('keyup', this.offKey);
      addEventListener('blur', () => { if (this.win.o.cmd) this.win.set({ cmd: false }); });
    }

    // ⌃C and ⌃D: out of a view, a REPL or a command, each as it takes them.
    interrupt(k) {
      const w = this.win, t = this.tab(), i = w.paneFocusOf(t), term = this.termOf();
      if (w.paneOf(t, i).view) return k === 'c' ? () => w.quitView(t, i) : null;
      if (term.kind !== 'shell') return null;
      if (term.raw) return k === 'd' ? () => this.leave(term, 0) : () => { term.raw.block.out.push([[term.raw.prompt + term.raw.line, 'fg']], [['KeyboardInterrupt', 'fg']]); term.raw.line = ''; this.redraw(); };
      if (term.busy && !term.alt && k === 'c') return () => this.leave(term, 130);
      return null;
    }
    // A key with no modifier: Esc closes what stands open; on a shell at its prompt the rest is the dock's
    // line, edited in place, ⏎ running it.
    typing(e) {
      if (this.palette.open || (this.overview && this.overview.open)) return null;
      const term = this.termOf();
      if (e.key === 'Escape') {
        if (term.search && term.search.open) return () => { BM.Search.close(term); this.redraw(); };
        if (term.selection) return () => { term.selection = null; this.redraw(); };
        return null;
      }
      // the keyboard is the program's: a full-screen one leaves by its key, a REPL edits its own line
      if (term.alt) return e.key === 'q' || e.key === ':' ? () => this.leave(term, 0) : null;
      if (term.raw) {
        const raw = term.raw;
        if (e.key.length === 1) return () => { raw.line += e.key; this.redraw(); };
        if (e.key === 'Backspace') return () => { raw.line = raw.line.slice(0, -1); this.redraw(); };
        if (e.key === 'Enter') return () => { raw.block.out.push([[raw.prompt + raw.line, 'fg']]); raw.line = ''; this.redraw(); };
        return null;
      }
      if (term.kind !== 'shell' || term.busy || term.remote) return null;
      // pressing a key ends the dock's arrival at once
      if (term.arrive) BM.Arrival.end(term);
      const input = term.input || (term.input = { text: '' });
      const letters = Array.from(input.text);
      const at = input.caret != null ? input.caret : letters.length;
      const put = (list, caret, extra) => () => {
        term.selection = null;
        term.scroll = 0;
        term.blinkFrom = null;
        Object.assign(input, { text: list.join(''), caret: caret >= list.length ? null : caret, typed: null, erased: null }, extra);
        this.redraw();
      };
      if (e.key.length === 1 && !e.metaKey) { const next = letters.slice(); next.splice(at, 0, e.key); return put(next, at + 1, { typed: Date.now() }); }
      if (e.key === 'Backspace' && at > 0) {
        const next = letters.slice(), ch = next.splice(at - 1, 1)[0];
        const cols = BM.Pane.placeOf ? BM.Pane.placeOf(next.slice(0, at - 1).join('')) : 2 + at - 1;
        return put(next, at - 1, { erased: { ch, row: 0, col: cols, at: Date.now() } });
      }
      if (e.key === 'ArrowLeft') return put(letters, Math.max(0, at - 1));
      if (e.key === 'ArrowRight') return put(letters, Math.min(letters.length, at + 1));
      if (e.key === 'Home') return put(letters, 0);
      if (e.key === 'End') return put(letters, letters.length);
      if (e.key === 'Enter' && input.text.trim()) return () => { term.scroll = 0; this.run(this.tab(), {}); };
      return null;
    }

    // ── a page that holds this one in an iframe drives it with messages:
    //    iframe.contentWindow.postMessage({ bateriMock: { type: 'agent', … } }, '*')
    //    or { bateriMock: { play: [ … ] } }, { bateriMock: { set: { … } } }, { bateriMock: { kit: true } }
    listenMessages() {
      addEventListener('message', e => {
        const m = e.data && e.data.bateriMock;
        if (!m) return;
        if (m.play) this.play(m.play, m);
        else if (m.set) this.set(m.set);
        else if (m.stop) this.stop();
        else if (m.kit != null) this.fire('kit', !!m.kit);
        else this.emit(m);
      });
    }

    destroy() { this.stop(); clearInterval(this.tick); removeEventListener('keydown', this.onKey); removeEventListener('keyup', this.offKey); this.frame.remove(); }
  }

  BM.Mock = Mock;
  BM.create = (host, opts) => new Mock(host, opts);
})();
