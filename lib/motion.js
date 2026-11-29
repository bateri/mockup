// The glide of what a pane draws (bt-gpu motion.rs), in its numbers: the content's offset, the dock
// band's extra height and the caret. A live pane holds one of these on its terminal; a picture of a pane
// (a card, the big view) draws the targets and never comes here.
//
// - The content flows up as it arrives. The offset (Motion::sync_origin, scroll_in) is kept here as the
//   distance to its target, in rows: a new row adds one to it from where it stands and it glides back to
//   zero, under the dock's edge and into place. A full grid slides like a filling one, and a burst lands
//   at most a screen low (the ceiling), so `seq 1 200` shows its last screen gliding in. Screenfuls that
//   go on past BURST_WINDOW are a stream, and a stream does not slide.
// - Only arriving slides. Content that shrinks snaps, because coming down reads as falling, unless what
//   comes down is history closing the gap above (`filled`) or the band moved in the same frame.
// - The band (Motion::sync_band) glides both ways; the grid's foot and the band's top move together
//   (`set_origin` in link.rs: origin − band).
// - The caret (Motion::sync) travels by itself in the pane's cells, between the dock and the grid too:
//   what moves under it does not move it.
// - The first frame, the wheel and geometry sit at the target at once. `cursor_motion = "snap"` turns all
//   of it off; Reduce Motion snaps the offset and the band and turns the caret into a 90 ms fade.
(function () {
  const BM = globalThis.BM;

  // motion.rs: chosen numbers, the same ones
  const OMEGA = 30; // the spring, rad/s; critically damped, so nothing overshoots
  const POS_EPSILON = 0.02, VEL_EPSILON = 0.2; // settled: cells, cells/s, asked together
  const TIME_CEILING = 0.7; // the belt, s
  const DT_MAX = 0.1; // a frame's step at most, s
  const EASE_DURATION = 0.18, FADE_DURATION = 0.09; // s
  const BURST_WINDOW = EASE_DURATION; // how long screenfuls still count as one burst

  // Motion::mode: snap stands above Reduce Motion; origin_mode: the offset never fades, it snaps.
  const modeOf = s => s.cursorMotion === 'snap' ? 'snap' : s.reduceMotion ? 'fade' : s.cursorMotion === 'ease' ? 'ease' : 'spring';
  const originMode = s => { const m = modeOf(s); return m === 'fade' ? 'snap' : m; };

  // critically_damped: the closed form, right for any step; spring_axis: a move that would cross the
  // target stops on it (the velocity kept in flight can carry past).
  function springAxis(d, v, dt) {
    const c = v + OMEGA * d, decay = Math.exp(-OMEGA * dt);
    const after = (d + c * dt) * decay, vel = (c - OMEGA * (d + c * dt)) * decay;
    return d !== 0 && (d < 0) !== (after < 0) ? [0, 0] : [after, vel];
  }
  // ease_axis: 1 − (1−t)³
  const eased = t => 1 - Math.pow(1 - t, 3);
  const axisSettled = (d, v) => Math.abs(d) <= POS_EPSILON && Math.abs(v) <= VEL_EPSILON;

  // A slide's `d` is its distance to the target (the offset's and the band's): rows.
  const rest = () => ({ d: 0, vel: 0, from: 0, elapsed: 0 });
  function step(slide, mode, dt) {
    slide.elapsed += dt;
    if (mode === 'ease') slide.d = slide.from * (1 - eased(Math.min(1, slide.elapsed / EASE_DURATION)));
    else if (mode === 'spring') [slide.d, slide.vel] = springAxis(slide.d, slide.vel, dt);
    const done = mode === 'ease' ? slide.elapsed >= EASE_DURATION || slide.from === 0
      : mode === 'spring' ? slide.elapsed >= TIME_CEILING || axisSettled(slide.d, slide.vel) : true;
    if (done) { slide.d = 0; slide.vel = 0; slide.from = 0; }
  }
  // From where it stands: the road starts again, the spring keeps its velocity.
  function retake(slide, d) { slide.d = d; slide.from = d; slide.elapsed = 0; }
  const moving = slide => !!slide && slide.d !== 0;

  // The caret: two axes in cells, its target in the same space (State).
  function stepCaret(c, mode, dt) {
    c.elapsed += dt;
    c.since += dt;
    if (mode === 'ease') {
      const t = eased(Math.min(1, c.elapsed / EASE_DURATION));
      c.pos = [0, 1].map(i => c.from[i] + (c.target[i] - c.from[i]) * t);
    } else if (mode === 'spring') {
      [0, 1].forEach(i => {
        const [after, vel] = springAxis(c.pos[i] - c.target[i], c.vel[i], dt);
        c.pos[i] = c.target[i] + after;
        c.vel[i] = vel;
      });
    }
    if (!caretMoving(c, mode)) { c.pos = c.target.slice(); c.vel = [0, 0]; c.from = c.target.slice(); }
  }
  function caretMoving(c, mode) {
    if (!c) return false;
    const same = c.from[0] === c.target[0] && c.from[1] === c.target[1];
    if (mode === 'snap') return false;
    if (mode === 'fade') return c.elapsed < FADE_DURATION;
    if (mode === 'ease') return c.elapsed < EASE_DURATION && !same;
    return c.elapsed < TIME_CEILING && !(axisSettled(c.pos[0] - c.target[0], c.vel[0]) && axisSettled(c.pos[1] - c.target[1], c.vel[1]));
  }

  // Elapsed time goes to the old road before a new target is set (the order in link.rs).
  function advance(M, now) {
    const dt = M.at == null ? 0 : Math.max(0, Math.min((now - M.at) / 1000, DT_MAX));
    M.at = now;
    if (M.run != null) M.run += dt;
    const om = originMode(M.s);
    if (M.origin) step(M.origin, om, dt);
    if (M.band) step(M.band, om, dt);
    if (M.caret) stepCaret(M.caret, modeOf(M.s), dt);
  }

  // One live frame's content: `n` the grid's rows, `rows` a screen of them, `scroll` how far up from the
  // newest, `band` the band's extra height in rows, `geometry` anything that makes this a different grid.
  // Returns how far under its place the grid is drawn, rows.
  function sync(term, o) {
    const M = term.motion || (term.motion = {});
    M.s = o.settings;
    advance(M, performance.now());
    const om = originMode(M.s);
    const scrolled = M.scroll !== o.scroll, reshaped = M.geometry !== o.geometry;
    const snapped = reshaped || om === 'snap';
    M.jumped = scrolled || reshaped; // the caret's own snap: it still fades under Reduce Motion

    // Motion::sync_band: no direction rule, and the wheel does not snap it
    const bandChanged = !!M.band && M.bandTarget !== o.band;
    if (!M.band || snapped) M.band = rest();
    else if (bandChanged) retake(M.band, M.band.d + M.bandTarget - o.band);
    M.bandTarget = o.band;

    // scroll_in, then sync_origin
    const grew = M.n == null ? 0 : o.n - M.n;
    const screenful = grew >= o.rows;
    if (screenful) { if (M.run == null) M.run = 0; } else M.run = null;
    const stream = screenful && M.run >= BURST_WINDOW;
    // `filled`: the gap that opens is closed by history; with none left (`clear`) nothing comes down
    const filled = o.n >= o.rows;
    if (!M.origin || scrolled || snapped || o.scroll > 0) M.origin = rest();
    else if (grew > 0) {
      if (stream) M.origin = rest();
      else retake(M.origin, Math.max(M.origin.d, Math.min(M.origin.d + grew, o.rows)));
    } else if (grew < 0) {
      if (filled || bandChanged) retake(M.origin, M.origin.d + grew);
      else M.origin = rest();
    }
    M.n = o.n;
    M.scroll = o.scroll;
    M.geometry = o.geometry;
    return M.origin.d - M.band.d;
  }

  // Motion::sync's caret half, once the frame knows where it stands (`at`: pane pixels; null: no caret).
  function syncCaret(term, at, m) {
    const M = term.motion;
    if (!M) return;
    if (!at) { M.caret = null; return; }
    const target = [at.x / m.w, at.y / m.h];
    const mode = modeOf(M.s);
    const c = M.caret;
    if (c && mode !== 'snap' && !M.jumped) {
      if (c.target[0] !== target[0] || c.target[1] !== target[1]) {
        // a move after a pause fades in again; moves in a stream keep the caret lit
        const resumed = c.since >= FADE_DURATION;
        c.since = 0;
        c.from = c.pos.slice();
        c.target = target;
        if (mode !== 'fade' || resumed) c.elapsed = 0;
        if (mode === 'fade') c.pos = target.slice();
      }
    } else M.caret = { pos: target.slice(), vel: [0, 0], from: target.slice(), target, elapsed: FADE_DURATION, since: 0 };
  }

  // What each frame moves: the content's layer, the dock's plate and edge, the shadow, the caret.
  function paint(M) {
    const e = M.els;
    if (!e) return;
    const cell = e.cellH;
    const band = M.band ? M.band.d : 0, origin = M.origin ? M.origin.d : 0;
    if (e.flow) e.flow.style.transform = origin - band ? `translateY(${Math.round((origin - band) * cell)}px)` : '';
    // the band's top, against where the dock is laid out: the text stays at its place, the plate moves
    // and the text never rises over the plate's top (`dock_lift`)
    const lower = -Math.round(band * cell);
    if (e.dock) {
      e.dock.style.clipPath = lower > 0 ? `inset(${lower}px 0 0 0)` : '';
      if (e.plate) e.plate.style.height = lower < 0 ? -lower + 'px' : '0';
      if (e.edge) e.edge.style.top = lower + 'px';
    }
    if (e.shadow) e.shadow.style.transform = lower ? `translateY(${lower}px)` : '';
    const c = M.caret;
    if (e.caret && c) {
      const mode = modeOf(M.s);
      const dx = (c.pos[0] - c.target[0]) * e.cellW, dy = (c.pos[1] - c.target[1]) * cell;
      e.caret.style.transform = dx || dy ? `translate(${dx}px,${dy}px)` : '';
      // only while it fades: a new shell's arrival owns the caret's opacity otherwise
      if (mode === 'fade' && c.elapsed < FADE_DURATION) e.caret.style.opacity = c.elapsed / FADE_DURATION;
      else if (mode === 'fade' && e.caret.style.opacity && !term_arriving(M)) e.caret.style.opacity = '';
    }
  }

  const term_arriving = M => !!(M.els && M.els.arriving);
  const settled = M => !moving(M.origin) && !moving(M.band) && !caretMoving(M.caret, modeOf(M.s));

  // The elements of the frame just drawn: put them where the slide stands and keep them moving.
  function bind(term, els) {
    const M = term.motion;
    if (!M) return;
    M.els = els;
    paint(M);
    if (M.raf != null || settled(M)) return;
    const tick = () => {
      M.raf = null;
      advance(M, performance.now());
      paint(M);
      if (!settled(M)) M.raf = requestAnimationFrame(tick);
    };
    M.raf = requestAnimationFrame(tick);
  }

  // The alternate screen and a program's own screen: no slide; what comes back sits at its place.
  function drop(term) { term.motion = null; }

  BM.Motion = { sync, syncCaret, bind, drop, OMEGA, EASE_DURATION };
})();
