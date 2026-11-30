// The colours the pen pictures are drawn in: the Palette of pencere-drive's shot driver
// (pencere/kit/drive/src/shot.rs, Palette::Dark and Palette::Light, which every pen's page_shots.rs picks
// per picture), as bateri themes. For `make compare` alone: stage-pen.js loads it for `theme=pen-dark` and
// `theme=pen-light`; a site or a window of the maket never does, so what they show does not change.
(function () {
  const T = BM.theme;
  const DARK = ["#484f58", "#ff7b72", "#3fb950", "#d29922", "#58a6ff", "#bc8cff", "#39c5cf", "#b1bac4", "#6e7681", "#ffa198", "#56d364", "#e3b341", "#79c0ff", "#d2a8ff", "#56d4dd", "#f0f6fc"];
  const LIGHT = ["#24292f", "#cf222e", "#116329", "#4d2d00", "#0969da", "#8250df", "#1b7c83", "#6e7781", "#57606a", "#a40e26", "#1a7f37", "#633c01", "#218bff", "#a475f9", "#3192aa", "#8c959f"];
  const make = (name, base, ground, ink, dim, accent, ansi) => {
    // Role::Selection is the ground a third of the way (0.3) to the accent.
    const t = T.edited(base, {
      background: ground, foreground: ink, dim, accent, cursor: accent, selection: T.mix(ground, accent, 0.3),
      success: ansi[2], error: ansi[1], warning: ansi[3], info: accent, ansi,
    });
    t.name = name;
    t.title = name;
    return t;
  };
  BM.THEMES.push(
    make("pen-dark", "bateri", "#0d1117", "#c9d1d9", "#8b949e", "#58a6ff", DARK),
    make("pen-light", "bateri-light", "#ffffff", "#1f2328", "#656d76", "#0969da", LIGHT),
  );
})();
