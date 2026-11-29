// The Settings window: one data table of every key the window shows, drawn as settings_window.rs draws it
// (pages.rs for the rows, look.rs for the colours). The Apps page is in apps.js, the Keyboard table in keyboard.js.
// Comments in English like the rest of bateri/.
(() => {
  'use strict';
  const BS = globalThis.BS;
  const THEMES = globalThis.BM.THEMES;

  // ---------- dom ----------
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    }
    return el;
  }
  const svg = (inner, vb = '0 0 16 16') => h('span', { html: `<svg viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>` }).firstChild;

  // ---------- fonts (set 091: eight families and the symbol font ship inside the app) ----------
  for (const f of BS.FONT_FILES) document.fonts.add(new FontFace(f.family, `url(${f.src})`, { weight: f.weight }));
  const BUNDLED = ['Cascadia Code', 'Fira Code', 'Geist Mono', 'IBM Plex Mono', 'JetBrains Mono', 'Maple Mono', 'Monaspace Neon', 'Obel Mono'];
  const LOCAL = ['Andale Mono', 'Courier New', 'Menlo', 'Monaco', 'PT Mono', 'SF Mono'];
  const DEFAULT_FAMILY = 'JetBrains Mono';
  const NOT_MONO = ['Helvetica', 'Avenir Next'];

  // ---------- defaults: the template's values (docs/SETTINGS.md) ----------
  const DEF = {
    'terminal.confirm_close': 'running', 'terminal.restore_windows': 'all', 'terminal.keep_running': 'crash',
    'terminal.scrollback': 10000, 'clipboard.osc52': true,
    'appearance.theme': 'system', 'appearance.light_theme': 'bateri-light', 'appearance.dark_theme': 'bateri',
    'appearance.minimum_contrast': 3, 'terminal.scrollbar': 'system', 'appearance.content_edge': 'fade',
    'appearance.resize_in_steps': false,
    'font.family': null, 'font.size': 13, 'font.line_height': 1.0, 'font.letter_spacing': 1.0, 'font.smoothing': false,
    'terminal.cursor': 'block', 'terminal.cursor_blink': 'off', 'terminal.cursor_blink_interval': 0.5,
    'terminal.cursor_radius': 0.1, 'terminal.cursor_glow': 1.0, 'terminal.cursor_unfocused': 'hollow',
    'motion.reduce_motion': 'system', 'motion.cursor_motion': 'spring', 'motion.keypress': 'fade', 'motion.erase': 'recede',
    'motion.dock_arrival': 'ripple', 'motion.smooth_scroll': true, 'motion.scroll_bounce': 'off',
    'appearance.tab_position': 'top', 'appearance.tab_icons': true, 'appearance.tab_icon_colors': 'theme',
    'appearance.tab_running': 'tail', 'appearance.tab_details': 'smart', 'appearance.split_style': 'cards',
    'appearance.dim_unfocused_splits': false, 'appearance.focus_frame': false, 'appearance.minimized_panes': 'strip',
    'shell.integration': 'auto', 'shell.ports': true, 'shell.python_env': true, 'shell.node_version': true, 'commands.level': 'own',
    'remote.integration': true, 'remote.stats': 'alerts', 'remote.stats_interval': 3,
    'remote.preview_max_size': '100 MB', 'remote.preview_read_only': true, 'remote.preview_dir': '~/Library/Caches/bateri/Previews',
    'remote.preview_keep': '7d', 'remote.preview_limit': '2 GB',
    'remote.download_dir': '~/Downloads', 'remote.download_conflict': 'ask', 'remote.download_notify': true,
    'agents.claude_integration': true,
  };
  const fresh = () => ({
    v: { ...DEF },
    feats: {},            // [font.features."Family"] tag = bool
    page: 'general', search: '', chrome: 'light', kb: { filter: 'all', q: '' },
    lock: null, writeError: null, diag: {}, allAlternates: false, systemReduce: false, flash: null, scenario: null,
  });
  let S = fresh();
  // Inside index.html: the bar is the page's, and a change goes to the terminal window beside it.
  const EMBED = new URLSearchParams(location.hash.slice(1)).get('embed') === '1';
  document.documentElement.toggleAttribute('data-embed', EMBED);
  let shared = new Set();    // the keys the window beside this one has
  const toWindow = (k, v) => k === 'motion.reduce_motion' ? v === 'on' : k === 'font.family' ? (v || '') : v;
  function tell(k, v) { if (EMBED && shared.has(k)) parent.postMessage({ bateriSettingsSet: { [k]: toWindow(k, v) } }, '*'); }
  const val = k => S.v[k];

  // ---------- theme ----------
  const themeOf = name => THEMES.find(t => t.name === name) || THEMES[0];
  const nowTheme = () => {
    const t = val('appearance.theme');
    if (t === 'system') return themeOf(S.chrome === 'dark' ? val('appearance.dark_theme') : val('appearance.light_theme'));
    return themeOf(t);
  };
  const swatch = t => h('span', { class: 'sw' }, [t.background, t.ansi[1], t.ansi[2], t.ansi[4]].map(c => h('i', { style: { background: c } })));
  // The window is drawn in the terminal's own language (look.rs): the sidebar on the band, a page on the
  // ground, a group on the theme's background, a choice in the accent. What AppKit draws itself (a pop-up, a
  // field, a stepper) follows the theme's light or dark.
  function windowVars(t) {
    const d = t.derived, on = ratio(t.background, t.accent) >= ratio(t.foreground, t.accent) ? t.background : t.foreground;
    const a = (c, x) => `color-mix(in srgb, ${c} ${x * 100}%, transparent)`;
    const ctl = t.dark
      ? { '--w-ctl': '#3b3b3f', '--w-ctl-edge': 'rgba(255,255,255,.12)', '--w-ctl-hover': '#46464a', '--w-switch-off': 'rgba(255,255,255,.2)' }
      : { '--w-ctl': '#ffffff', '--w-ctl-edge': 'rgba(0,0,0,.16)', '--w-ctl-hover': '#f3f3f5', '--w-switch-off': 'rgba(0,0,0,.16)' };
    return { ...ctl, '--w-bg': d.ground, '--w-side': d.band, '--w-ink': t.foreground, '--w-dim': t.dim, '--w-quiet': d.quiet,
      '--w-group': t.background, '--w-line': d.separator, '--w-edge': d.separator, '--w-face': a(t.foreground, .08), '--w-tile': d.raised2, '--w-glyph': t.foreground,
      '--w-field': d.raised2, '--w-accent': t.accent, '--w-accent-ink': on, '--w-warn': t.warning, '--w-warn-bg': a(t.warning, .16), '--w-bad': t.error, '--w-bad-bg': a(t.error, .16), '--w-ok': t.success };
  }

  // WCAG contrast, and the minimum_contrast rule: move the text toward the foreground side until it reads.
  const lum = hex => {
    const n = parseInt(hex.slice(1), 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; });
    return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
  };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const mix = (a, b, t) => { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16); const ch = s => Math.round(((p >> s & 255) * (1 - t)) + ((q >> s & 255) * t)); return '#' + [16, 8, 0].map(s => ch(s).toString(16).padStart(2, '0')).join(''); };
  const readable = (fg, bg, want) => {
    if (want <= 1 || ratio(fg, bg) >= want) return fg;
    const toward = lum(bg) < .3 ? '#ffffff' : '#000000';
    let lo = 0, hi = 1;
    for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (ratio(mix(fg, toward, m), bg) >= want) hi = m; else lo = m; }
    return mix(fg, toward, hi);
  };

  // ---------- font resolution (the chain: rules::open_chain, app_fonts::open_default) ----------
  function fontState() {
    const asked = val('font.family');
    if (!asked) return { asked, family: DEFAULT_FAMILY, issue: null };
    const known = [...BUNDLED, ...LOCAL].find(f => f.toLowerCase() === asked.toLowerCase());
    if (known) return { asked, family: known, issue: null };
    if (NOT_MONO.includes(asked)) return { asked, family: DEFAULT_FAMILY, issue: 'mono' };
    return { asked, family: DEFAULT_FAMILY, issue: 'missing' };
  }
  const stripName = n => n && n.replace(/^(SS|CV)\d+:\s*/i, '');
  // The selected font's options in bateri's order (font_options.rs): Ligatures, Hide Secrets,
  // Slashed Zero, then the font's own sets and variants under its own names.
  function fontOptions(family) {
    const info = BS.FONT_FEATURES[family];
    if (!info) return { named: [], alternates: [] };
    const named = [];
    if (info.liga) named.push({ id: 'ligatures', tags: ['calt', 'liga'], title: 'Ligatures', sample: ['->', '!=', '==='] });
    const mask = info.features.find(([, n]) => n === 'Mask secrets');
    if (mask) named.push({ id: 'secrets', tags: [mask[0]], title: 'Hide Secrets', sample: null });
    if (info.features.some(([t]) => t === 'zero')) named.push({ id: 'zero', tags: ['zero'], title: 'Slashed Zero', sample: ['0'] });
    const alternates = info.features
      .filter(([t, n]) => t !== 'zero' && n !== 'Mask secrets')
      .map(([tag, name, chars]) => ({ id: tag, tags: [tag], title: stripName(name) || tag, named: !!name, chars: pickChars(chars) }));
    return { named, alternates };
  }
  // The letters a tile shows: up to three plain ASCII ones; else the first other one.
  const pickChars = chars => {
    const all = [...chars], ascii = all.filter(c => c > ' ' && c <= '~');
    return ascii.length ? ascii.slice(0, 3).join('') : all.slice(0, 1).join('');
  };
  const featOn = (family, opt) => {
    const f = S.feats[family] || {};
    if (opt.id === 'ligatures') return f.calt !== false && f.liga !== false;
    return opt.tags.every(t => f[t] === true);
  };
  function setFeat(family, opt, on) {
    const f = S.feats[family] = { ...(S.feats[family] || {}) };
    if (opt.id === 'ligatures') { if (on) { delete f.calt; delete f.liga; } else { f.calt = false; f.liga = false; } }
    else for (const t of opt.tags) { if (on) f[t] = true; else delete f[t]; }
  }
  const featureCss = (family, extra) => {
    const f = { ...(S.feats[family] || {}), ...(extra || {}) };
    const parts = Object.entries(f).map(([t, on]) => `"${t}" ${on ? 1 : 0}`);
    return parts.length ? parts.join(', ') : 'normal';
  };
  const stack = fam => `"${fam}", "Symbols Nerd Font Mono", ui-monospace, monospace`;
  const missingFeats = family => {
    const have = new Set((BS.FONT_FEATURES[family]?.features || []).map(([t]) => t).concat(BS.FONT_FEATURES[family]?.liga ? ['calt', 'liga'] : []));
    return Object.keys(S.feats[family] || {}).filter(t => !have.has(t));
  };

  // ---------- choices ----------
  const RESTORE = [['all', 'Windows and scrollback'], ['layout', 'Windows only'], ['off', 'Nothing']];
  const KEEP = [['update', 'Only during updates'], ['crash', 'Also after a crash'], ['quit', 'Also after quitting']];
  const CONFIRM = [['never', 'Never'], ['running', 'Only when a program is running'], ['always', 'Always']];
  const SCROLLBAR = [['system', 'Follow System Settings'], ['auto', 'When scrolling'], ['always', 'Always'], ['never', 'Never']];
  const CONTRAST = [[1, 'Off'], [3, 'Standard (3:1)'], [4.5, 'Strong (4.5:1)'], [7, 'Strongest (7:1)']];
  const BLINK = [['auto', 'Follow program'], ['on', 'On'], ['off', 'Off']];
  const MOTION_RM = [['system', 'Match System'], ['on', 'On'], ['off', 'Off']];
  const CURSOR_MOTION = [['spring', 'Spring'], ['ease', 'Ease'], ['snap', 'Snap']];
  const KEYPRESS = ['off', 'fade', 'rise', 'pop', 'extrude', 'heat', 'echo', 'drop', 'ink', 'squeeze'].map(k => [k, k[0].toUpperCase() + k.slice(1)]);
  const ERASE = ['off', 'iris', 'undertow', 'echo', 'bleed', 'unravel', 'recede', 'sublime', 'shatter'].map(k => [k, k[0].toUpperCase() + k.slice(1)]);
  const ARRIVAL = [['off', 'Off'], ['type', 'Type'], ['dust', 'Dust'], ['ripple', 'Ripple']];
  const TAB_DETAILS = [['off', 'Off'], ['smart', 'Smart'], ['always', 'Always']];
  const ICON_COLORS = [['theme', 'Theme'], ['brand', 'Brand']];
  const SHELL = [['auto', 'Auto'], ['blocks', 'Blocks only'], ['off', 'Off']];
  const LEVEL = [['off', 'Off'], ['own', 'Own panes'], ['screen', 'Whole screen'], ['full', 'Everything']];
  const STATS = [['sparkline', 'Sparkline'], ['numbers', 'Numbers'], ['alerts', 'Alerts only'], ['off', 'Off']];
  const SIZES = ['10 MB', '50 MB', '100 MB', '500 MB', '1 GB', '5 GB'].map(x => [x, x]);
  const LIMITS = ['500 MB', '1 GB', '2 GB', '5 GB', '10 GB', '20 GB'].map(x => [x, x]);
  const KEEPP = [['launch', 'Until next launch'], ['1d', '1 day'], ['7d', '7 days'], ['30d', '30 days']];
  const CONFLICT = [['ask', 'Ask'], ['keep_both', 'Keep both'], ['replace', 'Replace']];
  const title = (opts, v) => (opts.find(([x]) => x === v) || [, String(v)])[1];

  // ---------- reduce motion: motion_override, as the window applies it ----------
  const reduceOn = () => val('motion.reduce_motion') === 'on' || (val('motion.reduce_motion') === 'system' && S.systemReduce);
  const snap = () => val('motion.cursor_motion') === 'snap';
  function motionOverride(k) {
    if (['motion.keypress', 'motion.erase', 'motion.dock_arrival'].includes(k) && snap()) return { off: true, note: 'Off while Cursor motion is Snap.' };
    if (k === 'motion.smooth_scroll' && snap()) return { off: true, note: 'Line by line while Cursor motion is Snap.' };
    if (k === 'motion.erase' && reduceOn()) return { off: true, note: 'Off while Reduce motion is on.' };
    if (k === 'motion.smooth_scroll' && reduceOn()) return { off: true, note: 'Line by line while Reduce motion is on.' };
    if (k === 'motion.scroll_bounce' && reduceOn()) return { off: true, note: 'Stops at the ends while Reduce motion is on.' };
    if (k === 'motion.keypress' && reduceOn() && val(k) !== 'off') return { off: false, note: 'Letters only fade in while Reduce motion is on.' };
    if (k === 'motion.dock_arrival' && reduceOn() && val(k) !== 'off') return { off: false, note: 'Fades in while Reduce motion is on.' };
    return null;
  }

  // ---------- pictures for segmented choices ----------
  const picBox = (inner, bg) => h('span', { class: 'pic', style: { background: bg || 'var(--w-bg)' }, html: `<svg viewBox="0 0 70 46" width="70" height="46">${inner}</svg>` });
  const T = () => nowTheme();
  const pics = {
    tabTop: () => { const t = T(); return picBox(`<rect x="0" y="0" width="70" height="12" fill="${t.derived.band}"/><rect x="5" y="3" width="18" height="6" rx="3" fill="${t.derived.raised2}" stroke="${t.dim}" stroke-width=".6"/><rect x="26" y="3" width="16" height="6" rx="3" fill="none" stroke="${t.derived.separator}" stroke-width=".6"/><rect x="5" y="16" width="60" height="26" rx="4" fill="${t.background}"/>`, t.derived.ground); },
    tabSide: () => { const t = T(); return picBox(`<rect x="0" y="0" width="20" height="46" fill="${t.derived.band}"/><rect x="3" y="5" width="14" height="5" rx="2.5" fill="${t.derived.raised2}" stroke="${t.dim}" stroke-width=".6"/><rect x="3" y="13" width="14" height="5" rx="2.5" fill="none" stroke="${t.derived.separator}" stroke-width=".6"/><rect x="24" y="4" width="42" height="38" rx="4" fill="${t.background}"/>`, t.derived.ground); },
    cards: () => { const t = T(); return picBox(`<rect x="4" y="4" width="29" height="38" rx="5" fill="${t.background}"/><rect x="37" y="4" width="29" height="38" rx="5" fill="${t.background}"/>`, t.derived.ground); },
    lines: () => { const t = T(); return picBox(`<rect x="0" y="0" width="70" height="46" fill="${t.background}"/><line x1="35" y1="0" x2="35" y2="46" stroke="${t.derived.separator}" stroke-width="1"/>`, t.background); },
    edge: kind => { const t = T(); const lines = [14, 20, 26, 32, 38].map((y, i) => `<rect x="6" y="${y}" width="${[44, 52, 30, 48, 38][i]}" height="3" rx="1.5" fill="${t.foreground}" opacity="${kind === 'fade' && i === 0 ? .25 : 1}"/>`).join('');
      const bar = `<rect x="0" y="0" width="70" height="11" fill="${t.derived.band}"/>`;
      const extra = kind === 'line' ? `<line x1="0" y1="11.5" x2="70" y2="11.5" stroke="${t.derived.separator}"/>` : kind === 'cut' ? `<rect x="6" y="9" width="40" height="3" rx="0" fill="${t.foreground}"/>` : '';
      return picBox(`<rect width="70" height="46" fill="${t.background}"/>${lines}${extra}${bar}`, t.background); },
    shape: kind => { const t = T(); const cur = kind === 'block' ? `<rect x="38" y="15" width="11" height="17" rx="1.6" fill="${t.cursor}"/>` : kind === 'underline' ? `<rect x="38" y="30" width="11" height="2.4" rx="1" fill="${t.cursor}"/>` : `<rect x="38" y="15" width="2.2" height="17" rx="1" fill="${t.cursor}"/>`;
      return picBox(`<rect width="70" height="46" fill="${t.background}"/><text x="14" y="29" font-family="Menlo" font-size="13" fill="${t.foreground}">ls</text>${cur}`, t.background); },
    unfocused: kind => { const t = T(); const cur = kind === 'hollow' ? `<rect x="38.5" y="15.5" width="10" height="16" rx="1.6" fill="none" stroke="${t.cursor}" stroke-width="1.2"/>` : `<rect x="38" y="15" width="11" height="17" rx="1.6" fill="${t.cursor}"/>`;
      return picBox(`<rect width="70" height="46" fill="${t.background}"/><text x="14" y="29" font-family="Menlo" font-size="13" fill="${t.foreground}">ls</text>${cur}`, t.background); },
    running: kind => { const t = T(); const ring = runningRing(kind, t, 22, 18, 24, 14); return picBox(`<rect width="70" height="46" fill="${t.derived.band}"/>${ring}`, t.derived.band); },
  };
  // The running line round a tile (tab_running): tail goes round with a fading tail, tail_ring the same
  // over a faint ring, breathe fades the whole line in and out.
  function runningRing(kind, t, w, hgt, x, y) {
    const r = 6, p = 2.5, W = w + 2 * p, H = hgt + 2 * p, len = 2 * (W + H) - (8 - 2 * Math.PI) * (r + p);
    const rect = (extra) => `<rect x="${x - p}" y="${y - p}" width="${W}" height="${H}" rx="${r + p}" fill="none" stroke="${t.accent}" stroke-width="1.6" ${extra}/>`;
    const tile = `<rect x="${x}" y="${y}" width="${w}" height="${hgt}" rx="${r}" fill="${t.derived.raised2}"/><text x="${x + w / 2}" y="${y + hgt / 2 + 3.5}" text-anchor="middle" font-family="Menlo" font-size="10" fill="${t.dim}">❯</text>`;
    if (kind === 'breathe') return tile + rect(`class="breathe"`);
    const tail = rect(`stroke-dasharray="${len * .32} ${len * .68}" class="tail" style="--len:${len}px"`);
    return tile + (kind === 'tail_ring' ? rect(`opacity=".22"`) : '') + tail;
  }

  // ---------- page rows (the proposed window) ----------
  // A row: k (file key), label, type, opts, desc(fixed or fn of the value), off(fn → reason), hidden(fn), warn(fn).
  const keepNote = v => v === 'quit' ? 'Programs keep running after you quit; open bateri to return to them, ⌥⌘Q ends them. Restarting the computer ends them.' : 'Restarting the computer ends them.';
  const levelNote = v => ({
    off: 'The bateri command does nothing.',
    own: 'They see and change only this computer’s panes.',
    screen: 'They see and change every tab, group and window bateri has open.',
    full: 'They also start terminals on other machines and type into or read their panes. A server given this is trusted with your other machines too.',
  })[v];
  const themeOpts = (withSystem) => {
    const light = THEMES.filter(t => !t.dark), dark = THEMES.filter(t => t.dark);
    return [...(withSystem ? [['system', 'Match System'], '-'] : []), { hd: 'Light' }, ...light.map(t => [t.name, t.title, t]), '-', { hd: 'Dark' }, ...dark.map(t => [t.name, t.title, t])];
  };

  // ---------- the Agents page ----------
  // The brand tile of an agent: its mark in white on its colour (tab_bar::draw_mark).
  function claudeTile() {
    const m = BM.ICONS.claude;
    return h('span', { class: 'ag-tile', html: `<svg viewBox="${m.vb}" fill="#fff"><path d="${m.d}"/></svg>` });
  }
  // What the row will look like: the new line is marked.
  const agentPreview = () => h('div', { class: 'ag-preview', 'aria-hidden': 'true' },
    claudeTile(),
    h('div', { class: 'ag-lines' },
      h('div', { class: 'ag-name' }, 'Add rate limiting to the API'),
      h('div', { class: 'ag-reply' }, 'Added a per-key limiter and 12 tests. The Redis fallback is still missing.'),
      h('div', { class: 'ag-small' }, 'Idle · 2m 10s'),
      h('div', { class: 'ag-small' }, 'api · feat/rate-limit')));
  const agentAbout = () => h('div', { class: 'ag-about' },
    h('p', {}, 'When Claude Code finishes a turn, its reply appears in its row, right under its title. Sessions already running show it after a restart.'),
    agentPreview());
  // Where it shows: four sentences, a button to the setting that decides unless it shows in both places.
  function agentWhere() {
    const top = val('appearance.tab_position') === 'top', details = val('appearance.tab_details');
    const [text, button] = top ? ['Tabs are on top. It shows only with tabs in the side column.', true]
      : details === 'off' ? ['Details under a tab is Off, so it shows nowhere.', true]
      : details === 'always' ? ['Shows in Activity and in the tab list.', false]
      : ['Shows in Activity. To see it in the tab list too, set Details under a tab to Always.', true];
    return h('div', { class: 'row' },
      h('div', { class: 'l' }, h('span', { class: 'd ag-where' }, text)),
      button && h('div', { class: 'c' }, h('button', { class: 'btn', onclick: () => { S.page = 'tabs'; S.search = ''; S.flash = 'appearance.tab_details'; render(); setTimeout(() => { S.flash = null; }, 50); } }, 'Open Tabs and Panes')));
  }

  const PAGES = [
    { id: 'general', title: 'General', icon: '<circle cx="8" cy="8" r="2.2"/><path d="M8 1.8v1.6M8 12.6v1.6M1.8 8h1.6M12.6 8h1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M3.6 12.4l1.1-1.1M11.3 4.7l1.1-1.1"/>',
      groups: [
        { title: 'Quitting and reopening', rows: [
          { k: 'terminal.restore_windows', label: 'Reopen after quitting', type: 'popup', opts: RESTORE,
            desc: v => ({ all: 'Windows, tabs and splits come back with what each pane showed. Scrollback is saved as plain text on disk.', layout: 'Windows, tabs and splits come back. Nothing you saw is written to disk.', off: 'bateri opens with a new window and deletes what was saved.' })[v] },
          { k: 'terminal.keep_running', label: 'Keep programs running', type: 'popup', opts: KEEP, desc: keepNote },
          { k: 'terminal.confirm_close', label: 'Ask before closing', type: 'popup', opts: CONFIRM,
            desc: v => ({ running: 'Asks while a program other than the shell runs, and names it.', always: 'Asks even at an empty prompt.', never: null })[v] },
        ] },
        { title: 'Terminal', rows: [
          { k: 'terminal.scrollback', label: 'Scrollback', type: 'number', unit: 'lines', step: 1000, min: 0, max: 100000, w: 76 },
          { k: 'clipboard.osc52', label: 'Let programs copy to the clipboard', type: 'switch', desc: 'Also over ssh (OSC 52).' },
        ] },
      ] },
    { id: 'appearance', title: 'Appearance', icon: '<path d="M8 2a6 6 0 1 0 0 12c1 0 1.3-.8.9-1.5-.5-.8 0-1.7 1-1.7H12a2 2 0 0 0 2-2A6 6 0 0 0 8 2z"/><circle cx="5" cy="7" r=".7" fill="currentColor"/><circle cx="8" cy="5" r=".7" fill="currentColor"/><circle cx="11" cy="7" r=".7" fill="currentColor"/>',
      specimen: () => themeSpecimen(),
      groups: [
        { rows: [
          { k: 'appearance.theme', label: 'Theme', type: 'themes', desc: () => val('appearance.theme') === 'system' ? null : 'The same theme in light and dark.' },
          { k: 'appearance.light_theme', label: 'Light', type: 'gallery', shade: 'light', hidden: () => val('appearance.theme') !== 'system' },
          { k: 'appearance.dark_theme', label: 'Dark', type: 'gallery', shade: 'dark', hidden: () => val('appearance.theme') !== 'system' },
          { k: 'appearance.minimum_contrast', label: 'Minimum contrast', type: 'popup', opts: CONTRAST,
            desc: 'Text a program colors too close to its background is drawn darker or lighter until it reads.' },
        ] },
        { title: 'Window', rows: [
          { k: 'appearance.content_edge', label: 'Where text meets the tab bar', type: 'pics', opts: [['fade', 'Fade', () => pics.edge('fade')], ['line', 'Line', () => pics.edge('line')], ['cut', 'Cut', () => pics.edge('cut')]],
            desc: v => ({ fade: 'The line scrolling up thins out, so no letter is cut in half.', line: 'Text is cut under a thin line.', cut: 'Text is cut where the pane ends.' })[v], stackPics: true },
          { k: 'terminal.scrollbar', label: 'Scroll bar', type: 'popup', opts: SCROLLBAR,
            desc: v => v === 'system' ? 'Right now that is When scrolling, from System Settings › Appearance.' : null },
          { k: 'appearance.resize_in_steps', label: 'Resize a whole cell at a time', type: 'switch', desc: 'While you drag a window’s edge, so the text keeps the same margin on both sides.' },
        ] },
      ] },
    { id: 'font', title: 'Font', icon: '<path d="M2.5 13 6 3.5h.6L10 13M3.7 10h5.2M11 8.4c.4-.6 1-.9 1.7-.9 1 0 1.6.6 1.6 1.6V13m0-2.6c-.5 0-3.2-.1-3.2 1.4 0 .7.5 1.2 1.3 1.2.9 0 1.9-.6 1.9-1.6"/>',
      specimen: () => fontSpecimen(),
      groups: () => fontGroups() },
    { id: 'tabs', title: 'Tabs and Panes', icon: '<rect x="2" y="3" width="12" height="10" rx="2"/><path d="M2 6h12M8 6v7"/>',
      specimen: () => tabsSpecimen(),
      groups: [
        { title: 'Tabs', rows: [
          { k: 'appearance.tab_position', label: 'Tabs', type: 'pics', opts: [['top', 'Top', pics.tabTop], ['side', 'Side', pics.tabSide]],
            desc: v => v === 'side' ? 'A column down the left edge, tall as the window; the title row goes.' : 'A bar along the top of the window.' },
          { k: 'appearance.tab_icons', label: 'Program icons', type: 'switch', desc: v => v ? 'The program a tab runs, on a tile before its title.' : 'Only a small mark while a tab works, waits or has finished.' },
          { k: 'appearance.tab_icon_colors', label: 'Icon colors', type: 'seg', opts: ICON_COLORS, off: () => !val('appearance.tab_icons') && 'Program icons are off.',
            desc: v => v === 'brand' ? 'Programs with a colored brand (Claude, Gemini) keep it.' : 'Icons take the theme’s colors.' },
          { k: 'appearance.tab_running', label: 'While a command runs', type: 'pics', opts: [['tail', 'Tail', () => pics.running('tail')], ['tail_ring', 'Tail and ring', () => pics.running('tail_ring')], ['breathe', 'Breathe', () => pics.running('breathe')]], stackPics: true,
            desc: 'The line round the tab’s icon. Still while Reduce motion is on.' },
          { k: 'appearance.tab_details', label: 'Details under a tab', type: 'seg', opts: TAB_DETAILS, off: () => val('appearance.tab_position') === 'top' && 'Only in the side column.',
            desc: v => ({ off: null, smart: 'Where the program stands and what it asks, in Activity only.', always: 'Where the program stands and what it asks, under every tab.' })[v] },
        ] },
        { title: 'Split tabs', rows: [
          { k: 'appearance.split_style', label: 'Panes', type: 'pics', opts: [['cards', 'Cards', pics.cards], ['lines', 'Lines', pics.lines]],
            desc: v => v === 'lines' ? 'Panes touch, with one thin line between them.' : 'Each pane stands on the ground with a gap round it.' },
          { k: 'appearance.dim_unfocused_splits', label: 'Dim the other panes', type: 'switch' },
          { k: 'appearance.focus_frame', label: 'Frame the focused pane', type: 'switch', desc: 'A line in the theme’s accent.' },
          { k: 'appearance.minimized_panes', label: 'Minimized floating panes', type: 'seg', opts: [['strip', 'Strip'], ['top_right', 'Top right']],
            desc: v => v === 'strip' ? 'A row of capsules under the splits, which make room for it.' : 'Capsules at the tab’s top right corner, over the text.' },
        ] },
      ] },
    { id: 'cursor', title: 'Cursor', icon: '<path d="M6 2.5h4M6 13.5h4M8 2.5v11"/>',
      specimen: () => cursorSpecimen(),
      groups: [
        { rows: [
          { k: 'terminal.cursor', label: 'Shape', type: 'pics', opts: [['block', 'Block', () => pics.shape('block')], ['underline', 'Underline', () => pics.shape('underline')], ['beam', 'Beam', () => pics.shape('beam')]],
            desc: 'Programs like vim can change it while they run.', stackPics: true },
          { k: 'terminal.cursor_blink', label: 'Blink', type: 'popup', opts: BLINK,
            desc: v => ({ auto: 'Blinks until the running program asks it to stop.', on: 'Blinks whatever the program asks.', off: null })[v] },
          { k: 'terminal.cursor_blink_interval', label: 'Blink speed', type: 'slider', min: .05, max: 1.5, step: .05, read: v => `${v.toFixed(2)} s`, off: () => val('terminal.cursor_blink') === 'off' && 'Blink is Off.' },
          { k: 'terminal.cursor_radius', label: 'Corner radius', type: 'slider', min: 0, max: .5, step: .01, read: v => v.toFixed(2) },
          { k: 'terminal.cursor_glow', label: 'Glow', type: 'slider', min: 0, max: 3, step: .1, read: v => v ? v.toFixed(1) : 'Off' },
          { k: 'terminal.cursor_unfocused', label: 'In an inactive window', type: 'pics', opts: [['hollow', 'Hollow', () => pics.unfocused('hollow')], ['solid', 'Solid', () => pics.unfocused('solid')]] },
        ] },
      ] },
    { id: 'motion', title: 'Motion', icon: '<path d="M2 6h7.5a2 2 0 1 0-2-2M2 9.5h10a2 2 0 1 1-2 2M2 13h4"/>',
      // not in the app yet: set 092 phase 5 waits for a decision, so only its scenario shows it
      specimen: () => S.scenario === 'motion-sample' ? motionSpecimen() : null,
      groups: [
        { rows: [
          { k: 'motion.reduce_motion', label: 'Reduce motion', type: 'popup', opts: MOTION_RM,
            desc: v => v === 'system' ? (S.systemReduce ? 'On right now, from System Settings › Accessibility.' : 'Off right now, from System Settings › Accessibility.') : v === 'on' ? 'Animations become fades and instant jumps.' : null },
        ] },
        { title: 'At the prompt', rows: [
          { k: 'motion.keypress', label: 'A letter you type', type: 'popup', opts: KEYPRESS, replay: true },
          { k: 'motion.erase', label: 'A letter you delete', type: 'popup', opts: ERASE, replay: true },
          { k: 'motion.cursor_motion', label: 'Cursor', type: 'seg', opts: CURSOR_MOTION, replay: true,
            desc: v => ({ spring: 'Travels to its new place with a little give.', ease: 'Glides to its new place.', snap: 'Jumps. Typing and deleting effects are off too.' })[v] },
          { k: 'motion.dock_arrival', label: 'When a shell starts', type: 'popup', opts: ARRIVAL, replay: 'arrival' },
        ] },
        { title: 'Scrolling', rows: [
          { k: 'motion.smooth_scroll', label: 'Smooth scrolling', type: 'switch' },
          { k: 'motion.scroll_bounce', label: 'Bounce at the ends', type: 'switch', on: 'on', off2: 'off',
            desc: v => v === 'on' ? 'Lists in a program’s view spring back past their ends.' : 'Lists in a program’s view stop at their ends.' },
        ] },
      ] },
    { id: 'shell', title: 'Shell', icon: '<rect x="2" y="3" width="12" height="10" rx="2"/><path d="M4.8 6.5 6.8 8l-2 1.5M8.3 10h3"/>',
      specimen: () => val('shell.integration') === 'auto' ? null : shellSpecimen(),
      groups: [
        { rows: [
          { k: 'shell.integration', label: 'Shell integration', type: 'popup', opts: SHELL,
            desc: v => ({ auto: 'bateri draws the prompt and the line you type sits in the dock. New tabs only.', blocks: 'Commands become blocks; the prompt and the line stay your shell’s. New tabs only.', off: 'bateri sets nothing up in your shell. New tabs only.' })[v] },
        ] },
        { title: 'In the dock', aside: () => val('shell.integration') === 'auto' ? null : 'needs Shell integration: Auto', rows: [
          { k: 'shell.python_env', label: 'Python environment', type: 'switch', off: () => val('shell.integration') !== 'auto' && ' ', desc: 'As activate prints it.' },
          { k: 'shell.node_version', label: 'Node version', type: 'switch', off: () => val('shell.integration') !== 'auto' && ' ', desc: 'In the warning color when the project asks for another (.nvmrc).' },
          { k: 'shell.ports', label: 'Listening ports', type: 'switch', off: () => val('shell.integration') !== 'auto' && ' ', desc: 'Click to list them, ⌘-click to open one.' },
        ] },
        { title: 'bateri command', rows: [
          { k: 'commands.level', label: 'Programs on this computer may', type: 'popup', opts: [['off', 'Do nothing'], ['own', 'Use their own panes'], ['screen', 'Use the whole screen'], ['full', 'Use everything']], desc: levelNote },
        ] },
      ] },
    { id: 'keyboard', title: 'Keyboard', icon: '<rect x="1.5" y="4" width="13" height="8" rx="1.6"/><path d="M4 6.5h.01M6.5 6.5h.01M9 6.5h.01M11.5 6.5h.01M5 9.5h6"/>', keyboard: true },
    { id: 'remote', title: 'Servers', icon: '<circle cx="8" cy="8" r="6"/><path d="M2 8h12M8 2c1.8 1.7 2.6 3.7 2.6 6S9.8 12.3 8 14c-1.8-1.7-2.6-3.7-2.6-6S6.2 3.7 8 2z"/>', gapBefore: true,
      groups: [
        { title: 'Over ssh', rows: [
          { k: 'remote.integration', label: 'Set up shell integration on servers', type: 'switch', desc: 'Not on servers marked Production, unless the Shell menu turns it on.' },
          { k: 'remote.stats', label: 'Server load', type: 'popup', opts: STATS,
            desc: v => ({ sparkline: 'CPU and memory as a line and numbers, in the ssh bar.', numbers: 'CPU and memory as numbers, in the ssh bar.', alerts: 'Nothing until a value passes its threshold.', off: null })[v] },
          { k: 'remote.stats_interval', label: 'Sample every', type: 'number', unit: 'seconds', step: 1, min: 2, max: 60, off: () => val('remote.stats') === 'off' && 'Server load is Off.', desc: 'Pauses in hidden tabs and while idle.' },
        ] },
        { title: 'Previews', aside: '⌘-click a file name on a server', rows: [
          { k: 'remote.preview_max_size', label: 'Open without asking up to', type: 'popup', opts: SIZES },
          { k: 'remote.preview_read_only', label: 'Open read-only', type: 'switch', desc: 'A preview you change is kept, never cleaned up.' },
          { k: 'remote.preview_dir', label: 'Folder', type: 'folder', show: true },
          { k: 'remote.preview_keep', label: 'Keep previews', type: 'popup', opts: KEEPP },
          { k: 'remote.preview_limit', label: 'At most', type: 'popup', opts: LIMITS, desc: 'Oldest go first, when bateri starts.' },
          { k: 'usage', label: 'In use', type: 'usage' },
        ] },
        { title: 'Downloads', rows: [
          { k: 'remote.download_dir', label: 'Folder', type: 'folder' },
          { k: 'remote.download_conflict', label: 'If the name exists', type: 'popup', opts: CONFLICT },
          { k: 'remote.download_notify', label: 'Notify when done', type: 'switch', desc: 'Only while bateri is in the background.' },
        ] },
      ] },
    // One switch per approved agent: on, its last reply shows in its row (Claude Code's Stop hook,
    // carried by `bateri message`). Under the switch, what it does and an example of the row; under
    // that, where it shows now, which depends on Tab Position and Details under a tab. Nothing on the
    // page moves with the switch.
    { id: 'agents', title: 'Agents', icon: '<rect x="3" y="5.5" width="10" height="8" rx="2.4"/><path d="M8 5.5V3M6 9.5h.01M10 9.5h.01"/>',
      groups: [
        { rows: [
          { k: 'agents.claude_integration', label: 'Claude Code', type: 'switch', lead: claudeTile, desc: 'Show its last reply' },
          { custom: agentAbout },
          { custom: agentWhere },
        ] },
      ] },
    // The programs bateri follows (set 094, 095): a list written only by its own buttons, in apps.js.
    { id: 'apps', title: 'Apps', icon: '<rect x="2.2" y="2.2" width="4.6" height="4.6" rx="1.3"/><rect x="9.2" y="2.2" width="4.6" height="4.6" rx="1.3"/><rect x="2.2" y="9.2" width="4.6" height="4.6" rx="1.3"/><rect x="9.2" y="9.2" width="4.6" height="4.6" rx="1.3"/>', apps: true },
  ];
  const pageOf = id => PAGES.find(p => p.id === id);
  const groupsOf = p => typeof p.groups === 'function' ? p.groups() : (p.groups || []);
  const optsOf = row => typeof row.opts === 'function' ? row.opts() : row.opts;

  // ---------- font page groups ----------
  function fontGroups() {
    const fs = fontState();
    const { named, alternates } = fontOptions(fs.family);
    const fontWarn = fs.issue === 'missing' ? `“${fs.asked}” is not on this computer. Drawing with ${fs.family}.`
      : fs.issue === 'mono' ? `“${fs.asked}” is not monospaced. Drawing with ${fs.family}.` : null;
    const base = { rows: [
      { k: 'font.family', label: 'Font', type: 'font', warn: () => fontWarn },
      { k: 'font.size', label: 'Size', type: 'number', unit: 'pt', step: 1, min: 6, max: 72 },
      { k: 'font.line_height', label: 'Line height', type: 'number', unit: '×', step: .1, min: .8, max: 2, dec: 1 },
      { k: 'font.letter_spacing', label: 'Letter spacing', type: 'number', unit: '×', step: .05, min: .8, max: 1.5, dec: 2 },
      { k: 'font.smoothing', label: 'Bolder text', type: 'switch', desc: 'Thickens the strokes the way Terminal does.' },
    ] };
    const groups = [base];
    const missing = missingFeats(fs.family);
    if (named.length) groups.push({ title: `${fs.family} options`, rows: named.map(o => ({ k: `feat:${o.id}`, label: o.title, type: 'feature', opt: o,
      desc: o.id === 'secrets' ? 'The value of a line like API_KEY=… is drawn as dots. Copying gives the real text.' : o.id === 'ligatures' ? 'Pairs like -> and != are drawn as one sign.' : null })) });
    if (alternates.length) groups.push({ title: named.length ? 'Alternate letters' : `${fs.family} options`, aside: `${alternates.length}`, tiles: alternates });
    if (missing.length && groups.length > 1) groups[groups.length - 1].warn = `settings.toml asks ${fs.family} for ${missing.join(', ')}, which it does not have.`;
    return groups;
  }

  // ---------- specimens ----------
  function paneStyle(t, extra) {
    return { background: t.background, color: t.foreground, ...extra };
  }
  // A card of an example: a small bateri window, its title strip (TitleStrip, specimen.rs) over its picture.
  function specCard(t, caption, tag, focused, body) {
    const dots = focused === false ? [t.dim, t.dim, t.dim] : [t.error, t.warning, t.success];
    return h('div', { class: 'spec-card' },
      caption != null && h('div', { class: 'spec-strip', style: { background: t.derived.band, color: t.foreground } },
        h('span', { class: 'dots' }, dots.map(c => h('i', { style: { background: c } }))), caption, tag && h('span', { class: 'tag', style: { color: t.accent } }, tag)),
      body);
  }
  function themeSpecimen() {
    const sys = val('appearance.theme') === 'system';
    const want = val('appearance.minimum_contrast');
    const card = (t, tag) => {
      const faint = t.dark ? mix(t.background, t.foreground, .16) : mix(t.background, t.foreground, .2);
      return specCard(t, t.title, tag, true,
        h('div', { class: 'pane term', style: paneStyle(t, { font: `12px/1.5 ${stack('JetBrains Mono')}`, height: '112px' }) },
          h('div', {}, h('span', { style: { color: t.accent } }, ' ~/bateri '), h('span', { style: { color: t.ansi[5] } }, ' main '), h('span', { style: { color: t.success } }, '❯ '), 'git status'),
          h('div', {}, 'On branch ', h('b', {}, 'main')),
          h('div', { style: { color: t.success } }, '  modified:   settings.toml'),
          h('div', { style: { color: t.error } }, '  deleted:    old.rs'),
          h('div', { style: { color: readable(faint, t.background, want) } }, 'hint: a program’s faint text')));
    };
    if (!sys) return h('div', { class: 'specimen' }, card(themeOf(val('appearance.theme'))));
    const l = themeOf(val('appearance.light_theme')), d = themeOf(val('appearance.dark_theme'));
    return h('div', { class: 'specimen pair' }, card(l, S.chrome === 'light' && 'In use now'), card(d, S.chrome === 'dark' && 'In use now'));
  }
  function fontSpecimen() {
    const t = nowTheme(), fs = fontState();
    const sz = val('font.size'), lh = val('font.line_height'), ls = val('font.letter_spacing');
    const st = paneStyle(t, {
      fontFamily: stack(fs.family), fontSize: `${sz}px`, lineHeight: `${(1.32 * lh).toFixed(3)}`,
      letterSpacing: `${((ls - 1) * .6).toFixed(3)}em`, fontFeatureSettings: featureCss(fs.family),
      webkitFontSmoothing: val('font.smoothing') ? 'auto' : 'antialiased', padding: '14px 16px',
    });
    const c = (color, ...kids) => h('span', { style: { color } }, ...kids);
    return h('div', { class: 'specimen' },
      h('div', { class: 'pane term', style: st },
        h('div', {}, c(t.accent, ' ~/bateri '), c(t.ansi[5], ' main '), c(t.success, '❯ '), 'cargo build --release'),
        h('div', {}, c(t.ansi[4], 'fn'), ' ready(flag: &', c(t.ansi[4], 'str'), ') -> ', c(t.ansi[4], 'bool'), ' { flag != ', c(t.ansi[2], '"0O1lI"'), ' && n >= 3 }'),
        h('div', {}, c(t.ansi[6], 'OPENAI_API_KEY'), '=sk-proj-4f9a2c71e0b3d8'),
        h('div', {}, c(t.success, h('b', {}, '   Compiling')), ' bateri v0.24.1 ', h('i', {}, '(~/bateri)')),
        h('div', {}, c(t.success, h('b', {}, '    Finished')), ' release in 1.24s ', c(t.dim, '— $ * @ & % # {} [] ~'))));
  }
  function cursorSpecimen() {
    const t = nowTheme(), fs = fontState();
    const shape = val('terminal.cursor'), rad = val('terminal.cursor_radius'), glow = val('terminal.cursor_glow');
    const blink = val('terminal.cursor_blink') !== 'off', half = val('terminal.cursor_blink_interval');
    const caret = (unfocused) => {
      const hollow = unfocused && val('terminal.cursor_unfocused') === 'hollow';
      const base = { display: 'inline-block', verticalAlign: 'text-bottom', position: 'relative' };
      const cell = { width: '0.6em', height: '1.25em' };
      const r = `${(rad * 1.25).toFixed(3)}em`;
      let s;
      if (shape === 'block') s = { ...cell, borderRadius: r, background: hollow ? 'transparent' : t.cursor, boxShadow: hollow ? `inset 0 0 0 1.2px ${t.cursor}` : '' };
      else if (shape === 'underline') s = { width: '0.6em', height: '0.13em', borderRadius: '0.06em', background: t.cursor, marginBottom: '0.02em', opacity: hollow ? .5 : 1 };
      else s = { width: '0.12em', height: '1.25em', borderRadius: '0.06em', background: t.cursor, opacity: hollow ? .5 : 1 };
      if (glow > 0 && !hollow) s.boxShadow = `0 0 ${(4 * glow).toFixed(1)}px ${(1 * glow).toFixed(1)}px ${t.cursor}${Math.round(Math.min(1, .35 * glow) * 255).toString(16).padStart(2, '0')}`;
      const el = h('span', { style: { ...base, ...s } });
      if (blink && !unfocused) el.style.animation = `blink ${half * 2}s steps(1) infinite`;
      return el;
    };
    const line = (unf) => h('div', { class: 'pane term', style: paneStyle(t, { fontFamily: stack(fs.family), fontSize: `${val('font.size') + 2}px`, lineHeight: '1.6', fontFeatureSettings: featureCss(fs.family), opacity: unf ? .92 : 1 }) },
      h('span', { style: { color: t.success } }, '❯ '), 'cargo test', caret(unf));
    return h('div', { class: 'specimen pair' }, specCard(t, 'This window', null, true, line(false)), specCard(t, 'An inactive window', null, false, line(true)));
  }
  function tabsSpecimen() {
    const t = nowTheme(), d = t.derived;
    const side = val('appearance.tab_position') === 'side', icons = val('appearance.tab_icons');
    const brand = val('appearance.tab_icon_colors') === 'brand', details = val('appearance.tab_details') === 'always' && side;
    const cards = val('appearance.split_style') === 'cards';
    const tabs = [
      { t: 'zsh bateri', g: '❯', sel: true, where: '~/bateri · main' },
      { t: 'cargo test', g: '❯', run: true, where: '~/bateri · main' },
      { t: 'claude', g: '✻', brand: '#d97757', where: 'asks: Bash npm test' },
    ];
    const tileSvg = (tb) => {
      const color = brand && tb.brand ? tb.brand : t.dim;
      if (!icons) return h('span', { style: { width: '6px', height: '6px', borderRadius: '3px', background: tb.run ? t.accent : 'transparent', flex: 'none', margin: '0 4px' } });
      const ring = tb.run && !reduceOn() ? runningRing(val('appearance.tab_running'), t, 18, 14, 3, 3) : `<rect x="3" y="3" width="18" height="14" rx="5" fill="${d.raised2}"/><text x="12" y="13.5" text-anchor="middle" font-family="Menlo" font-size="10" fill="${color}">${tb.g}</text>`;
      return h('span', { html: `<svg width="24" height="20" viewBox="0 0 24 20" style="flex:none;display:block">${ring.replace('fill="' + t.dim + '">❯', `fill="${color}">${tb.g}`)}</svg>` }).firstChild;
    };
    const tabEl = tb => h('div', { style: { display: 'flex', alignItems: 'center', gap: '5px', height: details ? '34px' : '24px', padding: '0 8px 0 3px', borderRadius: '12px', cornerShape: 'superellipse(1.5)', background: tb.sel ? d.raised2 : 'transparent', color: tb.sel ? t.foreground : t.dim, font: '11.5px -apple-system, sans-serif', whiteSpace: 'nowrap', overflow: 'hidden' } },
      tileSvg(tb), h('span', { style: { display: 'flex', flexDirection: 'column', lineHeight: 1.2, minWidth: 0 } }, h('span', {}, tb.t), details && h('span', { style: { fontSize: '10px', color: t.dim } }, tb.where)));
    const paneBox = (focused) => h('div', { style: { flex: 1, position: 'relative', background: t.background, borderRadius: cards ? '9px' : '0', corner: 1, font: `11px/1.5 ${stack(fontState().family)}`, color: t.foreground, padding: '8px 10px', boxShadow: cards ? `0 0 0 .5px ${d.separator}` : 'none', outline: focused && val('appearance.focus_frame') ? `2px solid ${d.focus_frame}` : 'none', outlineOffset: cards ? '1px' : '-2px', overflow: 'hidden' } },
      h('div', {}, h('span', { style: { color: t.success } }, '❯ '), focused ? 'cargo test' : 'git log'),
      h('div', { style: { color: t.dim } }, focused ? 'running 24 tests' : 'a272cf9 Offer the font…'),
      !focused && val('appearance.dim_unfocused_splits') && h('div', { style: { position: 'absolute', inset: 0, background: t.background, opacity: .45 } }));
    const content = h('div', { style: { flex: 1, display: 'flex', gap: cards ? '6px' : '0', padding: cards ? '6px' : '0', background: cards ? d.ground : t.background, minWidth: 0 } },
      paneBox(true), !cards && h('div', { style: { width: '1px', background: d.separator } }), paneBox(false));
    const lights = h('span', { style: { display: 'flex', gap: '5px', flex: 'none', padding: '0 10px 0 4px' } }, ['#ff5f57', '#febc2e', '#28c840'].map(c => h('i', { style: { width: '8px', height: '8px', borderRadius: '50%', background: c, display: 'block' } })));
    const bar = side
      ? h('div', { style: { width: '150px', flex: 'none', background: d.band, padding: '9px 5px', display: 'flex', flexDirection: 'column', gap: '2px' } }, h('div', { style: { height: '16px', display: 'flex', alignItems: 'center', marginBottom: '4px' } }, lights), tabs.map(tabEl))
      : h('div', { style: { height: '30px', flex: 'none', background: d.band, display: 'flex', alignItems: 'center', gap: '3px', padding: '0 6px 0 8px' } }, lights, tabs.map(tabEl));
    return h('div', { class: 'specimen' },
      h('div', { class: 'pane', style: { padding: 0, height: '150px', display: 'flex', flexDirection: side ? 'row' : 'column', background: d.ground } }, bar, content));
  }
  function shellSpecimen() {
    const t = nowTheme(), d = t.derived, fs = fontState(), auto = val('shell.integration') === 'auto';
    const mono = { fontFamily: stack(fs.family), fontSize: '12px', fontFeatureSettings: featureCss(fs.family) };
    const c = (color, ...k) => h('span', { style: { color } }, ...k);
    const out = [h('div', {}, c(t.dim, 'VITE v5.4  ready in 312 ms')), h('div', {}, c(t.dim, '➜  Local:  '), c(t.accent, 'http://localhost:3000/'))];
    let bottom;
    if (auto) {
      const items = [];
      if (val('shell.python_env')) items.push(c(t.dim, '(.venv) 3.12'));
      items.push(c(t.accent, ' ~/web'), c(t.ansi[5], ' main'));
      if (val('shell.node_version')) items.push(c(t.success, ' node 22.11'));
      bottom = h('div', { style: { margin: '10px 0 0', background: d.dock_ground, borderRadius: '10px', boxShadow: `0 0 0 1px ${d.dock_rim}, 0 4px 12px ${d.dock_shadow}55`, padding: '7px 10px 6px' } },
        h('div', {}, c(t.success, '❯ '), 'npm run dev', h('span', { style: { display: 'inline-block', width: '.6em', height: '1.15em', background: t.cursor, verticalAlign: 'text-bottom', borderRadius: '2px' } })),
        h('div', { style: { display: 'flex', gap: '12px', fontSize: '11px', marginTop: '3px' } }, items, h('span', { style: { marginLeft: 'auto' } }, val('shell.ports') ? c(t.info, '↗ :3000') : '')));
    } else {
      bottom = h('div', { style: { marginTop: '6px' } }, c(t.foreground, 'you@mac ~/web % npm run dev'), h('span', { style: { display: 'inline-block', width: '.6em', height: '1.15em', background: t.cursor, verticalAlign: 'text-bottom' } }));
    }
    return h('div', { class: 'specimen' }, h('div', { class: 'pane term', style: paneStyle(t, { ...mono, lineHeight: 1.5 }) },
      val('shell.integration') === 'blocks' && h('div', { style: { borderLeft: `2px solid ${t.accent}`, paddingLeft: '8px', marginLeft: '-10px' } }, out), val('shell.integration') !== 'blocks' && out, bottom));
  }
  // Motion: the dock types "cargo build", then deletes "build", with the chosen effects.
  let replayTimer = null;
  let TALL = 0;
  function motionSpecimen() {
    const t = nowTheme(), d = t.derived, fs = fontState();
    const line = h('span', { class: 'mline' });
    const caret = h('span', { class: 'mcaret', style: { background: t.cursor } });
    const plate = h('div', { class: 'mplate', style: { background: d.dock_ground, boxShadow: `0 0 0 1px ${d.dock_rim}`, fontFamily: stack(fs.family), fontSize: '14px', fontFeatureSettings: featureCss(fs.family), color: t.foreground } },
      h('span', { style: { color: t.success } }, '❯ '), line, caret);
    const box = h('div', { class: 'pane', style: paneStyle(t, { height: '96px', display: 'flex', alignItems: 'flex-end', padding: '10px' }) }, plate);
    const wrap = h('div', { class: 'specimen' }, box, h('div', { class: 'capline' }, h('span'), h('button', { class: 'btn', onclick: () => play(wrap, 'all') }, 'Replay')));
    requestAnimationFrame(() => play(wrap, S._replay || 'all'));
    S._replay = null;
    return wrap;
  }
  function effect(kind, typing) {
    if (snap() || kind === 'off') return null;
    if (reduceOn()) return typing ? 'k-fade' : null;
    return (typing ? 'k-' : 'e-') + kind;
  }
  function play(wrap, what) {
    clearTimeout(replayTimer);
    const line = wrap.querySelector('.mline'), caret = wrap.querySelector('.mcaret'), plate = wrap.querySelector('.mplate');
    if (!line) return;
    line.textContent = '';
    const motion = snap() ? 'snap' : reduceOn() ? 'snap' : val('motion.cursor_motion');
    caret.dataset.m = motion;
    const text = 'cargo build';
    const steps = [];
    if (what === 'arrival' || what === 'all') {
      const a = snap() || val('motion.dock_arrival') === 'off' ? null : reduceOn() ? 'a-fade' : 'a-' + val('motion.dock_arrival');
      plate.classList.remove('a-type', 'a-dust', 'a-ripple', 'a-fade'); void plate.offsetWidth; if (a) plate.classList.add(a);
      steps.push(() => {}, () => {});
    }
    [...text].forEach(ch => steps.push(() => { const s = h('span', { class: effect(val('motion.keypress'), true) }, ch === ' ' ? ' ' : ch); line.append(s); }));
    steps.push(() => {}, () => {}, () => {});
    for (let i = 0; i < 5; i++) steps.push(() => {
      const last = line.lastElementChild; if (!last) return;
      const fx = effect(val('motion.erase'), false);
      if (!fx) { last.remove(); return; }
      const ghost = last.cloneNode(true); ghost.className = 'ghost ' + fx;
      ghost.style.left = `${last.offsetLeft}px`; line.append(ghost); last.remove();
      setTimeout(() => ghost.remove(), 520);
    });
    let i = 0;
    const tick = () => { if (i >= steps.length) return; steps[i++](); replayTimer = setTimeout(tick, i < 3 ? 160 : 95); };
    tick();
  }

  // ---------- controls ----------
  let menuEl = null;
  const closeMenu = () => { menuEl?.remove(); menuEl = null; };
  document.addEventListener('mousedown', e => { if (menuEl && !menuEl.contains(e.target)) closeMenu(); });
  function openMenu(anchor, items, current, choose, itemFont) {
    closeMenu();
    const r = anchor.getBoundingClientRect();
    menuEl = h('div', { class: 'menu' }, items.map(it => {
      if (it === '-') return h('div', { class: 'sep' });
      if (it.hd) return h('div', { class: 'hd' }, it.hd);
      const [v, label, extra] = it;
      return h('div', { class: 'it', style: itemFont ? { fontFamily: itemFont(v) } : null, onmousedown: e => { e.stopPropagation(); closeMenu(); choose(v); } },
        h('span', { class: 'ck' }, v === current ? '✓' : ''), extra && extra.background ? swatch(extra) : null, label, extra && extra.aside ? h('span', { class: 'aside' }, extra.aside) : null);
    }));
    // The menu lives on the page, outside the window: it takes the window's colors from the anchor.
    const cs = getComputedStyle(anchor);
    for (const n of ['--w-group', '--w-ink', '--w-dim', '--w-line', '--w-ctl-edge', '--w-accent', '--w-accent-ink']) menuEl.style.setProperty(n, cs.getPropertyValue(n));
    document.body.append(menuEl);
    const m = menuEl.getBoundingClientRect();
    const sel = menuEl.querySelector('.it .ck:not(:empty)')?.parentElement;
    let top = r.top - (sel ? sel.offsetTop + 5 : 0);
    top = Math.max(8, Math.min(top, innerHeight - m.height - 8));
    menuEl.style.left = `${Math.min(r.left - 8, innerWidth - m.width - 8)}px`;
    menuEl.style.top = `${top}px`;
  }
  const chev = () => h('span', { class: 'chev', html: '<svg width="9" height="12" viewBox="0 0 9 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 4.5 4.5 1.5l3 3M1.5 7.5l3 3 3-3"/></svg>' });
  function popup(row) {
    const opts = optsOf(row), v = val(row.k), it = opts.find(o => Array.isArray(o) && o[0] === v);
    const b = h('button', { class: 'pop', onclick: () => openMenu(b, opts, v, nv => set(row.k, nv, row)) },
      row.swatches && it?.[2] ? swatch(it[2]) : null, h('span', { class: 'v' }, it ? it[1] : String(v)), chev());
    return b;
  }
  function fontPopup() {
    const fs = fontState(), asked = fs.asked;
    const items = [[null, `Default (${DEFAULT_FAMILY})`], '-', { hd: 'Included with bateri' }, ...BUNDLED.map(f => [f, f]), '-', { hd: 'On this computer' }, ...LOCAL.map(f => [f, f])];
    if (asked && fs.issue) items.push('-', [asked, `${asked} — ${fs.issue === 'missing' ? 'not found' : 'not monospaced'}`]);
    const cur = asked ? ([...BUNDLED, ...LOCAL].find(f => f.toLowerCase() === asked.toLowerCase()) || asked) : null;
    const label = !asked ? `Default (${DEFAULT_FAMILY})` : fs.issue ? `${asked} — ${fs.issue === 'missing' ? 'not found' : 'not monospaced'}` : cur;
    const b = h('button', { class: 'pop', style: { fontFamily: fs.issue ? null : `"${fs.family}", -apple-system` }, onclick: () => openMenu(b, items, cur, nv => set('font.family', nv), f => f && !(asked && fs.issue && f === asked) ? `"${f}", -apple-system` : null) },
      h('span', { class: 'v' }, label), chev());
    return b;
  }
  const sw = (on, click) => h('button', { class: 'switch', role: 'switch', 'aria-checked': on ? 'true' : 'false', onclick: click });
  function number(row) {
    const v = val(row.k), dec = row.dec || 0;
    const fmt = x => dec ? Number(x).toFixed(dec) : String(x);
    const clamp = x => Math.min(row.max, Math.max(row.min, Math.round(x / row.step) * row.step));
    const input = h('input', { value: fmt(v), style: row.w ? { width: `${row.w}px` } : null, onchange: e => { const x = parseFloat(e.target.value); if (Number.isFinite(x)) set(row.k, +clamp(x).toFixed(dec || 0)); else render(); }, onkeydown: e => { if (e.key === 'Enter') e.target.blur(); } });
    return h('span', { class: 'num' }, input,
      h('span', { class: 'step' }, h('button', { onclick: () => set(row.k, +clamp(v + row.step).toFixed(dec)) }, '▲'), h('button', { onclick: () => set(row.k, +clamp(v - row.step).toFixed(dec)) }, '▼')),
      h('span', { class: 'unit' }, row.unit));
  }
  function slider(row) {
    const v = val(row.k);
    const read = h('span', { class: 'read' }, row.read(v));
    const input = h('input', { type: 'range', min: row.min, max: row.max, step: row.step, value: v,
      oninput: e => { read.textContent = row.read(+e.target.value); S.v[row.k] = +e.target.value; refreshSpecimen(); },
      onchange: e => set(row.k, +e.target.value) });
    return h('span', { class: 'slide' }, input, read);
  }
  const seg = row => h('span', { class: 'seg' }, optsOf(row).map(([v, label]) => h('button', { 'aria-pressed': val(row.k) === v ? 'true' : 'false', onclick: () => set(row.k, v, row) }, label)));
  const picsCtl = row => h('span', { class: 'pics' }, optsOf(row).map(([v, label, pic]) => h('button', { 'aria-pressed': val(row.k) === v ? 'true' : 'false', onclick: () => set(row.k, v, row) }, pic(), label)));
  function featureCtl(row) {
    const fam = fontState().family, o = row.opt, on = featOn(fam, o);
    const ff = { fontFamily: stack(fam) };
    let sample = null;
    if (o.id === 'secrets') sample = h('span', { class: 'sample', style: ff }, h('span', { style: { fontFeatureSettings: '"ss01" 0' } }, 'KEY=hunter22'), h('span', { class: 'to' }, '→'), h('span', { style: { fontFeatureSettings: '"ss01" 1' } }, 'KEY=hunter22'));
    else if (o.sample) {
      const offCss = o.id === 'ligatures' ? '"calt" 0, "liga" 0' : `"${o.tags[0]}" 0`;
      const onCss = o.id === 'ligatures' ? '"calt" 1, "liga" 1' : `"${o.tags[0]}" 1`;
      sample = h('span', { class: 'sample', style: ff }, h('span', { style: { fontFeatureSettings: offCss } }, o.sample.join(' ')), h('span', { class: 'to' }, '→'), h('span', { style: { fontFeatureSettings: onCss } }, o.sample.join(' ')));
    }
    return [sample, sw(on, () => { setFeat(fam, o, !on); commit(); })];
  }
  function folder(row) {
    return [h('span', { class: 'path', title: val(row.k) }, '‎' + val(row.k)), h('button', { class: 'btn', onclick: () => toast('Folder picker') }, 'Change…'), row.show && h('button', { class: 'btn', onclick: () => toast('Finder') }, 'Show in Finder')];
  }
  const usage = () => [h('span', { style: { color: 'var(--w-dim)', fontVariantNumeric: 'tabular-nums' } }, '1.2 GB · 214 files'), h('button', { class: 'btn', onclick: () => toast('Cleared') }, 'Clear Now')];

  // The themes as a gallery (theme_gallery.rs): each a small card in its own colours, the chosen one ringed.
  // Shade: 'all' is bateri's own, Dark, Light; under the Light or Dark row they are "Well known".
  const OWN = ['bateri', 'bateri-light', 'linen', 'ultraviolet'];
  function themeCard(t, k) {
    const bar = (x, line, w, c) => h('i', { style: { left: `${10 + x}px`, top: `${11 + line * 9}px`, width: `${w}px`, height: '4px', borderRadius: '2px', background: c } });
    return h('button', { class: 'gcell', 'aria-pressed': val(k) === t.name ? 'true' : 'false', title: t.title, onclick: () => set(k, t.name) },
      h('span', { class: 'gpic', style: { background: t.background } },
        bar(0, 0, 6, t.success), bar(10, 0, 44, t.foreground), bar(0, 1, 30, t.accent), bar(34, 1, 26, t.dim), bar(0, 2, 18, t.error), bar(22, 2, 30, t.warning),
        t.ansi.slice(1, 7).map((c, i) => h('i', { style: { left: `${10 + i * 11}px`, bottom: '9px', width: '7px', height: '7px', borderRadius: '50%', background: c } }))),
      h('span', { class: 'gname' }, t.title));
  }
  function gallery(k, shade) {
    const takes = t => shade === 'all' || (shade === 'light') === !t.dark;
    const sections = [['bateri', THEMES.filter(t => OWN.includes(t.name) && takes(t))]];
    if (shade === 'all') sections.push(['Dark', THEMES.filter(t => !OWN.includes(t.name) && t.dark)], ['Light', THEMES.filter(t => !OWN.includes(t.name) && !t.dark)]);
    else sections.push(['Well known', THEMES.filter(t => !OWN.includes(t.name) && takes(t))]);
    const listed = sections.some(([, cards]) => cards.some(t => t.name === val(k)));
    if (!listed && val(k) !== 'system') { const known = THEMES.find(t => t.name === val(k)); sections.push([known ? 'Chosen' : 'Not found', [known || { ...nowTheme(), name: val(k), title: val(k) }]]); }
    return h('div', { class: 'gallery' }, sections.filter(([, c]) => c.length).map(([title, cards]) => [h('div', { class: 'gal-title' }, title), cards.map(t => themeCard(t, k))]));
  }
  function themeModeSeg() {
    const follows = val('appearance.theme') === 'system';
    // One Theme is the one on screen now, so nothing changes until a card is chosen
    return h('span', { class: 'seg' },
      h('button', { 'aria-pressed': follows ? 'true' : 'false', onclick: () => set('appearance.theme', 'system') }, 'Match System'),
      h('button', { 'aria-pressed': follows ? 'false' : 'true', onclick: () => { if (follows) set('appearance.theme', nowTheme().name); } }, 'One Theme'));
  }

  function control(row) {
    switch (row.type) {
      case 'popup': return popup(row);
      case 'font': return fontPopup();
      case 'switch': { const on = row.on ? val(row.k) === row.on : val(row.k); return sw(on, () => set(row.k, row.on ? (on ? row.off2 : row.on) : !on, row)); }
      case 'number': return number(row);
      case 'slider': return slider(row);
      case 'seg': return seg(row);
      case 'pics': return picsCtl(row);
      case 'feature': return featureCtl(row);
      case 'folder': return folder(row);
      case 'usage': return usage();
      case 'themes': return themeModeSeg();
      case 'gallery': return null;
    }
  }
  const textOf = (d, v) => typeof d === 'function' ? d(v) : d;
  function rowEl(row) {
    if (row.custom) return row.custom();
    if (row.hidden && row.hidden()) return null;
    const v = val(row.k);
    const off = row.off && row.off();
    const mo = motionOverride(row.k);
    const warn = (row.warn && row.warn()) || S.diag[row.k];
    let desc = textOf(row.desc, v);
    if (typeof off === 'string' && off.trim()) desc = off;
    if (mo) desc = mo.note;
    const disabled = !!off || (mo && mo.off);
    const stackIt = row.type === 'pics' && row.stackPics;
    if (row.type === 'themes' || row.type === 'gallery') {
      const showGallery = row.type === 'gallery' ? gallery(row.k, row.shade) : val('appearance.theme') === 'system' ? null : gallery(row.k, 'all');
      return h('div', { class: `row gal${S.flash === row.k ? ' flash' : ''}`, 'data-k': row.k },
        h('div', { class: 'head-line' }, h('div', { class: 'l' }, h('span', { class: 't' }, row.label), desc && h('span', { class: 'd' }, desc), warn && h('span', { class: 'w' }, warn)), h('div', { class: 'c' }, control(row))),
        showGallery);
    }
    return h('div', { class: `row${disabled ? ' off' : ''}${stackIt ? ' stack' : ''}${S.flash === row.k ? ' flash' : ''}`, 'data-k': row.k },
      row.lead && row.lead(),
      h('div', { class: 'l' }, h('span', { class: 't' }, row.label), desc && h('span', { class: 'd' }, desc), warn && h('span', { class: 'w' }, warn)),
      h('div', { class: 'c', style: disabled ? { pointerEvents: 'none' } : null }, control(row)));
  }
  function tilesEl(g) {
    const fam = fontState().family;
    const list = S.allAlternates ? g.tiles : g.tiles.slice(0, 8);
    const grid = h('div', { class: 'tiles' }, list.map(o => {
      const on = featOn(fam, o);
      const glyphs = o.chars || '';
      return h('button', { class: 'alt', 'aria-pressed': on ? 'true' : 'false', title: `${o.title}${o.named ? ` (${o.id})` : ''}`, onclick: () => { setFeat(fam, o, !on); commit(); } },
        h('span', { class: 'ckb' }, '✓'),
        h('span', { class: 'g', style: { fontFamily: stack(fam) } },
          glyphs ? [h('span', { style: { fontFeatureSettings: `"${o.id}" 0` } }, glyphs), h('span', { class: 'to' }, '→'), h('span', { class: 'on', style: { fontFeatureSettings: `"${o.id}" 1, "calt" 1` } }, glyphs)]
            : h('span', { style: { fontSize: '12px', color: 'var(--w-quiet)', fontFamily: '-apple-system' } }, 'in context')),
        h('span', { class: 'n' }, o.named ? o.title : o.id));
    }));
    const foot = g.tiles.length > 8 ? h('div', { class: 'tiles-foot' }, h('span', {}, S.allAlternates ? `${g.tiles.length} of ${g.tiles.length}` : `8 of ${g.tiles.length}`),
      h('button', { class: 'btn', onclick: () => { S.allAlternates = !S.allAlternates; render(); } }, S.allAlternates ? 'Show Fewer' : `Show All (${g.tiles.length})`)) : null;
    return h('div', { class: 'group' }, grid, foot);
  }
  function groupEl(g) {
    const rows = (g.rows || []).map(rowEl).filter(Boolean);
    if (!rows.length && !g.tiles) return null;
    const aside = textOf(g.aside);
    return [g.title && h('div', { class: 'sec' }, g.title, aside && h('span', { class: 'aside' }, aside)),
      g.tiles ? tilesEl(g) : h('div', { class: 'group' }, rows), g.warn && h('div', { class: 'note w' }, g.warn)];
  }

  // ---------- state changes ----------
  function set(k, v, row) {
    if (S.lock) return;
    if (S.writeError) { toast('Not saved: settings.toml is read-only.'); return; }
    S.v[k] = v;
    tell(k, v);
    delete S.diag[k];
    if (row && row.replay) S._replay = row.replay === true ? 'all' : row.replay;
    if (k === 'font.family') S.allAlternates = false;
    commit();
  }
  const commit = () => { S.scenario = null; render(); };
  let toastEl = null;
  function toast(text) {
    toastEl?.remove();
    toastEl = h('div', { style: { position: 'fixed', bottom: '22px', left: '50%', transform: 'translateX(-50%)', background: '#1d1d1f', color: '#fff', padding: '7px 14px', borderRadius: '8px', fontSize: '12.5px', zIndex: 200, boxShadow: '0 6px 20px rgba(0,0,0,.25)' } }, text);
    document.body.append(toastEl); setTimeout(() => toastEl?.remove(), 1600);
  }

  // ---------- search: every row of every page, by label, description, choice and key ----------
  function searchRows(q) {
    const needle = q.trim().toLowerCase(); if (!needle) return [];
    const out = [];
    for (const p of PAGES) {
      if (p.keyboard) { if ('keyboard shortcuts keys'.includes(needle)) out.push({ p, row: { label: 'Keyboard shortcuts', k: 'keys' } }); continue; }
      for (const g of groupsOf(p)) for (const row of g.rows || (g.tiles ? [{ label: g.title, k: 'tiles', desc: g.tiles.map(t => t.title).join(' ') }] : [])) {
        if (row.custom) continue;
        const desc = textOf(row.desc, val(row.k)) || '';
        const opts = row.opts ? optsOf(row).filter(Array.isArray).map(o => o[1]).join(' ') : '';
        // The file's key is searched only when the query looks like one (font.size, tab_icons).
        const hay = `${row.label} ${desc} ${opts} ${/[._]/.test(needle) ? row.k : ''}`.toLowerCase();
        if (hay.includes(needle)) out.push({ p, row, desc });
      }
    }
    return out;
  }
  const marked = (text, q) => {
    const i = text.toLowerCase().indexOf(q.toLowerCase());
    return i < 0 ? text : [text.slice(0, i), h('mark', {}, text.slice(i, i + q.length)), text.slice(i + q.length)];
  };

  // ---------- the proposed window ----------
  let specimenHost = null;
  function refreshSpecimen() {
    if (!specimenHost) return;
    const p = pageOf(S.page);
    if (p.specimen && p.id !== 'motion') { const sp = p.specimen(); if (sp) specimenHost.replaceChildren(sp); }
  }
  function settingsWindow() {
    const p = pageOf(S.page);
    const nav = h('div', { class: 'nav' }, PAGES.map(pg => [pg.gapBefore && h('div', { class: 'gap' }),
      h('button', { 'aria-current': !S.search && pg.id === S.page ? 'true' : 'false', onclick: () => { S.page = pg.id; S.search = ''; render(); } },
        h('span', { class: 'tile' }, svg(pg.icon)), pg.title)]));
    const search = h('input', { placeholder: 'Search', value: S.search, oninput: e => { S.search = e.target.value; render(); requestAnimationFrame(() => { const i = document.querySelector('.win .search input'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }); } });
    const side = h('div', { class: 'side' },
      h('label', { class: 'search' }, svg('<circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3"/>'), search, S.search && h('button', { class: 'clear', onclick: () => { S.search = ''; render(); } }, '✕')),
      nav,
      h('div', { class: 'foot' }, !S.lock && h('button', { class: 'btn wide', onclick: () => toast('Opens settings.toml in your editor') }, 'Open settings.toml')));

    let body, heading;
    if (S.search) {
      const hits = searchRows(S.search);
      heading = 'Search';
      body = hits.length ? h('div', { class: 'res' }, h('div', { class: 'group' }, hits.map(({ p: pg, row, desc }) => h('div', { class: 'row', onclick: () => { S.page = pg.id; S.search = ''; S.flash = row.k; render(); setTimeout(() => { S.flash = null; }, 50); } },
        h('div', { class: 'l' }, h('span', { class: 't' }, marked(row.label, S.search)), desc && h('span', { class: 'd' }, marked(desc, S.search))), h('span', { class: 'pg' }, pg.title)))))
        : h('div', { class: 'empty' }, `No settings match “${S.search}”.`);
    } else if (p.keyboard) {
      heading = p.title; body = keyboardPage();
    } else if (p.apps) {
      heading = p.title; body = apps.page();
    } else {
      heading = p.title;
      const sp = p.specimen && p.specimen();
      specimenHost = sp ? h('div', { class: 'spec-host' }, sp) : null;
      body = [specimenHost, groupsOf(p).map(groupEl)];
    }
    const strip = S.lock ? h('div', { class: 'strip lock' }, h('span', { class: 'ic' }, '⚠︎'), h('div', { class: 'tx' }, h('b', {}, 'settings.toml can’t be read'), h('code', {}, S.lock), h('div', { class: 'sub' }, 'Fix the file and save it; this window follows.')), h('button', { class: 'btn default', onclick: () => toast('Opens settings.toml at line 12') }, 'Open settings.toml', h('span', { class: 'k' }, '↩')))
      : S.writeError ? h('div', { class: 'strip bad' }, h('span', { class: 'ic' }, '⚠︎'), h('div', { class: 'tx' }, h('b', {}, 'Changes can’t be saved'), h('div', { class: 'sub' }, S.writeError)), h('button', { class: 'btn', onclick: () => toast('Finder') }, 'Show in Finder')) : null;
    const scroll = h('div', { class: `scroll${S.lock ? ' locked' : ''}` }, body);
    const look = nowTheme(), style = windowVars(look);
    if (TALL) style.height = `${TALL}px`;
    const win = h('div', { class: `win${look.dark ? ' dark' : ''}`, style: { background: style['--w-bg'], color: style['--w-ink'] } }, h('div', { class: 'lights' }, h('i'), h('i'), h('i')), side,
      h('div', { class: 'main' }, h('div', { class: 'head' }, h('h2', {}, heading)), strip, scroll),
      p.apps && !S.search && apps.sheet(), p.apps && !S.search && apps.toast());
    for (const [k, v] of Object.entries(style)) if (k.startsWith('--')) win.style.setProperty(k, v); else win.style[k] = v;
    return win;
  }
  // The page holds no shortcuts of its own: a search, Find by Key, three filters and one table by menu (keyboard.rs).
  function keyboardPage() {
    const q = S.kb.q.trim().toLowerCase();
    const shows = ([title, chips]) => (!q || title.toLowerCase().includes(q)) && (S.kb.filter === 'all' || (S.kb.filter === 'none' && !chips.length));
    const groups = BS.KEYBOARD.map(([g, rows]) => [g, rows.filter(shows)]).filter(([, rows]) => rows.length);
    const line = S.kb.filter === 'all' ? BS.LINE_EDITING.filter(([title]) => !q || title.toLowerCase().includes(q)) : [];
    const search = h('input', { placeholder: 'Search commands', value: S.kb.q, oninput: e => { S.kb.q = e.target.value; render(); requestAnimationFrame(() => { const i = document.querySelector('.kbbar input'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }); } });
    const chip = (text, cls) => h('span', { class: `chip${cls ? ' ' + cls : ''}` }, text);
    const row = ([title, chips], builtIn) => h('div', { class: 'row' }, h('div', { class: 'l' }, h('span', { class: 't' }, title)),
      h('div', { class: 'c' }, !builtIn && h('button', { class: 'btn fix', onclick: () => toast('Type shortcut') }, chips.length ? 'Reset' : 'Add Shortcut'), chips.map(k => chip(k))));
    return [
      h('div', { class: 'kbbar' }, h('label', { class: 'search' }, svg('<circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3"/>'), search), h('button', { class: 'btn', onclick: () => toast('Press a shortcut to find the command that has it') }, 'Find by Key')),
      h('div', { class: 'kbbar2' }, h('span', { class: 'seg' }, [['all', 'All'], ['changed', 'Changed'], ['none', 'No Shortcut']].map(([v, label]) => h('button', { 'aria-pressed': S.kb.filter === v ? 'true' : 'false', onclick: () => { S.kb.filter = v; render(); } }, label))),
        h('button', { class: 'btn', onclick: () => toast('Restore every shortcut to its default?') }, 'Restore Defaults…')),
      S.kb.filter === 'changed' && !groups.length ? h('div', { class: 'empty', style: { padding: '12px 4px' } }, 'No shortcuts changed.') : null,
      S.kb.filter !== 'changed' && groups.map(([g, rows]) => [h('div', { class: 'sec' }, g), h('div', { class: 'group kb' }, rows.map(r => row(r, false)))]),
      line.length ? [h('div', { class: 'sec' }, 'Line editing — built in'), h('div', { class: 'group kb' }, line.map(r => row(r, true)))] : null,
    ];
  }

  // ---------- the Apps page ----------
  let appsReady = false;
  const apps = BS.createApps({ h, svg, render: () => { if (appsReady) render(); } });

  // ---------- scenarios: the moments the user is shown ----------
  const SCENARIOS = [
    { grp: 'Font', id: 'font-default', t: 'Default font', d: 'No font chosen: JetBrains Mono opens, -> becomes a single arrow, the icons in the prompt are drawn.', run: () => { S.page = 'font'; } },
    { grp: 'Font', id: 'font-obel', t: 'Obel Mono, Hide Secrets on', d: 'A key’s value turns into dots; copying gives the real text.', run: () => { S.page = 'font'; S.v['font.family'] = 'Obel Mono'; S.feats['Obel Mono'] = { ss01: true }; } },
    { grp: 'Font', id: 'font-fira', t: 'Fira Code: 42 letter options', d: 'Unnamed cv01…cv32 are shown with sample letters; the first 8 are visible, the rest with Show All.', run: () => { S.page = 'font'; S.v['font.family'] = 'Fira Code'; S.feats['Fira Code'] = { cv01: true, ss03: true }; } },
    { grp: 'Font', id: 'font-menlo', t: 'Menlo: a font with no options', d: 'The options section never appears; the icons are still drawn (the symbol font).', run: () => { S.page = 'font'; S.v['font.family'] = 'Menlo'; } },
    { grp: 'Font', id: 'font-geist', t: 'Geist Mono: no ligatures switch', d: 'The font has no calt; its own “Coding ligatures” option shows by name among the letter options.', run: () => { S.page = 'font'; S.v['font.family'] = 'Geist Mono'; } },
    { grp: 'Font', id: 'font-missing', t: 'The font in the file is not installed', d: '“Berkeley Mono” is missing: an orange note under the row, the example is drawn with JetBrains Mono.', run: () => { S.page = 'font'; S.v['font.family'] = 'Berkeley Mono'; } },
    { grp: 'Font', id: 'font-notmono', t: 'A font that is not monospaced', d: 'The file says Helvetica: same rule, a different reason.', run: () => { S.page = 'font'; S.v['font.family'] = 'Helvetica'; } },
    { grp: 'Font', id: 'font-nofeat', t: 'An option the font does not have', d: 'The file asks Fira Code for ss12: an orange note under the section.', run: () => { S.page = 'font'; S.v['font.family'] = 'Fira Code'; S.feats['Fira Code'] = { ss12: true }; } },
    { grp: 'Font', id: 'font-bold', t: 'Bolder text on, 15 pt', d: 'Text is drawn with macOS’s thickening; the example changes at the same moment.', run: () => { S.page = 'font'; S.v['font.smoothing'] = true; S.v['font.size'] = 15; } },
    { grp: 'File', id: 'file-lock', t: 'Broken file: window locked', d: 'The strip gives the reason, every control is off, Open settings.toml is the default button (Enter).', run: () => { S.page = 'appearance'; S.lock = 'line 12: expected “=” after key “tab_running”'; } },
    { grp: 'File', id: 'file-ro', t: 'File can’t be written', d: 'The strip gives the reason; the change is reverted.', run: () => { S.page = 'general'; S.writeError = 'settings.toml is read-only (~/.config/bateri).'; } },
    { grp: 'File', id: 'file-bad', t: 'A value that is not accepted', d: 'cursor = "bar": orange under the row, the control shows the valid value.', run: () => { S.page = 'cursor'; S.diag['terminal.cursor'] = '“bar” is not a shape. Using Block.'; } },
    { grp: 'Other', id: 'theme-gallery', t: 'Theme gallery', d: 'Match System: two galleries, for light and dark; the chosen card is ringed.', run: () => { S.page = 'appearance'; } },
    { grp: 'Other', id: 'theme-one', t: 'One theme (not Match System)', d: 'The Light and Dark rows go away, the example becomes a single card.', run: () => { S.page = 'appearance'; S.v['appearance.theme'] = 'nord'; } },
    { grp: 'Other', id: 'contrast', t: 'Minimum contrast: Strongest', d: 'The faint line in the example is adjusted until it reads; the ratio is below.', run: () => { S.page = 'appearance'; S.v['appearance.minimum_contrast'] = 7; } },
    { grp: 'Other', id: 'tabs-side', t: 'Side column, details always', d: 'The example window draws its tabs on the left, with a second line.', run: () => { S.page = 'tabs'; S.v['appearance.tab_position'] = 'side'; S.v['appearance.tab_details'] = 'always'; S.v['appearance.split_style'] = 'lines'; S.v['appearance.dim_unfocused_splits'] = true; } },
    { grp: 'Other', id: 'motion-sample', t: 'Live Motion example (not in the app yet)', d: 'Set 092 phase 5, waiting for a decision: the dock types and deletes.', run: () => { S.page = 'motion'; } },
    { grp: 'Other', id: 'reduce', t: 'Reduce motion on', d: 'The delete and scroll rows are off, with the reason under them.', run: () => { S.page = 'motion'; S.v['motion.reduce_motion'] = 'on'; } },
    { grp: 'Other', id: 'blocks', t: 'Shell integration: Blocks only', d: 'No dock; the dock rows are off, with the reason in the heading.', run: () => { S.page = 'shell'; S.v['shell.integration'] = 'blocks'; } },
    { grp: 'Other', id: 'capsules', t: 'Minimized floating pane: top right', d: 'Tabs and Panes ▸ Split tabs: capsules at the tab’s top right.', run: () => { S.page = 'tabs'; S.v['appearance.minimized_panes'] = 'top_right'; } },
    { grp: 'Other', id: 'keyboard', t: 'Keyboard', d: 'Every command in menu order; a search, Find by Key, three filters.', run: () => { S.page = 'keyboard'; } },
    { grp: 'Other', id: 'search', t: 'Search: “tab”', d: 'A row’s name, description and choices are searched on every page; clicking a result opens its page and the row flashes.', run: () => { S.search = 'tab'; } },
    ...apps.scenarios.map(a => ({ grp: 'Apps', id: `apps-${a.id}`, t: a.title, d: a.sub, run: () => { S.page = 'apps'; apps.load(a.id); } })),
  ];
  function runScenario(id) {
    const keep = { chrome: S.chrome };
    S = fresh(); Object.assign(S, keep);
    apps.load('default');
    const sc = SCENARIOS.find(s => s.id === id);
    if (sc) { sc.run(); S.scenario = id; }
    render();
  }

  // ---------- the page ----------
  function panel() {
    const p = document.getElementById('panel');
    let grp = null;
    p.replaceChildren(
      h('h2', {}, 'Scenarios'),
      h('div', { class: 'scn' }, SCENARIOS.map(s => [s.grp !== grp && (grp = s.grp, h('div', { class: 'grp' }, s.grp)),
        h('button', { 'aria-pressed': S.scenario === s.id ? 'true' : 'false', onclick: () => runScenario(s.id) }, h('b', {}, s.t), h('span', {}, s.d))]),
        h('button', { onclick: () => runScenario(null) }, h('b', {}, 'Start over'), h('span', {}, 'Every value goes back to its default.'))),
      h('h2', {}, 'Pages'),
      h('table', { class: 'map' }, [
        ['General', 'quitting and reopening, scrollback'], ['Appearance', 'theme gallery, contrast, window'], ['Font', 'font, size, its options'],
        ['Tabs and Panes', 'tabs, split tabs, capsules'], ['Cursor', ''], ['Motion', 'typing, scrolling'], ['Shell', 'the dock and the bateri command'],
        ['Keyboard', 'every command, in menu order'], ['Servers', 'ssh, previews, downloads'], ['Agents', 'Claude Code’s last reply'], ['Apps', 'followed programs'],
      ].map(([a, b]) => h('tr', {}, h('td', {}, a), h('td', {}, b)))),
      h('p', {}, 'One topic per page. Appearance, Font, Tabs and Panes and Cursor keep a live example at the top (Shell too, when integration is not Auto) and the rows scroll under it. The window is drawn in the colors of the terminal’s theme.'),
      h('h2', {}, 'Row rules'),
      h('ol', {},
        h('li', {}, 'Label on the left, control on the right; no colon. The description sits under the label, one sentence.'),
        h('li', {}, 'The description explains the chosen value and does not list every option (“Theme: … Brand: …” goes).'),
        h('li', {}, 'A choice that changes the look is a picture button (Tabs, Panes, Shape); a long list is a pop-up menu; on/off is a switch.'),
        h('li', {}, 'The unit sits beside the control: 13 pt, 10000 lines, 3 seconds. The description does not repeat it.'),
        h('li', {}, 'A row that depends on another setting is not removed: it stays dimmed and says why (“Blink is Off.”). A row with no meaning left goes away (Light/Dark when not Match System).'),
        h('li', {}, 'On a page, a section title with one box under it: no box inside a box.'),
        h('li', {}, 'A problem is in orange text under its own row; a problem with the file is in the strip at the top.'),
        h('li', {}, 'Buttons are verbs: Open settings.toml, Change…, Show in Finder, Clear Now, Show All (42).')),
      h('h2', {}, 'Font display'),
      h('ul', {},
        h('li', {}, 'The example is drawn with the real font (the eight families in the bundle, set 091). When an option is turned on, the example changes at once.'),
        h('li', {}, 'Ligatures, Hide Secrets and Slashed Zero are rows, with a before → after sample. The font’s letter options are tiles: the letter it changes on top, the name the font gives it below (or its tag if it has none).'),
        h('li', {}, 'The letters on the tiles were read from the font’s own table (GSUB); “in context” is an option that depends on the surrounding text.'),
        h('li', {}, 'The font list has two sections: Included with bateri and On this computer; each name is written in its own font.'),
        h('li', {}, 'The section title names the font (“Fira Code options”), so the rows do not repeat it. The “SS01: …” prefixes of Monaspace and Maple are dropped; the tag is in the tile’s tooltip.'),
        h('li', {}, 'If the font in the file is not found, the options are those of the font being drawn (the title says its name).')),
      h('h2', {}, 'Text fixes'),
      h('ul', {},
        h('li', {}, '“this Mac”, “Restarting the Mac” → “this computer” (the local machine is not called a Mac).'),
        h('li', {}, '“bateri command: Own panes” → “Programs on this computer may: Use their own panes”.'),
        h('li', {}, 'The “Seconds.” in the “Sample every” note moved to the unit.')),
      h('h2', {}, 'Approximate in the mockup'),
      h('ul', {},
        h('li', {}, 'Italic faces are not embedded; the browser slants the text. Bolder text is imitated with the browser’s smoothing.'),
        h('li', {}, 'The motion effects are approximated in CSS; their numbers are not the ones in bateri/motion.js.'),
        h('li', {}, 'The sidebar icons use bateri’s tab tile (22×18, corner 6, superellipse 1.5).'))
    );
  }
  function render() {
    const stage = document.getElementById('stage');
    const prevScroll = document.querySelector('.win .scroll')?.scrollTop || 0;
    const prevPage = render._page; render._page = S.page + '|' + (S.search ? 's' : '');
    document.documentElement.dataset.chrome = S.chrome;
    document.querySelectorAll('#chrome button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S.chrome ? 'true' : 'false'));
    closeMenu();
    stage.replaceChildren(settingsWindow());
    const sc = document.querySelector('.win .scroll');
    if (sc && prevPage === render._page) sc.scrollTop = prevScroll;
    if (sc && S.flash) { const r = sc.querySelector(`[data-k="${CSS.escape(S.flash)}"]`); r?.scrollIntoView({ block: 'center' }); }
    requestAnimationFrame(() => document.querySelectorAll('.pop .v, .alt .n').forEach(v => v.classList.toggle('fits', v.scrollWidth <= v.clientWidth)));
    if (S.page === 'apps' && !S.search) apps.settle();
    panel();
    writeHash();
  }
  function writeHash() {
    const q = new URLSearchParams({ c: S.chrome, p: S.page });
    if (EMBED) q.set('embed', '1');
    if (S.scenario) q.set('s', S.scenario);
    history.replaceState(null, '', '#' + q);
  }
  document.querySelectorAll('#chrome button').forEach(b => b.onclick = () => { S.chrome = b.dataset.v; render(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); if (e.key === 'Enter' && S.lock && !e.target.closest('input')) toast('Opens settings.toml at line 12'); });

  // Extra CSS the specimens need (keyframes for the running line, the caret and the typing effects).
  document.head.append(h('style', { html: `
    @keyframes blink { 0% { opacity: 1 } 50% { opacity: 0 } }
    .tail { stroke-dashoffset: 0; animation: tail 1.6s linear infinite; }
    @keyframes tail { to { stroke-dashoffset: calc(-1 * var(--len)); } }
    .breathe { animation: breathe 1.8s ease-in-out infinite; }
    @keyframes breathe { 0%, 100% { opacity: .15 } 50% { opacity: 1 } }
    .mplate { width: 100%; border-radius: 10px; padding: 8px 12px; white-space: pre; position: relative; }
    .mline { position: relative; display: inline-block; }
    .mline > span { display: inline-block; }
    .mcaret { display: inline-block; width: .6em; height: 1.2em; vertical-align: text-bottom; border-radius: 2px; }
    .ghost { position: absolute; top: 0; pointer-events: none; }
    .k-fade { animation: k-fade .2s ease-out; } @keyframes k-fade { from { opacity: 0 } }
    .k-rise { animation: k-rise .24s cubic-bezier(.2,.9,.3,1.2); } @keyframes k-rise { from { opacity: 0; transform: translateY(7px) } }
    .k-pop { animation: k-pop .24s cubic-bezier(.3,1.6,.5,1); } @keyframes k-pop { from { transform: scale(1.8); opacity: .3 } }
    .k-extrude { animation: k-extrude .22s ease-out; transform-origin: bottom; } @keyframes k-extrude { from { transform: scaleY(0) } }
    .k-heat { animation: k-heat .5s ease-out; } @keyframes k-heat { from { color: #ff8a3d; text-shadow: 0 0 6px #ff8a3d } }
    .k-echo { animation: k-echo .3s ease-out; } @keyframes k-echo { from { text-shadow: 0 0 0 currentColor, 0 0 12px currentColor; transform: scale(1.3) } }
    .k-drop { animation: k-drop .24s cubic-bezier(.3,1.4,.5,1); } @keyframes k-drop { from { transform: translateY(-9px); opacity: 0 } }
    .k-ink { animation: k-ink .3s ease-out; } @keyframes k-ink { from { filter: blur(4px); opacity: .2 } }
    .k-squeeze { animation: k-squeeze .22s ease-out; } @keyframes k-squeeze { from { transform: scaleX(0) } }
    .ghost.e-iris { animation: e-iris .3s ease-in forwards; } @keyframes e-iris { to { transform: scale(0); opacity: 0 } }
    .ghost.e-undertow { animation: e-undertow .35s ease-in forwards; } @keyframes e-undertow { to { transform: translateY(10px); opacity: 0 } }
    .ghost.e-echo { animation: e-echo .35s ease-out forwards; } @keyframes e-echo { to { transform: scale(1.8); opacity: 0 } }
    .ghost.e-bleed { animation: e-bleed .4s ease-out forwards; } @keyframes e-bleed { to { filter: blur(5px); opacity: 0 } }
    .ghost.e-unravel { animation: e-unravel .4s ease-in forwards; } @keyframes e-unravel { to { transform: rotate(90deg) translateY(-6px); opacity: 0 } }
    .ghost.e-recede { animation: e-recede .3s ease-in forwards; } @keyframes e-recede { to { transform: scale(.5); opacity: 0 } }
    .ghost.e-sublime { animation: e-sublime .45s ease-out forwards; } @keyframes e-sublime { to { transform: translateY(-12px); opacity: 0; filter: blur(2px) } }
    .ghost.e-shatter { animation: e-shatter .4s ease-in forwards; } @keyframes e-shatter { to { transform: translate(6px, 8px) rotate(40deg) scale(.6); opacity: 0 } }
    .a-type { animation: a-fade .3s ease-out; } .a-fade { animation: a-fade .25s ease-out; } @keyframes a-fade { from { opacity: 0 } }
    .a-dust { animation: a-dust .6s ease-out; } @keyframes a-dust { from { opacity: 0; filter: blur(6px); transform: translateY(4px) } }
    .a-ripple { animation: a-ripple .5s cubic-bezier(.2,.9,.3,1.1); } @keyframes a-ripple { from { opacity: 0; transform: scale(.94) } }
  ` }));

  // ---------- start ----------
  // index.html opens this page with what the terminal window has, and is told what changes here.
  addEventListener('message', e => {
    const m = e.data && e.data.bateriSettingsLoad;
    if (!m) return;
    if (m.settings) {
      shared = new Set(Object.keys(m.settings));
      for (const [k, v] of Object.entries(m.settings)) if (k in S.v) S.v[k] = k === 'motion.reduce_motion' ? (v ? 'on' : 'system') : k === 'font.family' ? (v || null) : v;
    }
    if (m.chrome) S.chrome = m.chrome;
    if (m.page && pageOf(m.page)) S.page = m.page;
    render();
  });
  const q = new URLSearchParams(location.hash.slice(1));
  TALL = +q.get('wh') || 0;   // screenshots only: a taller window shows a whole page
  S.chrome = q.get('c') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  if (q.get('s')) { const sc = SCENARIOS.find(s => s.id === q.get('s')); if (sc) { sc.run(); S.scenario = sc.id; } }
  else if (q.get('p') && pageOf(q.get('p'))) S.page = q.get('p');
  appsReady = true;
  document.fonts.ready.then(() => {
    render();
    // screenshots only: open=font opens the Font list
    if (q.get('open') === 'font') document.querySelector('.win .row[data-k="font.family"] .pop')?.click();
  });
  render();
})();
