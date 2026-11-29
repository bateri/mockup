// How the dock of a new pane arrives (`[motion] dock_arrival`): the scene of bt-gpu arrival.rs, ported
// number for number. A new pane's dock is empty until the shell speaks: nothing for a moment, then — for
// `ripple` and `dust` — something that moves while it waits, and a short entrance at its first prompt.
// The scene is a function of the clock (Arrival::scene), so a pane drawn again finds it where it stands;
// a frame loop only writes the scene's numbers on what the pane drew (`nodes`).
// What the app draws in a shader (cell_bg.wgsl wave_fragment) is an SVG path here, by the same formula.
(function () {
  const BM = globalThis.BM;
  const { h, svg, T } = BM;

  const SHOW = 0.18, CAP = 3.0, ARRIVAL_MAX = 1.0, RISE_PT = 10, LETTER_CAP = 48, RISE_SECS = 0.22; // SHOW, CAP, ARRIVAL_MAX, RISE_PT, LETTER_CAP, RISE_SECS
  const WAVE_AMP = 1.8, WAVE_FADE_IN = 0.22, WAVE_CALM = 0.30, WAVE_PHASE_SECS = 0.24, WAVE_SETTLE = 0.09; // WAVE_*
  const RING_SPEED = 1600, RING_KICK = 2.4, RING_FADE = 0.17, WAVE_END = 0.56, TONE_AT = 0.20, TONE_SPAN = 0.34; // RING_*, WAVE_END, TONE_*
  const REST_LENGTH = 140, RING_LENGTH = 60, RING_REACH = 90; // cell_bg.wgsl WAVE_REST_LENGTH, WAVE_RING_LENGTH, WAVE_RING_REACH
  const POP_START = 0.3, POP_BACK = 2.2; // glyph_fx.wgsl POP_START, POP_BACK
  // arrival/dust.rs
  const MOTES = 120, ABOVE_PT = 120, FLOOR_PT = 6, DUST_FADE_IN = 0.22, LAND_BASE = 0.020, LAND_SWEEP = 0.160, LAND_RISE = 0.00035, RISE_CAP_PT = 160, FLIGHT = 0.24, GLOW = 0.18, LAND_SHIFT_PT = 10, HOT_AT = 0.40, HOT_SPAN = 0.32, HOT_LENGTH_PT = 150;
  const DUST_END = HOT_AT + HOT_SPAN;
  // How long the mock's shell takes to its first prompt, seconds: a made-up start, about what a login shell takes.
  const PROMPT_SECS = 0.9;

  const WAVED = { waved: true }, WELDED = { welded: true }, WHOLE = { whole: true };
  const drawn = (start, length) => ({ start, length });
  const lineEnd = l => (l.waved ? WAVE_END : l.welded ? DUST_END : l.whole ? 0 : l.start + l.length);
  // The calendars: seconds from the arrival (TYPED, RIPPLED, DUSTED, REDUCED).
  const CAL = {
    type: { pop: true, lettersPop: true, rise: true, band: 0.20, lines: [drawn(0.04, 0.24), drawn(0.09, 0.24)], mark: [0.10, 0.24], letters: [0.16, 0.011, 0.17], caret: [0.06, 0.06] },
    ripple: { pop: true, lettersPop: false, rise: false, band: 0.16, lines: [WAVED, drawn(0.12, 0.24)], wave: true, mark: [0.04, 0.24], letters: [0.20, 0, 0.22], caret: [0.02, 0.06] },
    dust: { pop: true, lettersPop: false, rise: false, band: 0.001, lines: [WELDED, drawn(0.30, 0.24)], dust: true, mark: [0.25, 0.16], letters: [0.33, 0, 0.22], caret: [-0.03, 0.06] },
    reduced: { pop: false, lettersPop: false, rise: false, band: 0.12, lines: [WHOLE, WHOLE], mark: [0, 0.12], letters: [0, 0, 0.12], caret: [0, 0.09] }
  };

  const unit = x => Math.max(0, Math.min(1, x));
  const ease = x => { const k = 1 - unit(x); return 1 - k * k * k; }; // motion::ease_axis, cubic ease-out
  const back = (t, b) => { const k = t - 1; return 1 + (b + 1) * k * k * k + b * k * k; }; // ease_out_back

  // arrival/dust.rs front_at: the share of the width the woven line has reached
  const frontAt = since => unit((since - LAND_BASE - FLIGHT) / LAND_SWEEP);

  function calendarOf(a) { return a.reduce ? CAL.reduced : CAL[a.kind] || CAL.ripple; }

  // Arms the scene on a shell's terminal. `onPrompt` is what the shell says at its prompt (its title).
  function begin(term, redraw, o) {
    const s = (o && o.settings) || {};
    const kind = s.dockArrival || 'ripple';
    if (kind === 'off') { if (o && o.onPrompt) o.onPrompt(); return; }
    const a = term.arrive = { kind, reduce: !!s.reduceMotion, born: performance.now(), arrived: null, ended: false, letters: 0, redraw, onPrompt: o && o.onPrompt, nodes: null };
    const step = () => {
      if (term.arrive !== a || a.ended) return false;
      const now = performance.now();
      if (a.arrived == null && now - a.born >= PROMPT_SECS * 1000) {
        const nodes = a.nodes;
        // a pane nobody is watching is over without playing
        if (!nodes || !nodes.root.isConnected) { finish(term, a); return false; }
        a.arrived = a.born + Math.min(PROMPT_SECS, CAP) * 1000;
        if (a.onPrompt) { a.onPrompt(); redraw(); }
      }
      if (a.arrived != null && (now - a.arrived) / 1000 >= Math.min(endSecs(a), ARRIVAL_MAX)) { finish(term, a); return false; }
      if (a.nodes && a.nodes.root.isConnected) paint(a, now);
      return true;
    };
    const frame = () => { if (step()) a.raf = requestAnimationFrame(frame); };
    a.raf = requestAnimationFrame(frame);
    setTimeout(step, PROMPT_SECS * 1000 + 5);
    setTimeout(step, (PROMPT_SECS + ARRIVAL_MAX) * 1000 + 5);
  }
  function finish(term, a) {
    a.ended = true;
    if (term.arrive === a) term.arrive = null;
    if (a.onPrompt && a.arrived == null) a.onPrompt();
    a.redraw();
  }
  // Anything that finishes the scene: a key, the dock going away.
  function end(term) { const a = term.arrive; if (a) { cancelAnimationFrame(a.raf); finish(term, a); } }

  function endSecs(a) {
    const c = calendarOf(a), [at, step, span] = c.letters;
    let e = Math.max(c.band, c.mark[0] + c.mark[1]);
    if (c.rise) e = Math.max(e, RISE_SECS);
    for (const l of c.lines) e = Math.max(e, lineEnd(l));
    const typed = Math.min(a.letters, LETTER_CAP);
    e = Math.max(e, at + typed * step + span);
    return Math.max(e, at + typed * step + c.caret[0] + c.caret[1]);
  }

  // Arrival::scene at `now` (ms)
  function sceneOf(a, now) {
    const c = calendarOf(a);
    const envelope = w => unit((w - SHOW) / WAVE_FADE_IN) * (1 - unit((w - CAP) / WAVE_CALM));
    if (a.arrived == null) {
      const waited = Math.max(0, (now - a.born) / 1000);
      const wave = c.wave && waited >= SHOW ? { alpha: unit((waited - SHOW) / WAVE_FADE_IN), amp: WAVE_AMP * envelope(waited), phase: waited / WAVE_PHASE_SECS, travel: 0, kick: 0, tone: 0 } : null;
      return { rise: c.rise ? 1 : 0, band: 0, lines: [0, 0], mark: 0, caret: 0, pop: c.pop, lettersPop: c.lettersPop, wave, dust: c.dust && waited >= SHOW ? { waited, since: null } : null, letter: () => 0 };
    }
    const since = Math.max(0, (now - a.arrived) / 1000), waited = Math.max(0, (a.arrived - a.born) / 1000);
    const [at, step, span] = c.letters, typed = Math.min(a.letters, LETTER_CAP);
    const carried = unit((waited - SHOW) / WAVE_FADE_IN);
    const wave = c.wave && since < WAVE_END ? {
      alpha: carried + (1 - carried) * unit(since / c.band), amp: WAVE_AMP * envelope(waited) * Math.exp(-since / WAVE_SETTLE), phase: waited / WAVE_PHASE_SECS,
      travel: RING_SPEED * since, kick: RING_KICK * Math.exp(-since / RING_FADE), tone: unit((since - TONE_AT) / TONE_SPAN)
    } : null;
    return {
      rise: c.rise ? 1 - ease(since / RISE_SECS) : 0, band: unit(since / c.band),
      lines: c.lines.map(l => (l.whole ? 1 : l.waved ? 0 : l.welded ? frontAt(since) : ease((since - l.start) / l.length))),
      mark: unit((since - c.mark[0]) / c.mark[1]), caret: unit((since - (at + typed * step + c.caret[0])) / c.caret[1]),
      pop: c.pop, lettersPop: c.lettersPop, wave, dust: c.dust ? { waited, since } : null,
      letter: col => unit((since - at - Math.min(col, LETTER_CAP) * step) / span)
    };
  }

  // wave_height: how far the line is from its row at window x, points (down is positive)
  function waveHeight(x, w, origin) {
    const front = origin + w.travel, behind = x - front;
    const spread = w.kick * Math.exp(-Math.abs(behind) / RING_REACH) * Math.sin((2 * Math.PI * behind) / RING_LENGTH);
    return w.amp * Math.sin((2 * Math.PI * x) / REST_LENGTH + w.phase) + (behind <= 0 ? spread : 0);
  }
  const REACH = WAVE_AMP + RING_KICK + 2;

  // The dock of a pane whose scene runs: the same parts as at rest, held by the scene. Called by Pane.render.
  // g: { W, dockH, bandTop, L, G, m, originX, shadow (the dock's shadow on the content) }; parts are what it drew.
  function build(root, dock, term, g, parts) {
    const a = term.arrive;
    dock.style.background = 'transparent';
    const nodes = a.nodes = { root, dock, g, shadow: parts.shadow, band: parts.band, rim: parts.rim, mark: parts.mark, caret: parts.caret, letters: parts.letters };
    // the plate and the wave: the plate's top edge is the wave, and the line is drawn on it
    const hgt = g.dockH + REACH;
    const s = svg(g.W, hgt, `0 ${-REACH} ${g.W} ${hgt}`, `position:absolute;left:0;top:${-REACH}px;overflow:visible;pointer-events:none`, [
      { d: '', fill: 'var(--bt-dock)', opacity: 0 },
      { d: '', fill: 'none', stroke: 'var(--bt-rim)', 'stroke-width': 1, opacity: 0 }
    ]);
    nodes.plate = s.firstChild;
    nodes.wave = s.lastChild;
    dock.insertBefore(s, dock.firstChild);
    // the dust: a canvas over the dock's band and the air above it
    if (calendarOf(a).dust) {
      const cv = h('canvas', `position:absolute;left:0;top:${-ABOVE_PT}px;width:${g.W}px;height:${ABOVE_PT + g.dockH}px;pointer-events:none;z-index:1`);
      const k = 2;
      cv.width = g.W * k; cv.height = (ABOVE_PT + g.dockH) * k;
      dock.appendChild(cv);
      nodes.dust = cv;
      nodes.hot = h('div', 'position:absolute;top:0;height:1px;pointer-events:none');
      dock.appendChild(nodes.hot);
      a.motes = a.motes || makeMotes(g.W, g.dockH);
    }
    a.letters = Math.max(a.letters, parts.letters.reduce((n, l) => Math.max(n, l.col + 1), 0));
    paint(a, performance.now());
  }

  // Writes the scene on the parts.
  function paint(a, now) {
    const n = a.nodes, sc = sceneOf(a, now), g = n.g;
    n.dock.style.transform = sc.rise ? `translateY(${RISE_PT * sc.rise}px)` : '';
    // dock_plate_alpha: the scene's fade-in, or the wave's own when that is further along
    const plateA = sc.wave ? Math.max(sc.band, sc.wave.alpha) : sc.band;
    const origin = g.originX + g.L + g.m.w / 2;
    let edge = `M0 0L${g.W} 0`;
    if (sc.wave) {
      edge = '';
      for (let x = 0; x <= g.W; x += 2) edge += `${x ? 'L' : 'M'}${x} ${waveHeight(g.originX + x, sc.wave, origin).toFixed(2)}`;
      edge += `L${g.W} ${waveHeight(g.originX + g.W, sc.wave, origin).toFixed(2)}`;
    }
    n.plate.setAttribute('d', `${edge}L${g.W} ${g.dockH}L0 ${g.dockH}Z`);
    n.plate.setAttribute('opacity', plateA);
    n.shadow.style.opacity = plateA;
    // the line: from the quiet tone to its own as it goes flat
    if (sc.wave) {
      n.wave.setAttribute('d', edge);
      n.wave.style.stroke = `color-mix(in srgb, var(--bt-rim) ${Math.round(sc.wave.tone * 100)}%, ${T.quiet})`;
      n.wave.setAttribute('opacity', sc.wave.alpha);
    } else n.wave.setAttribute('opacity', 0);
    n.rim.style.width = sc.lines[0] * 100 + '%';
    n.rim.style.opacity = sc.band;
    n.band.style.width = sc.lines[1] * 100 + '%';
    n.band.style.opacity = sc.band;
    entrance(n.mark, sc.mark, sc.pop);
    if (n.caret) n.caret.style.opacity = sc.caret;
    for (const l of n.letters) entrance(l.el, sc.letter(l.col), sc.lettersPop);
    if (n.dust) paintDust(a, sc, g);
  }
  // How the › and a letter come in: `pop` grows from 0.3 with a small overshoot, else a plain fade.
  function entrance(el, p, pop) {
    if (!el) return;
    if (p >= 1) { el.style.opacity = ''; el.style.transform = ''; return; }
    if (!pop) { el.style.opacity = p; return; }
    el.style.opacity = ease(p);
    el.style.transformOrigin = 'center';
    el.style.transform = `scale(${POP_START + (1 - POP_START) * back(p, POP_BACK)})`;
  }

  // ── the dust ── A mote is a function of its index: place, depth and wandering from a seeded generator.
  // About a third gather in three loose clouds, the rest are scattered; most are small and far, a few near,
  // large and soft. (The app's generator and glints are finer; this keeps its counts, zone and landing.)
  function makeMotes(W, dockH) {
    let seed = 0x2f6e2b1;
    const r = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const zone = ABOVE_PT + dockH - FLOOR_PT;
    const clouds = [[0.2, 0.6], [0.55, 0.75], [0.85, 0.5]];
    return Array.from({ length: MOTES }, (_, i) => {
      const inCloud = i % 3 === 0, c = clouds[i % clouds.length];
      const x = inCloud ? (c[0] + (r() - 0.5) * 0.18) * W : r() * W;
      const y = (inCloud ? c[1] + (r() - 0.5) * 0.3 : r()) * zone;
      const near = r() < 0.08;
      return { x, y, size: near ? 1.6 + r() * 1.2 : 0.5 + r() * 0.6, depth: near ? 0.35 + r() * 0.2 : 0.25 + r() * 0.5, sway: 4 + r() * 10, rate: 0.3 + r() * 0.6, at: r() * 6.28, glint: r() * 6.28 };
    });
  }
  function paintDust(a, sc, g) {
    const cv = a.nodes.dust, ctx = cv.getContext('2d'), k = cv.width / g.W;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, g.W, ABOVE_PT + g.dockH);
    const tones = getComputedStyle(cv);
    ctx.fillStyle = tones.getPropertyValue('--bt-dim').trim() || '#909093';
    const d = sc.dust;
    if (d && a.motes) {
      const fade = unit((d.waited - SHOW) / DUST_FADE_IN);
      for (const m of a.motes) {
        const t = d.waited;
        const x0 = m.x + Math.sin(t * m.rate + m.at) * m.sway, y0 = m.y + Math.cos(t * m.rate * 0.8 + m.at) * m.sway * 0.6;
        const glint = 0.7 + 0.3 * Math.sin(t * 2 + m.glint);
        let x = x0, y = y0, alpha = m.depth * glint * fade;
        if (d.since != null) {
          const height = Math.max(0, ABOVE_PT - y0);
          const turn = LAND_BASE + LAND_SWEEP * unit(x0 / g.W) + LAND_RISE * Math.min(height, RISE_CAP_PT);
          const p = ease((d.since - turn) / FLIGHT);
          x = x0 + LAND_SHIFT_PT * p;
          y = y0 + (ABOVE_PT - y0) * p;
          if (d.since > turn + FLIGHT) alpha *= 1 - unit((d.since - turn - FLIGHT) / GLOW);
        }
        if (alpha <= 0) continue;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(x, y, m.size, 0, 6.2832);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    // the woven line's lit tip: it trails the front, and fades once the line is whole
    const hot = a.nodes.hot;
    if (d && d.since != null && d.since < DUST_END) {
      const front = frontAt(d.since) * g.W, fade = 1 - unit((d.since - HOT_AT) / HOT_SPAN), len = Math.min(HOT_LENGTH_PT, front);
      hot.style.left = front - len + 'px';
      hot.style.width = len + 'px';
      hot.style.opacity = fade;
      hot.style.background = `linear-gradient(to right, transparent, ${T.accent})`;
    } else hot.style.opacity = 0;
  }

  BM.Arrival = { begin, end, build, SHOW, CAP, PROMPT_SECS };
})();
