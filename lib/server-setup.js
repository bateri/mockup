// The first `ssh` to a server bateri has not set up (set 099): the login is ssh's own, in the grid; then the
// pane's dock asks and bateri goes up there, in the upload's row (bt-core dock.rs, dock/footer.rs, shell.rs
// `Transfer`; the pane's keys in bt-shell-macos setup_row.rs).
//
//   ask      Set up bateri on rasp? Terminals here keep running if the connection drops.  [Plain ssh Esc] [Set Up Enter]
//   putting  rasp  ↑ bateri  1.4 / 2.7 MB                                                              [Cancel Esc]
//   done     rasp  ✓ Set up · terminals here keep running
//
// The question names the server in its words, in the host's mark (`info` on an unmarked host); its edge and its
// light are the mark too. While bateri goes up the top edge is the bar (filled `info`, the empty track the
// mark on a marked host and the dock's rim on an unmarked one) and the light is as wide as the filled part.
// The end is `success` for DONE_FOR, then the server's own dock. A narrow row gives up, in order: the
// question's second sentence, the keys' names, then the words clip; the buttons never drop.
//
// Driven by events: { type: 'serverSetup', scene: 'login' | 'ask' | 'putting' | 'done' | 'plain', host, mark, tab }.
// Enter and Esc answer while the selected tab's pane asks or sets up; nothing else it types reaches the terminal.
(function () {
  const BM = globalThis.BM;
  const { h, T } = BM;
  const DONE_FOR = 2200;   // setup_row.rs DONE_FOR
  const GUARD = 400;       // setup_row.rs GUARD: a key sooner than this after the question answers nothing
  // the mock's upload: about one connection through a proxy and kablo's aarch64 binary after it
  const PUT_MS = 3600;
  const SIZE_MB = 2.7;
  const GAP = 2;                                 // footer.rs GAP: between the row's words and its buttons
  const BUTTON_PAD = 1, BUTTON_GAP = 1;          // footer.rs
  const ASK_BEFORE_HOST = 'Set up bateri on ';   // shell.rs Transfer::ASK_BEFORE_HOST
  const DONE = ['✓ Set up · terminals here keep running', '✓ Set up'];   // shell.rs Transfer::DONE
  const RADIUS = 0.22;                           // of the cell's height: frame.rs SELECTION_RADIUS
  const BUTTON_ALPHA = { idle: [0.16, 0.38], hover: [0.34, 0.7] };   // frame.rs button_alpha
  const said = () => (BM.demos && BM.demos.serverSetup) || { host: 'server' };
  const ST = { mock: null, timer: null };

  const len = s => Array.from(s).length;
  const ask = host => `${ASK_BEFORE_HOST}${host}? Terminals here keep running if the connection drops.`;
  const putting = share => `↑ bateri  ${(share * SIZE_MB).toFixed(1)} / ${SIZE_MB} MB`;

  // The row at `cols` columns, as footer.rs plans it: the words (segments of [text, role]) and the buttons'
  // column spans, the last ending at the row's edge. Pure, so its strings can be held against dock.rs's tests.
  function layout(stage, host, cols, share) {
    const buttons = stage === 'ask' ? [['Plain ssh', 'Esc', 'plain'], ['Set Up', 'Enter', 'setUp']] : stage === 'putting' ? [['Cancel', 'Esc', 'plain']] : [];
    const width = keys => buttons.reduce((n, [label, key]) => n + BUTTON_PAD + len(label) + (keys ? 1 + len(key) : 0) + BUTTON_PAD, 0) + Math.max(0, buttons.length - 1) * BUTTON_GAP;
    const words = stage === 'ask' ? (() => { const all = ask(host); return [all, all.slice(0, all.indexOf('? ') + 1)]; })() : stage === 'done' ? DONE : [putting(share)];
    const head = stage === 'ask' ? 0 : len(host);
    const tail = (w, whole) => (stage === 'ask' ? len(w) : stage === 'done' || whole ? 2 + len(w) : 0);
    const full = head + tail(words[0], true), core = head + tail(words[words.length - 1], false);
    // the whole words, then the shortest with the keys, then without; past that the words give way to the buttons
    const fits = (lead, keys) => lead + (lead > 0 ? GAP : 0) + width(keys) <= cols;
    let keys = true;
    if (!fits(full, true) && !fits(core, true)) {
      keys = false;
      if (!buttons.length) keys = true;
    }
    const budget = Math.max(0, buttons.length ? cols - width(keys) - GAP : cols);
    // the words: the longest that fits, else the last clipped with `…`
    const pick = room => words.find(w => len(w) <= room);
    const clip = (w, room) => (room <= 0 ? '' : Array.from(w).slice(0, room - 1).join(''));
    const segs = [];
    if (stage === 'ask') {
      const w = pick(budget);
      const text = w || clip(words[words.length - 1], budget);
      const at = len(ASK_BEFORE_HOST);
      const chars = Array.from(text);
      segs.push([chars.slice(0, at).join(''), 'fg'], [chars.slice(at, at + len(host)).join(''), 'mark'], [chars.slice(at + len(host)).join(''), 'fg']);
      if (!w && budget > 0) segs.push(['…', 'dim']);
    } else if (len(host) <= budget) {
      const rest = budget - len(host) - 2;
      const tone = stage === 'done' ? 'success' : 'dim';
      segs.push([host + '  ', 'mark']);
      const w = stage === 'done' ? pick(rest) : len(words[0]) <= rest ? words[0] : null;
      if (w) segs.push([w, tone]);
      else if (rest > 0) segs.push([clip(words[words.length - 1], rest), tone], ['…', 'dim']);
    }
    const spans = [];
    let col = cols - width(keys);
    for (const [label, key, act] of buttons) {
      const w = BUTTON_PAD + len(label) + (keys ? 1 + len(key) : 0) + BUTTON_PAD;
      spans.push({ label, key: keys ? key : '', act, start: col, end: col + w });
      col += w + BUTTON_GAP;
    }
    return { segs: segs.filter(s => s[0]), buttons: spans };
  }
  // The row as text, the way dock.rs's tests read it.
  function text(stage, host, cols, share) {
    const { segs, buttons } = layout(stage, host, cols, share);
    const row = Array(cols).fill(' ');
    let at = 0;
    for (const [t] of segs) for (const ch of Array.from(t)) row[at++] = ch;
    for (const b of buttons) Array.from(b.label + (b.key ? ' ' + b.key : '')).forEach((ch, i) => { row[b.start + BUTTON_PAD + i] = ch; });
    return row.join('').replace(/\s+$/, '');
  }

  // ── the scene ──
  const share = setup => Math.min(1, (Date.now() - setup.at) / PUT_MS);
  const redraw = () => { if (ST.mock) ST.mock.redraw(); };
  // the selected pane's terminal while its row asks or sets up
  const asking = () => {
    const term = ST.mock && ST.mock.termOf();
    const setup = term && term.remote && term.remote.setup;
    return setup && (setup.stage === 'ask' || setup.stage === 'putting') ? term : null;
  };
  function scene(ev, mock, tab) {
    ST.mock = mock;
    clearTimeout(ST.timer);
    const term = mock.termOf(tab.id);
    const host = ev.host || said().host;
    const s = ev.scene || 'ask';
    // the ssh the person typed: a running block, its output ssh's own login and nothing more until the server's
    // terminal is shown (bateri's own login opens no shell)
    let block = term.blocks.find(b => b.state === 'running' && b.cmd === 'ssh ' + host);
    if (!block) { block = { cmd: 'ssh ' + host, state: 'running', started: Date.now(), out: [] }; term.blocks.push(block); }
    term.input = { text: '' };
    const user = said().user || BM.term.identity().user;
    if (!term.remote || term.remote.host !== host) term.remote = { host, user, path: `/home/${user}` };
    term.remote.mark = ev.mark || null;
    const login = `${user}@${host}'s password: `;
    block.out = s === 'login' ? [[[login, 'fg'], ['', 'caret']]] : [login];
    delete term.remote.setup;
    // no shell of the server's yet: only Plain ssh shows one now, a setup at its end
    term.busy = s !== 'plain';
    if (s === 'ask' || s === 'putting' || s === 'done') term.remote.setup = { stage: s, at: Date.now() };
    if (mock.win.o.sel !== tab.id) mock.win.select(tab.id);
    redraw();
    flow(term);
  }
  // The setup runs by itself: the bar fills, the end stays DONE_FOR, then the server's dock.
  function flow(term) {
    clearTimeout(ST.timer);
    const setup = term.remote && term.remote.setup;
    if (!setup) return;
    // the row is still this one: an answer, another scene or the end of the ssh may have taken it
    const current = () => term.remote && term.remote.setup === setup;
    if (setup.stage === 'putting') {
      ST.timer = setTimeout(() => {
        if (!current()) return;
        if (share(setup) >= 1) term.remote.setup = { stage: 'done', at: Date.now() };
        redraw();
        flow(term);
      }, 60);
    } else if (setup.stage === 'done') {
      ST.timer = setTimeout(() => { if (current()) { delete term.remote.setup; term.busy = false; redraw(); } }, DONE_FOR);
    }
  }
  function answer(act, term) {
    if (act === 'setUp') term.remote.setup = { stage: 'putting', at: Date.now() };
    else { delete term.remote.setup; term.busy = false; }
    redraw();
    flow(term);
  }

  // ── its parts on the dock ──
  if (!document.getElementById('ss-style')) {
    const st = document.createElement('style');
    st.id = 'ss-style';
    st.textContent = `.ss-btn{position:absolute;box-sizing:border-box;cursor:pointer;background:var(--ss-f0);box-shadow:inset 0 0 0 var(--ss-w) var(--ss-b0)}
      .ss-btn:hover{background:var(--ss-f1);box-shadow:inset 0 0 0 var(--ss-w) var(--ss-b1)}`;
    document.head.appendChild(st);
  }
  // The light the edge casts up into the content (frame.rs dock_shadows: SHADOW_PT, dock_depth's glow,
  // the shadow's falloff), as wide as `width`.
  const glow = (color, width) => h('div', `position:absolute;left:0;bottom:100%;height:12px;width:${width};pointer-events:none;background:linear-gradient(to top,${[0, 0.25, 0.5, 0.75, 1].map(k => `color-mix(in srgb, ${color} calc(var(--bt-dock-glow) * ${+((1 - k) * (1 - k) * 100).toFixed(2)}%), transparent) ${k * 100}%`).join(',')})`);
  // Draws the first connection's row on a remote dock (pane.js) and gives back its top edge.
  function draw(dock, term, m, cols, L, G) {
    const setup = term.remote.setup;
    const mark = BM.remoteTone(term.remote.mark);
    const f = setup.stage === 'putting' ? share(setup) : 1;
    let edge;
    if (setup.stage === 'putting') {
      edge = h('div', `position:absolute;left:0;right:0;top:0;height:1px;background:${term.remote.mark ? mark : 'var(--bt-rim)'}`);
      edge.appendChild(h('div', `position:absolute;left:0;top:0;bottom:0;width:${(f * 100).toFixed(2)}%;background:${T.info}`));
    } else edge = h('div', `position:absolute;left:0;right:0;top:0;height:1px;background:${setup.stage === 'done' ? T.success : mark}`);
    dock.appendChild(edge);
    dock.appendChild(glow(setup.stage === 'done' ? T.success : setup.stage === 'putting' ? T.info : mark, (f * 100).toFixed(2) + '%'));
    const plan = layout(setup.stage, term.remote.host, cols, f);
    const x = col => L + col * m.ctxW;
    for (const b of plan.buttons) {
      const [f0, b0] = BUTTON_ALPHA.idle, [f1, b1] = BUTTON_ALPHA.hover;
      const el = h('div', `left:${Math.round(x(b.start))}px;top:${G}px;width:${Math.round(x(b.end)) - Math.round(x(b.start))}px;height:${m.h}px;border-radius:${(RADIUS * m.h).toFixed(1)}px;--ss-w:${m.rule}px;--ss-f0:${BM.ink(mark, f0)};--ss-b0:${BM.ink(mark, b0)};--ss-f1:${BM.ink(mark, f1)};--ss-b1:${BM.ink(mark, b1)}`, { class: 'ss-btn' });
      el.addEventListener('mousedown', e => { e.preventDefault(); e.stopPropagation(); answer(b.act, term); });
      dock.appendChild(el);
    }
    // the words, then each button's label (foreground) and key (dim) one column inside its fill
    const segs = plan.segs.map(([t, role]) => [t, role === 'mark' ? mark : role]);
    let at = segs.reduce((n, s) => n + len(s[0]), 0);
    for (const b of plan.buttons) {
      segs.push([' '.repeat(Math.max(0, b.start + BUTTON_PAD - at)), 'fg'], [b.label, 'fg']);
      if (b.key) segs.push([' ' + b.key, 'dim']);
      at = b.start + BUTTON_PAD + len(b.label) + (b.key ? 1 + len(b.key) : 0);
    }
    const row = BM.Pane.ctxRow(segs, [], m, cols, L, G);
    row.style.pointerEvents = 'none';
    dock.appendChild(row);
    return edge;
  }

  // Enter is Set Up and Esc Plain ssh while the row asks (not sooner than GUARD); Esc stops the setup.
  // The terminal waits for the answer: nothing else typed reaches it.
  addEventListener('keydown', e => {
    const term = asking();
    if (!term || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    e.preventDefault();
    e.stopPropagation();
    const setup = term.remote.setup;
    if (e.repeat) return;
    if (setup.stage === 'ask' && Date.now() - setup.at < GUARD) return;
    if (e.key === 'Enter' && setup.stage === 'ask') answer('setUp', term);
    else if (e.key === 'Escape') answer('plain', term);
  }, true);

  BM.serverSetup = { scene, draw, layout, text, DONE_FOR };
})();
