// bateri's theme model in the browser: the embedded themes (themes.js, dumped from the app's own
// code) turned into the CSS custom properties a mockup instance paints with.
//
// The values bateri derives from a theme (the dock's plate, the card ground, the hairlines) come
// from the dump, not from a JS copy of the Rust rules, so they cannot drift. The few rules a
// design variant may want to change are ported below, bit for bit (color.rs: toward, dim_toward,
// over, step, is_dark), and `BM.theme.selfTest()` checks the port against the dump.
(function () {
  const BM = (globalThis.BM = globalThis.BM || {});

  // ── colour arithmetic (bt-core color.rs) ──
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  // toward_channel: `percent` of the way to `target`, rounded
  const toward = (c, t, p) => hex(rgb(c).map((v, i) => Math.floor(((100 - p) * v + p * rgb(t)[i] + 50) / 100)));
  // dim_channel: one third toward the background, truncating
  const dimToward = (c, bg) => hex(rgb(c).map((v, i) => Math.floor((2 * v + rgb(bg)[i]) / 3)));
  // over: `percent` of `c` laid over `bg`, truncating
  const over = (c, p, bg) => hex(rgb(c).map((v, i) => Math.floor((v * p + rgb(bg)[i] * (100 - p)) / 100)));
  // WCAG 2 luminance and contrast (color::luminance, ratio)
  const lin = v => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const luminance = h => { const [r, g, b] = rgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const isDark = bg => contrast(bg, '#ffffff') > contrast(bg, '#000000');
  // Theme::step: "a surface a step above" — 8 % toward the ink on a dark theme, 4 % on a light one
  const step = (t, base) => toward(base, t.foreground, t.dark ? 8 : 4);
  const rgba = (h, a) => { const c = rgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${+a.toFixed(4)})`; };
  // the shell's `mix` (tab_bar, card): `t` of the way from `a` to `b`, rounded
  const mix = (a, b, t) => hex(rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t)));

  const byName = name => BM.THEMES.find(t => t.name === name) || BM.THEMES[0];

  // card::footing: how far down a card's shadow falls, its blur, how far inside the card the fill
  // that casts it stands, its colour, then the cut round the card and that cut's colour. Offset and
  // blur stand here as the app draws them, in points: its picture of the shade comes out so on a 2x
  // window (read off a screenshot, 5 November), though `Footing` calls them device pixels.
  const FOOTING = {
    dark: {
      rest: { y: 9, blur: 16, inset: 8, shadow: 'rgba(0,0,0,0.75)', cut: 1, line: 'rgba(0,0,0,0.55)' },
      focus: { y: 14, blur: 22, inset: 10, shadow: 'rgba(0,0,0,0.9)', cut: 1, line: 'rgba(0,0,0,0.6)' }
    },
    light: {
      rest: { y: 6, blur: 12, inset: 6, shadow: 'rgba(30,32,40,0.18)', cut: 0.5, line: 'rgba(30,32,40,0.10)' },
      focus: { y: 14, blur: 24, inset: 10, shadow: 'rgba(30,32,40,0.30)', cut: 0.5, line: 'rgba(30,32,40,0.12)' }
    }
  };
  // `reach` scales the offset and the blur: 0.5 is the device pixels the comment on `Footing` means.
  const foot = (f, reach = BM.K.FOOT_REACH) => `0 0 0 ${f.cut}px ${f.line}, 0 ${f.y * reach}px ${f.blur * reach}px -${f.inset}px ${f.shadow}`;

  // The selected tab's face, each appearance its own (tab_bar::Palette::of, SelectedFace).
  // Percentages are alphas: `face` of the ink on a dark theme and of white on a light one, `line` of the
  // ink, `glow` of white, `shade` of black on a dark theme and of the ink on a light one. `lineW`, `glowW`,
  // `drop` and `blur` are points; `out` 1 stands the line outside the face.
  const SELECTED = {
    dark: { face: 7, line: 8, lineW: 0.5, out: 1, glow: 6, glowW: 1, drop: 2, blur: 7, shade: 50 },
    light: { face: 25, line: 6, lineW: 0.5, out: 1, glow: 100, glowW: 1, drop: 2, blur: 7, shade: 9 }
  };

  // Everything an instance paints with, as custom properties. The tab bar's faces are
  // tab_bar::Palette::of: the ink at an alpha, a light theme's selected face white with a shadow.
  function vars(t) {
    const d = t.derived, fg = t.foreground, light = !t.dark;
    const ink = a => rgba(fg, a);
    const face = SELECTED[light ? 'light' : 'dark'];
    const faceLine = ink(face.line / 100), faceShadow = `0 ${face.drop}px ${face.blur}px ${rgba(light ? fg : '#000000', face.shade / 100)}`;
    const v = {
      bg: t.background, fg, dim: t.dim, accent: t.accent, cursor: t.cursor, selection: t.selection,
      'search-match': t.search_match, 'search-current': t.search_current,
      success: t.success, error: t.error, info: t.info, warning: t.warning,
      quiet: d.quiet, sep: d.separator, ground: d.ground, focus: d.focus_frame,
      dock: d.dock_ground, rim: d.dock_rim, 'dock-shadow': d.dock_shadow, band: d.band,
      raised1: d.raised1, raised2: d.raised2,
      'dock-depth': String(d.dock_depth[0]), 'dock-glow': String(d.dock_depth[1]),
      // tab_bar::Palette::of, the selected face as SELECTED says: its line and light have widths, so a
      // selected tab wears them as one value
      selected: rgba(light ? '#ffffff' : fg, face.face / 100),
      'selected-line': faceLine,
      'selected-shadow': faceShadow,
      'selected-ring': [
        `${face.out ? '' : 'inset '}0 0 0 ${face.lineW}px ${faceLine}`,
        `inset 0 0 0 ${(face.out ? 0 : face.lineW) + face.glowW}px ${rgba('#ffffff', face.glow / 100)}`,
        faceShadow
      ].join(','),
      hover: ink(0.05), 'close-hover': ink(light ? 0.14 : 0.16),
      button: ink(light ? 0.05 : 0.06), 'button-line': ink(0.08), 'button-hover': ink(light ? 0.11 : 0.13),
      separator: ink(0.13), picked: rgba(t.accent, 0.16), 'picked-line': rgba(t.accent, 0.28),
      track: rgba(t.accent, 0.25), card: t.background, 'card-line': ink(0.12),
      'card-shadow': rgba('#000000', light ? 0.14 : 0.35),
      // the light on a card's top edge (card.rs FrameBox): warm on the focused card of a dark theme
      'card-light': light ? '#ffffff' : 'rgba(255,255,255,0.13)', 'card-light-focus': light ? '#ffffff' : 'rgba(255,246,232,0.32)',
      // Activity's bundle of a tab's agents: a 4 % face, the picked row and a hovered one on it
      bundle: ink(0.04), 'bundle-pick': ink(0.0625), 'bundle-hover': ink(0.03125),
      // the tile a tab wears (tab_bar Palette::tile_face/tile_back/tile_line, TILE_FACE_DARK 0.20,
      // TILE_BACK_DARK 0.12, TILE_BACK_LIGHT 0.06): a light theme's face is white
      tile: light ? '#ffffff' : mix(t.background, fg, 0.20),
      'tile-back': light ? mix('#ffffff', fg, 0.06) : mix(t.background, fg, 0.12), 'tile-line': ink(0.16),
      'tile-shadow': light ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.45)',
      // textpen's own picture: the one it sends for a light ground or the one for a dark (textpen tools/icon.mjs COLOURS)
      textpen: light ? '#a85c0a' : '#f0b25a',
      // dockerpen's, the same way (dockerpen tools/icon.mjs COLOURS)
      dockerpen: light ? '#1f5fc9' : '#6ca8f5',
      // the window: macOS draws a dark window's edge light and a light one's dark
      'win-line': light ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.16)',
      'win-shadow': light ? '0 22px 56px rgba(0,0,0,0.22), 0 6px 16px rgba(0,0,0,0.12)' : '0 24px 60px rgba(0,0,0,0.55), 0 6px 18px rgba(0,0,0,0.4)',
      // AppKit's tooltip in either appearance
      'tip-bg': light ? '#f6f6f6' : '#2a2b2e', 'tip-fg': light ? '#1d1d1f' : '#e8e9ec',
      'tip-line': light ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.12)', 'tip-key': light ? '#6e6e73' : '#9c9ea4',
      // card::footing, the shadow under a card's foot and the cut round it
      'foot-rest': foot(light ? FOOTING.light.rest : FOOTING.dark.rest),
      'foot-focus': foot(light ? FOOTING.light.focus : FOOTING.dark.focus),
      // card::FrameBox: a dark card's sheen over its top quarter, warm with a ring while it has the keyboard
      'card-sheen': light ? 'none' : 'linear-gradient(to bottom, rgba(255,255,255,0.05), rgba(255,255,255,0) 26%)',
      'card-sheen-focus': light ? 'none' : 'linear-gradient(to bottom, rgba(255,246,232,0.07), rgba(255,246,232,0) 26%)',
      'card-ring-focus': light ? 'none' : 'inset 0 0 0 1px rgba(255,246,232,0.08)'
    };
    t.ansi.forEach((c, i) => { v['ansi' + i] = c; });
    // black or white on the accent, whichever contrasts more (pane_drag::ink_on)
    v['on-accent'] = contrast(t.accent, '#000000') >= contrast(t.accent, '#ffffff') ? '#000000' : '#ffffff';
    // the dock's shadow on the content above it: dock_depth at the edge, (1 − d/12)² up to 12 pt
    // (frame.rs SHADOW_PT, cell_bg.wgsl)
    const depth = d.dock_depth[0];
    v['dock-shadow-grad'] = 'linear-gradient(to top, ' + [0, 0.25, 0.5, 0.75, 1].map(k => `${rgba(d.dock_shadow, depth * (1 - k) * (1 - k))} ${k * 100}%`).join(', ') + ')';
    // the find panel's surface (search_bar::surface_colors): the background toward the ink until it stands
    // apart by contrast, and a trace of the ink for its border
    let lift = t.dark ? 0.20 : 0.08, fill = mix(t.background, fg, lift);
    while (lift < 1 && contrast(fill, t.background) < (t.dark ? 1.4 : 1.12)) { lift = Math.min(1, lift + 0.01); fill = mix(t.background, fg, lift); }
    v['find-fill'] = fill;
    v['find-line'] = ink(t.dark ? 0.30 : 0.24);
    // the system control's focus ring and caret, in either appearance (measured on the app's window)
    v['find-ring'] = t.dark ? '#3f6b94' : 'rgba(0,122,255,0.42)';
    v['find-caret'] = t.dark ? '#3265c4' : '#0a60ff';
    // the palette's surface (palette.rs Look::of): its rim, its highlighted row, its shadow
    v['pal-line'] = ink(t.dark ? 0.14 : 0.12);
    v['pal-lit'] = rgba(t.accent, t.dark ? 0.22 : 0.15);
    v['pal-shadow'] = `0 6px 24px ${rgba('#000000', t.dark ? 0.5 : 0.18)}`;
    // scroll bar (scrollbar.rs): the thin thumb at rest and under the pointer
    v.thumb = ink(0.36);
    return v;
  }

  // Sets an element's custom properties to a theme; returns the theme.
  function apply(el, theme) {
    const t = typeof theme === 'string' ? byName(theme) : theme;
    // through the namespace, so a variant's rule (variants/) takes part
    const v = BM.theme.vars(t);
    for (const k in v) el.style.setProperty('--bt-' + k, v[k]);
    el.style.colorScheme = t.dark ? 'dark' : 'light';
    el.dataset.btTheme = t.name;
    el.dataset.btDark = t.dark ? '1' : '0';
    return t;
  }

  // A theme with some roles changed — what a variant or the playground's colour fields make. The
  // derived surfaces are derived again by the ported rules (a role change moves them in the app too).
  function edited(base, roles) {
    const t = JSON.parse(JSON.stringify(typeof base === 'string' ? byName(base) : base));
    Object.assign(t, roles);
    t.dark = isDark(t.background);
    if (roles.dim == null && roles.foreground) t.dim = dimToward(t.foreground, t.background);
    const quiet = dimToward(t.dim, t.background);
    const dock = t.dark ? step(t, t.background) : toward(t.background, '#ffffff', 60);
    t.derived = Object.assign({}, t.derived, {
      quiet, separator: dimToward(quiet, t.background), ground: step(t, t.background),
      dock_ground: dock, dock_rim: toward(dock, t.dark ? t.foreground : '#ffffff', t.dark ? 14 : 90),
      dock_shadow: t.dark ? '#000000' : t.foreground, band: step(t, dock),
      raised1: step(t, t.background), raised2: step(t, step(t, t.background)),
      dock_depth: t.dark ? [0.55, 0.30] : [0.14, 0.18]
    });
    if (!roles.focus_frame) {
      let f = t.accent, s = 0;
      while (s < 100 && contrast(f, t.background) < 3) { s += 1; f = toward(t.accent, t.dark ? '#ffffff' : '#000000', s); }
      t.derived.focus_frame = f;
    }
    t.name = t.name + '*';
    return t;
  }

  // The port against the dump: every derived surface the rules above can recompute.
  function selfTest() {
    const bad = [];
    for (const t of BM.THEMES) {
      const d = t.derived;
      const quiet = dimToward(t.dim, t.background);
      const dock = t.dark ? step(t, t.background) : toward(t.background, '#ffffff', 60);
      const want = {
        dark: [isDark(t.background), t.dark], quiet: [quiet, d.quiet],
        separator: [dimToward(quiet, t.background), d.separator], ground: [step(t, t.background), d.ground],
        dock_ground: [dock, d.dock_ground], band: [step(t, dock), d.band], raised2: [step(t, step(t, t.background)), d.raised2]
      };
      for (const k in want) if (want[k][0] !== want[k][1]) bad.push(`${t.name}.${k}: js ${want[k][0]} ≠ app ${want[k][1]}`);
    }
    return bad;
  }

  // View ▸ Theme's groups: bateri's own, the adapted dark ones, the adapted light ones.
  const groups = () => [0, 1, 2].map(g => BM.THEMES.filter(t => t.group === g));

  BM.theme = { byName, vars, apply, edited, selfTest, groups, rgb, hex, toward, dimToward, over, mix, contrast, isDark, step, rgba, FOOTING, foot, SELECTED };
})();
