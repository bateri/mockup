// The first connection's question on a plate of its own: a trial over bateri/server-setup.js (set 099, Decision 13
// reopened). While bateri asks, the dock's row grows into a plate that says what bateri is, what it leaves on
// the server and what each answer does; on the answer it goes back to one row, today's setup row.
//
//   Set up bateri on rasp?
//   Terminals here keep running if the connection drops.
//   It goes in your account there (~/.local/share/bateri) and needs no root. Remove it any time from the Shell menu.
//   Plain ssh keeps rasp plain from now on. For every server: Settings ▸ Servers.   [Plain ssh Esc] [Set Up ⌘Enter]
//
// - One decision, this server's: both answers write the same thing whatever else is on screen. Every server's
//   default stays in Settings ▸ Servers (Ask first / Auto / Off), where widening it is the person's own step
//   (bateri's SETTINGS_ONLY rule); the plate only says where. A first try put that choice on the plate and
//   wrote it with either answer: Auto, then Esc, turned on setup for every server with no ⌘ at all.
// - Height: the plate is the dock. pane.js asks `lift` for its extra height, and the dock's own band glide
//   (motion.js, motion.rs's spring) carries it up with the grid's foot, and down again on the answer.
// - Keys: ⌘Enter sets up (the server programs card's install key too), Esc is plain ssh. Enter alone and
//   letters do nothing; Enter points at ⌘Enter. An answer comes no sooner than GUARD after the plate is up
//   and never from a held key; the buttons light up when they can answer.
// - Narrow: the words wrap; past CAP of the pane the removal sentence, the pointer to Settings, then the
//   benefit sentence give way, and the keys' names drop before any control. Controls never drop: the buttons
//   stay at the bottom right, where today's row has them and where the setup's Cancel comes.
// - Motion: the plate rises on the band's spring; the lines come in after it (IN_MS, a small stagger), its
//   light comes on as it settles. On the answer the plate's words fade (OUT_MS) while the plate goes down,
//   clipped to it, and its bottom row is the setup's row at once. Reduce Motion and `snap`: no fades.
//
// Open: stage.html?variant=bateri/server-question (the moments beside the window), or
// index.html?variant=bateri/server-question (A today's row, B this). &shot=1 leaves the moments out.
(function () {
  'use strict';
  const BM = globalThis.BM;
  const { h, T } = BM;
  const base = Object.assign({}, BM.serverSetup);
  const q = new URLSearchParams(location.search);
  const SHOT = q.get('shot') === '1';
  // in the playground's B window (index.html) the playground drives the scenes: no list, nothing plays by itself
  const EMBED = parent !== window;

  const GUARD = 400;       // setup_row.rs GUARD
  const IN_MS = 240;       // the house's base for a new motion (bateri's design rules)
  const OUT_MS = 150;
  const CAP = 0.48;        // the plate's share of the pane, at most
  const BUTTON_PAD = 1, BUTTON_GAP = 1, GAP = 2;   // footer.rs
  const RADIUS = 0.22;                             // frame.rs SELECTION_RADIUS
  const BUTTON_ALPHA = { idle: [0.16, 0.38], hover: [0.34, 0.7] };   // frame.rs button_alpha
  const EASE = 'cubic-bezier(.2,.8,.2,1)';
  // what Plain ssh does (it writes the host's `integration = false`) and where every server's default is
  const KEEPS = host => `Plain ssh keeps ${host} plain from now on.`;
  const EVERY = 'For every server: Settings ▸ Servers.';
  const SETTINGS = 'Settings ▸ Servers';
  const BENEFIT = 'Terminals here keep running if the connection drops.';
  const WHERE = 'It goes in your account there (~/.local/share/bateri) and needs no root.';
  const UNDO = 'Remove it any time from the Shell menu.';
  const PATH = '~/.local/share/bateri';

  const ST = { mock: null, reduce: false, ghost: null, timers: [] };
  const len = s => Array.from(s).length;
  const redraw = () => { if (ST.mock) ST.mock.redraw(); };

  if (!document.getElementById('sq-style')) {
    const st = document.createElement('style');
    st.id = 'sq-style';
    st.textContent = `
      @keyframes sqIn { from { opacity: 0; transform: translateY(6px) } to { opacity: 1; transform: none } }
      @keyframes sqOut { from { opacity: 1; transform: none } to { opacity: 0; transform: translateY(4px) } }
      @keyframes sqGlow { from { opacity: 0 } to { opacity: 1 } }
      @keyframes sqNudge { 0% { opacity: 0 } 25% { opacity: 1 } 100% { opacity: 0 } }`;
    document.head.appendChild(st);
  }

  // Words into lines of at most `cols` columns, broken at spaces.
  function lines(text, cols) {
    const out = [];
    let line = '';
    for (const word of text.split(' ')) {
      const next = line ? line + ' ' + word : word;
      if (len(next) <= cols || !line) line = next;
      else { out.push(line); line = word; }
    }
    if (line) out.push(line);
    return out.flatMap(l => (len(l) <= cols ? [l] : Array.from({ length: Math.ceil(len(l) / cols) }, (_, i) => Array.from(l).slice(i * cols, (i + 1) * cols).join(''))));
  }

  // ── the plate's plan: where each part stands, in the dock's pixels and the context row's columns ──
  function plan(term, m, cols, H, G) {
    const host = term.remote.host;
    const half = Math.round(G / 2);
    const gridCols = Math.max(8, Math.floor((cols * m.ctxW) / m.w));
    const btns = [['Plain ssh', 'Esc', 'plain'], ['Set Up', '⌘Enter', 'setUp']];
    const bw = keys => btns.reduce((n, [l, k]) => n + BUTTON_PAD + len(l) + (keys ? 1 + len(k) : 0) + BUTTON_PAD, 0) + (btns.length - 1) * BUTTON_GAP;
    const keys = bw(true) <= cols;
    // what the answers do: beside the buttons when it fits, else above them
    const lay = (texts, says) => {
      const body = texts.flatMap(t => lines(t, cols));
      const words = says.join(' ');
      const beside = len(words) + GAP + bw(keys) <= cols;
      const outcome = beside ? [words] : lines(words, cols);
      const height = G + m.h + half + body.length * m.h + G + (beside ? 0 : outcome.length * m.h + half) + m.h + G;
      return { body, outcome, beside, height };
    };
    // past CAP the removal sentence, the pointer to Settings, then the benefit give way; Plain ssh's own stays
    const tries = [
      [[BENEFIT, WHERE + ' ' + UNDO], [KEEPS(host), EVERY]],
      [[BENEFIT, WHERE], [KEEPS(host), EVERY]],
      [[BENEFIT, WHERE], [KEEPS(host)]],
      [[WHERE], [KEEPS(host)]]
    ];
    let it = null;
    for (const [texts, says] of tries) { it = lay(texts, says); if (it.height <= H * CAP) break; }

    let y = G;
    const titleY = y;
    y += m.h + half;
    const bodyAt = it.body.map(text => { const r = { y, text }; y += m.h; return r; });
    y += G;
    const outcomeAt = [];
    if (!it.beside) { for (const text of it.outcome) { outcomeAt.push({ y, text }); y += m.h; } y += half; }
    const buttonsY = y;
    if (it.beside) outcomeAt.push({ y, text: it.outcome[0] });
    y += m.h + G;

    let col = cols - bw(keys);
    const buttons = btns.map(([l, k, act]) => {
      const w = BUTTON_PAD + len(l) + (keys ? 1 + len(k) : 0) + BUTTON_PAD;
      const b = { label: l, key: keys ? k : '', act, start: col, end: col + w };
      col += w + BUTTON_GAP;
      return b;
    });
    return { height: y, gridCols, titleY, body: bodyAt, outcome: outcomeAt, buttons: { y: buttonsY, spans: buttons } };
  }

  // The light the edge casts up into the content (bateri/server-setup.js), here a child of the edge, so it rides
  // with it while the plate moves.
  const glowOf = (color, width, extra) => h('div', `position:absolute;left:0;bottom:100%;height:12px;width:${width};pointer-events:none;${extra || ''}background:linear-gradient(to top,${[0, 0.25, 0.5, 0.75, 1].map(k => `color-mix(in srgb, ${color} calc(var(--bt-dock-glow) * ${+((1 - k) * (1 - k) * 100).toFixed(2)}%), transparent) ${k * 100}%`).join(',')})`);

  // ── drawing the plate ──
  function drawQuestion(dock, term, m, cols, L, G) {
    const setup = term.remote.setup;
    const P = plan(term, m, cols, setup.paneH || 600, G);
    const mark = BM.remoteTone(term.remote.mark);
    const since = Date.now() - setup.at;
    const anim = (name, ms, delay, ease) => (ST.reduce ? '' : `animation:${name} ${ms}ms ${ease || EASE} ${delay - since}ms both;`);
    const x = c => L + c * m.ctxW;

    const edge = h('div', `position:absolute;left:0;right:0;top:0;height:1px;background:${mark}`);
    edge.appendChild(glowOf(mark, '100%', anim('sqGlow', 220, 150, 'ease-out')));
    dock.appendChild(edge);

    // everything the plate says, in one layer: the answer carries it out (ST.ghost)
    const panel = h('div', `position:absolute;left:0;right:0;bottom:0;height:${P.height}px`);

    // the question, in the grid's face, the server in its mark
    const big = Object.assign({}, m, { ctxW: m.w, ctxAdv: m.adv, size: m.size / 0.8 });
    const title = BM.Pane.ctxRow([['Set up bateri on ', 'fg'], [term.remote.host, mark], ['?', 'fg']], [], big, P.gridCols, L, P.titleY);
    title.style.cssText += anim('sqIn', IN_MS, 50);
    panel.appendChild(title);

    // what it is and what it leaves: dim, the folder in the foreground
    P.body.forEach((b, i) => {
      const k = b.text.indexOf(PATH);
      const segs = k < 0 ? [[b.text, 'dim']] : [[b.text.slice(0, k), 'dim'], [PATH, 'fg'], [b.text.slice(k + PATH.length), 'dim']];
      const row = BM.Pane.ctxRow(segs.filter(s => s[0]), [], m, cols, L, b.y);
      row.style.cssText += anim('sqIn', IN_MS, 80 + 22 * i);
      panel.appendChild(row);
    });

    // what the answers do: Plain ssh's lasting no, and where every server's default is (Settings in the foreground)
    P.outcome.forEach((o, i) => {
      const k = o.text.indexOf(SETTINGS);
      const segs = k < 0 ? [[o.text, 'dim']] : [[o.text.slice(0, k), 'dim'], [SETTINGS, 'fg'], [o.text.slice(k + SETTINGS.length), 'dim']];
      const row = BM.Pane.ctxRow(segs.filter(s => s[0]), [], m, cols, L, o.y);
      row.style.cssText += anim('sqIn', IN_MS, 130 + 22 * i);
      panel.appendChild(row);
    });

    // the answers, at the bottom right; they light up when they can answer (GUARD)
    const B = P.buttons;
    const answers = h('div', 'position:absolute;left:0;right:0;top:0;bottom:0;pointer-events:none');
    if (!ST.reduce) {
      // in with the choice's row at half strength, whole the moment they can answer
      const from = 130, total = GUARD + 140 - from;
      answers.animate([
        { opacity: 0, transform: 'translateY(6px)', offset: 0, easing: EASE },
        { opacity: 0.5, transform: 'none', offset: IN_MS / total },
        { opacity: 0.5, transform: 'none', offset: (GUARD - from) / total, easing: 'ease-out' },
        { opacity: 1, transform: 'none', offset: 1 }
      ], { duration: total, delay: from - since, fill: 'both' });
    }
    const [f0, b0] = BUTTON_ALPHA.idle, [f1, b1] = BUTTON_ALPHA.hover;
    const bsegs = [];
    let bat = 0;
    for (const b of B.spans) {
      const el = h('div', `left:${Math.round(x(b.start))}px;top:${B.y}px;width:${Math.round(x(b.end)) - Math.round(x(b.start))}px;height:${m.h}px;border-radius:${(RADIUS * m.h).toFixed(1)}px;pointer-events:auto;--ss-w:${m.rule}px;--ss-f0:${BM.ink(mark, f0)};--ss-b0:${BM.ink(mark, b0)};--ss-f1:${BM.ink(mark, f1)};--ss-b1:${BM.ink(mark, b1)}`, { class: 'ss-btn' });
      el.addEventListener('mousedown', e => { e.preventDefault(); e.stopPropagation(); if (Date.now() - setup.at >= GUARD) answer(b.act, term); });
      answers.appendChild(el);
      // Enter alone points at ⌘Enter: a ring round Set Up that comes and goes
      if (b.act === 'setUp' && setup.nudge && Date.now() - setup.nudge < 700) {
        const ring = h('div', `position:absolute;left:${Math.round(x(b.start)) - 2}px;top:${B.y - 2}px;width:${Math.round(x(b.end)) - Math.round(x(b.start)) + 4}px;height:${m.h + 4}px;box-sizing:border-box;border-radius:${(RADIUS * m.h + 2).toFixed(1)}px;box-shadow:0 0 0 ${m.rule}px ${T.fg};pointer-events:none;animation:sqNudge 620ms ease-out ${-(Date.now() - setup.nudge)}ms both`);
        answers.appendChild(ring);
      }
      bsegs.push([' '.repeat(Math.max(0, b.start + BUTTON_PAD - bat)), 'fg'], [b.label, 'fg']);
      if (b.key) bsegs.push([' ' + b.key, 'dim']);
      bat = b.start + BUTTON_PAD + len(b.label) + (b.key ? 1 + len(b.key) : 0);
    }
    const buttonRow = BM.Pane.ctxRow(bsegs, [], m, cols, L, B.y);
    buttonRow.style.pointerEvents = 'none';
    answers.appendChild(buttonRow);
    panel.appendChild(answers);

    dock.appendChild(panel);
    ST.panel = { term, el: panel };
    return edge;
  }

  // ── the lib's hooks ──
  BM.serverSetup.lift = function (term, m, cols, H, G) {
    const setup = term.remote.setup;
    if (setup.stage !== 'question') return 0;
    setup.paneH = H;
    return plan(term, m, cols, H, G).height - (m.h + 2 * G);
  };
  BM.serverSetup.draw = function (dock, term, m, cols, L, G) {
    if (term.remote.setup.stage === 'question') return drawQuestion(dock, term, m, cols, L, G);
    const edge = base.draw(dock, term, m, cols, L, G);
    // the setup's light rides with its edge while the plate comes down
    const glow = edge.nextSibling;
    if (glow && glow.style.bottom === '100%') edge.appendChild(glow);
    return edge;
  };
  BM.serverSetup.scene = function (ev, mock, tab) {
    ST.mock = mock;
    const want = ev.scene || 'ask';
    base.scene(ev, mock, tab);
    const term = mock.termOf(tab.id);
    if (want === 'ask' && !ev.today && term.remote && term.remote.setup) {
      term.remote.setup = { stage: 'question', at: Date.now(), tab };
      redraw();
    }
  };

  // The answer, this server's alone: the plate's words go out while it comes down, and its bottom row is the
  // setup's row (Set Up) or the server's (Plain ssh) at once.
  function answer(act, term) {
    const setup = term.remote.setup;
    if (!setup || setup.stage !== 'question') return;
    if (ST.panel && ST.panel.term === term && !ST.reduce) ST.ghost = { term, el: ST.panel.el, at: Date.now() };
    base.scene({ type: 'serverSetup', scene: act === 'setUp' ? 'putting' : 'plain', host: term.remote.host, mark: term.remote.mark }, ST.mock, setup.tab);
  }

  // The plate's words on their way out: drawn in the plate while it comes down, clipped to it.
  const paneRender = BM.Pane.render;
  BM.Pane.render = function (pane, box) {
    const s = box.settings || {};
    ST.reduce = !!s.reduceMotion || s.cursorMotion === 'snap';
    const root = paneRender.apply(this, arguments);
    const g = ST.ghost;
    if (g && box.live) {
      const ago = Date.now() - g.at;
      if (ago > OUT_MS + 40) ST.ghost = null;
      else if (BM.term.of(pane, box.tab) === g.term) {
        const dock = root.querySelector('.pdock');
        const plate = dock && dock.firstChild;
        if (plate) {
          plate.style.overflow = 'hidden';
          const out = g.el.cloneNode(true);
          out.style.bottom = -parseFloat(dock.style.height) + 'px';
          out.style.pointerEvents = 'none';
          out.style.animation = `sqOut ${OUT_MS}ms ease-in ${-ago}ms both`;
          plate.appendChild(out);
          // the server's prompt takes the caret once the plate's words are gone: it never crosses them
          const caretEl = root.querySelector('.bt-caret');
          if (caretEl) caretEl.animate([{ opacity: 0 }, { opacity: 0, offset: OUT_MS / (OUT_MS + 90) }, { opacity: 1 }], { duration: OUT_MS + 90, delay: -ago, fill: 'backwards' });
        }
      }
    }
    return root;
  };

  // ── keys: ⌘Enter and Esc; nothing else reaches the terminal, which waits for the answer ──
  const questioning = () => {
    const term = ST.mock && ST.mock.termOf();
    const setup = term && term.remote && term.remote.setup;
    return setup && setup.stage === 'question' ? term : null;
  };
  addEventListener('keydown', e => {
    const term = questioning();
    if (!term || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
    if (BM.appsCard && BM.appsCard.asking && BM.appsCard.asking()) return;
    if (e.key === '[' || e.key === ']') return;   // the moments beside the window
    const setup = term.remote.setup;
    const ready = !e.repeat && Date.now() - setup.at >= GUARD;
    const bare = !e.ctrlKey && !e.altKey && !e.shiftKey;
    if (e.metaKey) {
      if (e.key === 'Enter' && bare) { e.preventDefault(); e.stopPropagation(); if (ready) answer('setUp', term); }
      return;   // the window's own ⌘ keys still work
    }
    e.preventDefault();
    e.stopPropagation();
    if (!ready) return;
    if (e.key === 'Escape' && bare) answer('plain', term);
    else if (e.key === 'Enter') { setup.nudge = Date.now(); redraw(); setTimeout(redraw, 720); }
  }, true);

  // ── the window: one tab with one pane, one split in four with a server in it ──
  function data(now) {
    const P = '~/code/acme-app';
    const sh = (path, blocks, extra) => BM.term.shell(Object.assign({ path: BM.term.abs(path), branch: 'main', blocks }, extra || {}));
    const prodRemote = () => ({ host: 'prod-eu-1', user: 'deploy', path: '/srv/acme', mark: 'production', stats: { cores: 8, cpu: 23, memUsed: 3.1 * 1073741824, memTotal: 7.8 * 1073741824, disk: 54, uptime: 12 * 86400, os: 'Ubuntu 24.04.1 LTS', levels: [1, 2, 1, 3, 2, 1, 2, 1] } });
    const repo = { id: 'repo', g: 'app', ic: 'prompt', t: 'acme-app', term: sh(P, [BM.term.block('git log --oneline'), BM.term.block('git status -sb'), BM.term.block('cargo build')]) };
    const mix = { id: 'mix', g: 'infra', ic: 'prompt', t: 'release', panes: 4, focus: 3 };
    const ps = [0, 1, 2, 3].map(i => BM.Win.newPane(mix, i, null));
    ps[0].term = sh(P + '/web', [BM.term.block('npm run dev', { started: now - 95 * 1000 })], { busy: true, ports: [5173], node: { version: '22.11.0' } });
    ps[0].title = 'npm run dev';
    ps[1].term = BM.term.shell({ remote: prodRemote(), blocks: [BM.term.block('docker ps', { out: [[['CONTAINER ID   IMAGE              STATUS', 'dim']], [['3f2a9c1b7e44   acme/api:2.14.0    Up 3 days', 'fg']], [['9b1e0d6a2c18   acme/web:2.14.0    Up 3 days', 'fg']]], ms: 310 })] });
    ps[1].host = 'prod-eu-1';
    ps[1].ic = 'server';
    ps[1].title = 'deploy@prod-eu-1:/srv/acme';
    ps[2].term = sh(P + '/api', [BM.term.block('git status -sb')]);
    ps[3].term = sh(P, [BM.term.block('git log --oneline')]);
    mix.tree = { d: 'v', a: { d: 'h', a: { p: ps[0] }, b: { p: ps[1] }, r: 0.5 }, b: { d: 'h', a: { p: ps[2] }, b: { p: ps[3] }, r: 0.5 }, r: 0.5 };
    return {
      groups: [{ id: 'app', name: 'acme-app' }, { id: 'infra', name: 'infra' }],
      sel: 'repo',
      tabs: [
        { id: 'api', g: 'app', ic: 'claude', t: 'Add rate limiting to the API', edgeAt: 120, agents: [{ st: 'working', at: now - 3 * 60000, dir: P + '/api', branch: 'feat/rate-limit' }] },
        repo,
        { id: 'docs', g: 'app', ic: 'claude', t: 'Write the migration guide', agents: [{ st: 'done', seen: true, at: now - 12 * 60000, dir: P, branch: 'docs/migration' }] },
        mix,
        { id: 'logs', g: 'infra', ic: 'monitor', t: 'kubectl logs -f api', agents: [] }
      ]
    };
  }

  BM.variant = {
    title: 'server-question',
    description: 'The first connection\'s question on a plate that takes the dock\'s place while bateri asks.',
    settings: { 'mock.w': 1180, 'mock.h': 760 },
    data,
    aside: SHOT || EMBED ? 0 : 300
  };

  // ── beside the window: the moments, played without loading the page again ──
  const MOMENTS = [
    { group: 'Single pane' },
    { id: 'arrive', label: 'The question arrives: login, then the plate', tab: 'repo', play: [['login'], [700, 'ask']] },
    { id: 'enter', label: 'Enter alone: points at ⌘Enter', tab: 'repo', play: [['login'], [700, 'ask'], [1500, 'nudge']] },
    { id: 'setup', label: '⌘Enter: setup, then done', tab: 'repo', play: [['login'], [700, 'ask'], [1900, 'answer', 'setUp']] },
    { id: 'plain', label: 'Esc: plain ssh', tab: 'repo', play: [['login'], [700, 'ask'], [1900, 'answer', 'plain']] },
    { id: 'prod', label: 'Server marked Production', tab: 'repo', host: 'prod-db-2', mark: 'production', play: [['login'], [700, 'ask']] },
    { group: 'Narrow: 2×2 mixed tab' },
    { id: 'mix', label: 'The question, in the bottom right pane', tab: 'mix', play: [['login'], [700, 'ask']] },
    { id: 'mix-setup', label: '⌘Enter: setup', tab: 'mix', play: [['login'], [700, 'ask'], [1900, 'answer', 'setUp']] },
    { group: 'Today (approved row, Decision 13)' },
    { id: 'today', label: 'Today\'s row, single pane', tab: 'repo', today: true, play: [['login'], [700, 'ask']] },
    { id: 'today-mix', label: 'Today\'s row, 2×2', tab: 'mix', today: true, play: [['login'], [700, 'ask']] }
  ];
  const ORDER = MOMENTS.filter(x => x.id);
  let current = q.get('sq') && ORDER.find(x => x.id === q.get('sq')) ? q.get('sq') : 'arrive';

  // A clean start for the moment's pane: its ssh ends, its dock is the prompt's again.
  function fresh(mock, tabId) {
    const term = mock.termOf(tabId);
    term.remote = null;
    term.blocks = term.blocks.filter(b => !/^ssh /.test(b.cmd));
    term.busy = false;
    term.input = { text: '' };
  }
  function play(id) {
    const mock = globalThis.mock;
    const mo = ORDER.find(x => x.id === id);
    if (!mock || !mo) return;
    ST.timers.forEach(clearTimeout);
    ST.timers = [];
    ST.ghost = null;
    current = id;
    const u = new URLSearchParams(location.search);
    u.set('sq', id);
    history.replaceState(null, '', '?' + u.toString());
    build();
    ST.mock = mock;
    if (mock.win.o.sel !== mo.tab) mock.emit({ type: 'select', tab: mo.tab });
    fresh(mock, mo.tab);
    const ev = scene => ({ type: 'serverSetup', tab: mo.tab, scene, host: mo.host || 'rasp', mark: mo.mark || null, today: !!mo.today });
    for (const step of mo.play) {
      const [wait, what, arg] = typeof step[0] === 'number' ? step : [0].concat(step);
      ST.timers.push(setTimeout(() => {
        const term = mock.termOf(mo.tab);
        if (what === 'login' || what === 'ask') mock.emit(ev(what));
        else if (what === 'nudge') { if (term.remote && term.remote.setup) { term.remote.setup.nudge = Date.now(); redraw(); ST.timers.push(setTimeout(redraw, 720)); } }
        else if (what === 'answer') answer(arg, term);
      }, wait));
    }
  }

  BM.sqPlay = play;   // tools drive the moments by name
  document.documentElement.style.background = '#3a3f47';
  let panel = null;
  function build() {
    if (!panel) return;
    const at = panel.scrollTop;
    panel.textContent = '';
    const css = 'display:block;padding:5px 10px;border-radius:7px;color:#d8dbe2;cursor:pointer;text-decoration:none';
    const item = (label, on, press) => { const a = h('a', css + (on ? ';background:#343a46;color:#fff' : ''), null, [label]); a.addEventListener('click', press); return a; };
    const pair = items => { const row = h('div', 'display:flex;gap:6px;margin:0 6px 6px'); items.forEach(([label, press]) => { const a = item(label, false, press); a.style.cssText += ';flex:1 1 0;text-align:center;box-shadow:inset 0 0 0 1px #30343c'; row.appendChild(a); }); return row; };
    const title = text => h('div', 'margin:14px 10px 5px;font-weight:600;color:#fff', null, [text]);
    const i = ORDER.findIndex(x => x.id === current);
    panel.appendChild(h('div', 'margin:0 10px 8px;font-weight:600;color:#fff', null, ['Server question · moments']));
    panel.appendChild(pair([['‹ Previous', () => play(ORDER[(i - 1 + ORDER.length) % ORDER.length].id)], ['Next ›', () => play(ORDER[(i + 1) % ORDER.length].id)]]));
    panel.appendChild(pair([['Replay', () => play(current)]]));
    for (const mo of MOMENTS) panel.appendChild(mo.group ? h('div', 'margin:12px 10px 4px;font-size:12px;color:#8d94a1', null, [mo.group]) : item(mo.label, mo.id === current, () => play(mo.id)));
    panel.appendChild(h('div', 'margin:10px 10px 0;font-size:12px;line-height:17px;color:#8d94a1', null, ['Click the window, then try: ⌘Enter sets up this server, Esc leaves this server plain ssh. Both answers are for this server only; every server\'s default is in Settings ▸ Servers. Enter alone does nothing, letters do not reach the terminal. [ and ] are the previous and next moment.']));
    panel.appendChild(title('Appearance'));
    [['Dark (bateri)', 'bateri'], ['Light (bateri-light)', 'bateri-light'], ['Nord', 'nord']].forEach(([label, name]) => panel.appendChild(item(label, false, () => { globalThis.mock.emit({ type: 'theme', name }); play(current); })));
    panel.appendChild(title('Motion'));
    [['Normal', false], ['Reduce Motion', true]].forEach(([label, v]) => panel.appendChild(item(label, false, () => { globalThis.mock.set({ 'motion.reduce_motion': v }); play(current); })));
    panel.scrollTop = at;
  }
  if (EMBED) { /* the playground's buttons send { type: 'serverSetup', tab: 'repo', scene } */ }
  else if (!SHOT) {
    const start = () => {
      panel = h('div', 'position:fixed;right:0;top:0;bottom:0;width:300px;box-sizing:border-box;padding:14px 14px 18px;overflow:auto;background:#1b1e24;border-left:1px solid #30343c;font:13px -apple-system,sans-serif;color:#9aa1ad;z-index:10');
      document.body.appendChild(panel);
      build();
      // the window is made after this file: play the first moment once it is there
      const wait = () => (globalThis.mock ? play(current) : setTimeout(wait, 50));
      wait();
    };
    if (document.body) start(); else addEventListener('DOMContentLoaded', start);
    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
      if (e.key !== '[' && e.key !== ']') return;
      e.preventDefault();
      e.stopPropagation();
      const i = ORDER.findIndex(x => x.id === current);
      play(ORDER[(i + (e.key === ']' ? 1 : ORDER.length - 1)) % ORDER.length].id);
    }, true);
  } else {
    // a still: the moment named in the URL, played the same way
    const wait = () => (globalThis.mock ? play(current) : setTimeout(wait, 30));
    if (document.body) wait(); else addEventListener('DOMContentLoaded', wait);
  }
})();
