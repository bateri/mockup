// linearpen: a design for a pen that shows your Linear issues in the pane and starts an agent on the
// one you pick, in a split beside it. Not a program yet: this file draws the moments of the design
// over the mock window, one per `?lp=` value, so they can be looked at and shot.
//
//   stage.html?variant=linearpen/linearpen&lp=<moment>
//   the list:           big|big-select|big-issue|big-select-issue|big-work|big-select-menu|big-context|
//                       all|empty|filter|started|started-idle|keys|connect|loading|error
//   a new issue:        new|new-typed|new-menu|new-teams|new-error|created
//   changing one:       edit-menu|edit-done|edit-title|edit-many|edit-error
//   lists and search:   goto|goto-typed|cycle|all-big|filter-bar|filter-menu|filtered|search-hint|
//                       search-none|search
//   each of them but connect, loading, error, started and started-idle also as <name>-split, beside an
//   agent's pane.
//   Names the design had before it was one design still open its moment: list = big, issue = edit =
//   big-issue, select = big-select, select-issue = big-select-issue, work = big-work (Work on is one
//   issue's and has no form for several; started is one agent, not three).
//   &shot=1 leaves the list of moments beside the window out (tools/shot.sh-like stills).
//
// The page is drawn the way a kit page is: the terminal's type, the theme's roles, no colour of its
// own. Issues are made up; nothing here comes from a real workspace.
//
// What the pen does, as Linear does:
// - The head is the pane's: the list at its start (its name, its count, a mark that it opens the
//   others: g), the filter, Refresh (Command R) and New issue (c). Where the pane is narrow the filter
//   has a line of its own and the buttons go to the line of keys.
// - Work on is the issue's: in its detail, at the start of its first line, and nowhere else. It starts
//   that one issue (Linear's Work on issue starts one, and has no words to give the agent).
// - A selection (x, Shift arrows, Command A) changes values of several issues at once. While there is
//   one, the line under the page is the bar of the selection: how many, the values to change, More
//   (the palette, with all of them) and Clear (Esc). The keys work on the selection; with none, on the
//   issue under the cursor (or the one open).
// - The values: status s, priority p, assignee a, assign to me i, labels l, project Shift P, cycle
//   Shift C, estimate Shift E, due date Shift D, title r (Linear's rename). (Not subscribing: Linear's
//   change of an issue replaces its whole list of subscribers.)
// - A right click on a line opens the same menu as More, for that issue or for the selection.
// - Copy the id (Command Shift I), the branch name (Command Shift B), the link (Command Shift L): a
//   letter, not Shift and a mark, which the host sends as the shifted character.
// - The detail shows the parent, the sub-issues and the issues it blocks or is blocked by, and has a
//   field to comment (Shift M). The agent's file has the same.
// - o opens the issue (Linear's O); Open in Linear is Shift O. Refresh is Command R (r is rename).
// - g goes to any list (My issues, All issues, favorites, teams and cycles, views, projects); f brings
//   the filters Linear is asked with (status, priority, assignee, labels, project); typing in the filter
//   narrows the list, and Command Enter searches all of Linear for the words.
// - Not in the pen: deleting and archiving issues, writing descriptions, moving to another team (done in
//   Linear; a terminal pane is not where they are undone).
(function () {
  const BM = globalThis.BM;
  const { h, svg, T } = BM;
  const Q = new URLSearchParams(location.search);
  // Names the design had before it was one design: they open the moment that took their place.
  const ALIAS = { list: 'big', issue: 'big-issue', edit: 'big-issue', select: 'big-select', 'select-issue': 'big-select-issue', work: 'big-work' };
  const resolve = name => { const base = (name || '').replace(/-split$/, ''), tail = name && name.endsWith('-split') ? '-split' : ''; return (ALIAS[base] || base) + tail; };
  let STATE = resolve(Q.get('lp')) || 'big';
  const SHOT = Q.has('shot');
  const line = a => BM.ink(T.fg, a);

  // ── the pen's own mark: an issue's circle, done ──
  const MARK = 'var(--bt-ansi5)';
  BM.ICONS.linearpen = { lines: [
    ['M6 1.7A4.3 4.3 0 1 0 6 10.3A4.3 4.3 0 1 0 6 1.7Z', 1.35, MARK, 0.65],
    ['M4 6.2l1.4 1.4 2.7-3', 1.35, MARK, 1]
  ] };

  // ── made-up issues ──
  const GROUPS = [
    { key: 'progress', name: 'In Progress', rows: [
      { id: 'ACM-412', title: 'Add rate limiting to the public API', prio: 'high', labels: ['api'], at: 'Nov 9' },
      { id: 'ACM-398', title: 'Checkout test fails one run in ten', prio: 'urgent', labels: ['bug'], at: 'Nov 9' },
      { id: 'ACM-405', title: 'Webhook retries ignore the backoff setting', prio: 'high', labels: ['bug', 'api'], at: 'Nov 6' },
      { id: 'ACM-377', title: 'Write the 3.0 migration guide', prio: 'medium', labels: ['docs'], at: 'Nov 5' }
    ] },
    { key: 'review', name: 'In Review', rows: [
      { id: 'ACM-389', title: 'Cache the pricing table at the edge', prio: 'medium', labels: ['perf'], at: 'Nov 8' },
      { id: 'ACM-371', title: 'Show the plan limit on the usage page', prio: 'low', labels: ['web'], at: 'Nov 5' }
    ] },
    { key: 'todo', name: 'Todo', rows: [
      { id: 'ACM-420', title: 'Invoice PDF cuts long company names', prio: 'medium', labels: ['bug'], at: 'Nov 10' },
      { id: 'ACM-418', title: 'Let owners transfer a workspace', prio: 'high', labels: [], at: 'Nov 9' },
      { id: 'ACM-415', title: 'Rotate signing keys without downtime', prio: 'high', labels: ['security'], at: 'Nov 7' },
      { id: 'ACM-409', title: 'Empty state for the audit log', prio: 'low', labels: ['web'], at: 'Nov 4' },
      { id: 'ACM-402', title: 'Move the cron jobs to the queue', prio: 'medium', labels: ['infra'], at: 'Nov 2' },
      { id: 'ACM-396', title: 'Search matches only the first word', prio: 'none', labels: ['bug'], at: 'Oct 29' }
    ] },
    { key: 'backlog', name: 'Backlog', count: 2, closed: true, rows: [] }
  ];
  const OPEN = 14;
  // All issues (of a small workspace) adds what is assigned to others or to nobody; a row says whose it is.
  const OTHERS = {
    progress: [{ id: 'ACM-417', title: 'Split the billing worker from the API', prio: 'medium', labels: ['infra'], at: 'Nov 10', who: 'Deniz' }],
    review: [{ id: 'ACM-411', title: 'Dark mode for the invoice emails', prio: 'low', labels: ['web'], at: 'Nov 9', who: 'Mert' }],
    todo: [{ id: 'ACM-423', title: 'Rate limit headers are missing on 304', prio: 'high', labels: ['bug', 'api'], at: 'Nov 10', who: null },
           { id: 'ACM-421', title: 'Document the webhook signature', prio: 'medium', labels: ['docs'], at: 'Nov 8', who: 'Deniz' }]
  };
  const LABEL = { bug: T.red, api: T.blue, docs: T.cyan, perf: T.yellow, web: T.magenta, security: T.green, infra: T.cyan };
  const PRIO = { urgent: 'Urgent', high: 'High', medium: 'Medium', low: 'Low', none: 'No priority' };
  const PICKED = ['ACM-412', 'ACM-405', 'ACM-415'];
  // The issue the New issue form makes: what was typed, and what Linear gave it (its number, the
  // team's first state).
  const NEW = { id: 'ACM-424', title: 'Return 429 when a key is over its limit', prio: 'high', labels: ['bug', 'api'], at: 'Nov 11',
    text: 'The limiter drops the request without a word. Send 429 with Retry-After, and count it in the usage numbers.' };
  const find = id => {
    if (id === NEW.id) return Object.assign({ group: GROUPS[2] }, NEW);
    for (const g of (M.rows || []).concat(GROUPS)) for (const r of g.rows) if (r.id === id) return Object.assign({ group: g }, r);
    for (const k in OTHERS) for (const r of OTHERS[k]) if (r.id === id) return Object.assign({ group: GROUPS.find(g => g.key === k) }, r);
    return Object.assign({ group: GROUPS[0] }, GROUPS[0].rows[0]);
  };

  // ── where the workspace is not small: four teams, their cycles, projects, the views people saved, and
  // more issues than a list brings ──
  const FAVORITES = [['Bugs to triage', 'View', '3'], ['Billing', 'Project', '4'], ['Agent-ready', 'View · ACM', '5']];
  const TEAM_LISTS = [['ACM · Current cycle', 'Cycle 24, ends Nov 15'], ['ACM · Active issues', 'Team'], ['WEB · Current cycle', 'Cycle 11, ends Nov 18'],
    ['WEB · Active issues', 'Team'], ['MOB · Current cycle', 'Cycle 7, ends Nov 15'], ['MOB · Active issues', 'Team'], ['OPS · Active issues', 'Team']];
  const VIEW_LISTS = ['Bugs by customer, last 30 days', 'Mobile crash bugs: the iOS 18 regression watchlist', 'Unlabelled bugs nobody owns yet', 'Stale in review',
    'Blocked for more than a week', 'Customer escalations', 'Good first issues', 'Security follow-ups from the October audit', 'Docs debt', 'Flaky tests',
    'Performance regressions', 'Needs design', 'Needs a product decision', 'Waiting on a customer', 'Release 3.0 blockers', 'API v1 deprecations', 'Infra toil',
    'On-call follow-ups', 'Accessibility', 'Billing edge cases', 'Onboarding funnel', 'Payments, EU', 'Search quality', 'Webhooks', 'Created by me', 'Subscribed',
    'No estimate', 'No project', 'Due this week'].map((name, i) => [name, ['View', 'View · ACM', 'View · MOB', 'View', 'View · WEB'][i % 5]]);
  const PROJECT_LISTS = ['3.0 launch', 'Bug bash, November', 'SOC 2 evidence', 'Mobile offline mode', 'Self-serve onboarding'].map(name => [name, 'Project']);
  const R = (g, i) => GROUPS[g].rows[i];
  const DENIZ_431 = { id: 'ACM-431', title: 'Retry storm after a 502 from the card processor', prio: 'urgent', labels: ['bug'], at: 'Nov 10', who: 'Deniz' };
  const DENIZ_419 = { id: 'ACM-419', title: 'Pagination skips a row when two issues share a timestamp', prio: 'medium', labels: ['bug'], at: 'Nov 7', who: 'Deniz' };
  // The team's cycle: everyone's issues, each row says whose.
  const CYCLE = [
    { key: 'progress', name: 'In Progress', rows: [R(0, 0), OTHERS.progress[0], R(0, 1), DENIZ_431] },
    { key: 'review', name: 'In Review', rows: [R(1, 0), OTHERS.review[0]] },
    { key: 'todo', name: 'Todo', rows: [OTHERS.todo[0], R(2, 0), OTHERS.todo[1], R(2, 1), DENIZ_419] },
    { key: 'backlog', name: 'Backlog', count: 14, closed: true, rows: [] }
  ];
  // All issues, asked of Linear with two filters: Deniz's, labelled bug.
  const FILTERED = [
    { key: 'progress', name: 'In Progress', rows: [DENIZ_431, { id: 'WEB-208', title: 'Checkout button stays disabled after a failed card', prio: 'high', labels: ['bug', 'web'], at: 'Nov 9', who: 'Deniz' }] },
    { key: 'todo', name: 'Todo', rows: [Object.assign({}, OTHERS.todo[0], { who: 'Deniz' }), { id: 'MOB-77', title: 'Crash on resume when the session expired', prio: 'high', labels: ['bug'], at: 'Nov 8', who: 'Deniz' }, DENIZ_419] }
  ];
  // The end of All issues where the workspace has more than a list brings.
  const CUT = [
    { key: 'progress', name: 'In Progress', count: 64, closed: true, rows: [] },
    { key: 'review', name: 'In Review', count: 41, closed: true, rows: [] },
    { key: 'todo', name: 'Todo', count: 77, closed: true, rows: [] },
    { key: 'backlog', name: 'Backlog', count: 318, rows: [
      { id: 'OPS-12', title: 'Archive the build logs older than a year', prio: 'low', labels: ['infra'], at: 'Jun 3', who: null },
      { id: 'WEB-31', title: 'Remember the sort order of the invoices table', prio: 'low', labels: ['web'], at: 'May 28', who: 'Ada' },
      { id: 'ACM-207', title: 'Let a key be limited to read-only endpoints', prio: 'medium', labels: ['api', 'security'], at: 'May 21', who: null },
      { id: 'MOB-19', title: 'Haptics on pull to refresh', prio: 'none', labels: [], at: 'May 20', who: 'Mert' }] }
  ];
  // What Linear finds for words, in every team, the closed ones too.
  const FOUND = [
    { key: 'progress', name: 'In Progress', rows: [R(0, 2)] },
    { key: 'todo', name: 'Todo', rows: [OTHERS.todo[1], { id: 'WEB-190', title: 'Show the webhook signature secret once, then hide it', prio: 'medium', labels: ['web', 'security'], at: 'Nov 3', who: 'Ada' },
      { id: 'OPS-64', title: 'Rotate the webhook signature keys every 90 days', prio: 'low', labels: ['security'], at: 'Oct 30', who: null }] },
    { key: 'done', name: 'Done', count: 2, closed: true, rows: [] }
  ];

  // What each moment shows. Every one draws the head of the lists (`lists`).
  const MOMENTS = {
    big: { at: 'ACM-412' },
    'big-select': { at: 'ACM-415', picked: PICKED },
    'big-issue': { at: 'ACM-412', panel: 'issue' },
    'big-select-issue': { at: 'ACM-405', picked: PICKED, panel: 'issue' },
    'big-work': { at: 'ACM-420', panel: 'work' },
    'big-select-menu': { at: 'ACM-415', picked: PICKED, open: 'bar-status' },
    'big-context': { at: 'ACM-405', open: 'row-context' },
    all: { at: 'ACM-417', scope: 'all', n: 19 },
    empty: { empty: true, n: 0 },
    filter: { at: 'ACM-398', filter: 'bug', hint: true },
    started: { at: 'ACM-398', agents: ['ACM-412'], split: true },
    'started-idle': { at: 'ACM-398', agents: ['ACM-412'], idle: ['ACM-412'] },
    goto: { at: 'ACM-412', goto: 'ACM · Current cycle' },
    'goto-typed': { at: 'ACM-412', goto: 'Bugs by customer, last 30 days', find: 'bug' },
    cycle: { at: 'ACM-417', list: { name: 'Cycle 24', sub: 'ACM', n: 31 }, rows: CYCLE, whose: true },
    'all-big': { at: 'ACM-207', scope: 'all', cap: true, rows: CUT, whose: true },
    'filter-bar': { at: 'ACM-417', scope: 'all', bar: {}, barAt: 'status' },
    'filter-menu': { at: 'ACM-417', scope: 'all', bar: {}, barAt: 'assignee', open: 'f-assignee' },
    filtered: { at: 'ACM-431', scope: 'all', bar: { assignee: 'Deniz', labels: ['bug'] }, rows: FILTERED, whose: true, n: 5 },
    'search-hint': { at: 'ACM-405', filter: 'webhook', hint: true },
    'search-none': { filter: 'webhook signature', none: true },
    search: { at: 'ACM-421', list: { name: 'Search', n: 6, search: true }, rows: FOUND, whose: true, query: 'webhook signature' },
    keys: { at: 'ACM-412', keys: true },
    connect: { screen: 'connect' },
    loading: { screen: 'loading' },
    error: { screen: 'error' },
    new: { at: 'ACM-412', panel: 'new' },
    'new-typed': { at: 'ACM-412', panel: 'new', draft: true },
    'new-menu': { at: 'ACM-412', panel: 'new', draft: true, open: 'priority' },
    'new-teams': { at: 'ACM-412', panel: 'new', draft: true, teams: true },
    'new-error': { at: 'ACM-412', panel: 'new', draft: true, refused: true },
    created: { at: 'ACM-424', panel: 'issue', created: true },
    'edit-menu': { at: 'ACM-412', panel: 'issue', open: 'status' },
    'edit-done': { at: 'ACM-398', panel: 'issue', shown: 'ACM-412', done: true },
    'edit-title': { at: 'ACM-412', panel: 'issue', renaming: true },
    'edit-many': { at: 'ACM-415', picked: PICKED, open: 'row-status' },
    'edit-error': { at: 'ACM-412', panel: 'issue', refused: true }
  };
  // Each also beside an agent's pane, which is where the pen is most of the time (the screens, and the
  // moments of an agent at work, have their own window).
  const WHOLE = ['connect', 'loading', 'error', 'started', 'started-idle'];
  Object.keys(MOMENTS).forEach(k => {
    MOMENTS[k].lists = true;
    if (!WHOLE.includes(k)) MOMENTS[k + '-split'] = Object.assign({}, MOMENTS[k], { split: true });
  });
  if (!MOMENTS[STATE]) STATE = 'big';
  let M = Object.assign({}, MOMENTS[STATE]);

  // ── the moments can be tried: a press on a line moves the cursor to it, one on its box
  // selects it, and the keys do what they will (below). The window is drawn again, not loaded. ──
  const redraw = () => { if (globalThis.mock) globalThis.mock.redraw(); };
  const ORDER = [];   // the ids of the lines drawn, in their order
  const toggle = id => { const now = (M.picked || []).slice(), i = now.indexOf(id); if (i < 0) now.push(id); else now.splice(i, 1); M.picked = now.length ? now : null; };

  // ── small parts ──
  const row = (style, kids, attrs) => h('div', 'display:flex;align-items:center;' + (style || ''), attrs, kids);
  const col = (style, kids, attrs) => h('div', 'display:flex;flex-direction:column;' + (style || ''), attrs, kids);
  const gap = () => h('div', 'flex:1 1 0;min-width:0');
  function txt(text, o) {
    o = o || {};
    return h('span', `flex:none;white-space:pre;font-size:${o.size || 14}px;font-weight:${o.weight || 400};color:${o.color || T.fg}` + (o.style || ''), null, [text]);
  }
  // A run that gives way: it takes the room left and fades where it is cut (tabs::title_fade).
  function run(text, o) {
    o = o || {};
    return h('span', `flex:1 1 0;min-width:0;overflow:hidden;white-space:pre;font-size:${o.size || 14}px;font-weight:${o.weight || 400};color:${o.color || T.fg};-webkit-mask-image:${BM.FADE};mask-image:${BM.FADE}`, null, [text]);
  }
  function keycap(text) {
    return h('span', `flex:none;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:18px;min-width:18px;padding:0 5px;border-radius:4px;box-shadow:inset 0 0 0 1px ${line(0.3)};font-size:11.5px;line-height:18px;color:${T.dim};white-space:pre`, null, [text]);
  }
  // A control: a verb, filled and thinly framed, its key dim inside it.
  function button(label, key, o) {
    o = o || {};
    const main = o.primary;
    const el = h('span', `flex:none;display:inline-flex;align-items:center;gap:9px;box-sizing:border-box;height:28px;padding:0 10px;border-radius:7px;cursor:pointer;white-space:pre;` +
      `background:${main ? BM.ink(T.accent, 0.37) : line(0.07)};box-shadow:inset 0 0 0 1px ${main ? BM.ink(T.accent, 0.7) : line(0.3)}` + (o.style || ''), { title: o.tip || null });
    if (o.lead) el.appendChild(o.lead);
    el.appendChild(txt(label, { size: 13, weight: main ? 600 : 400 }));
    if (key) el.appendChild(txt(key, { size: 12, color: main ? line(0.7) : T.dim }));
    return el;
  }
  function segmented(items, on) {
    const box = row(`flex:none;box-sizing:border-box;height:30px;padding:2px;border-radius:8px;box-shadow:inset 0 0 0 1px ${line(0.3)}`);
    items.forEach(name => {
      const sel = name === on;
      box.appendChild(h('span', `display:inline-flex;align-items:center;height:26px;padding:0 10px;border-radius:6px;font-size:13px;white-space:pre;cursor:pointer;color:${sel ? T.fg : T.dim};` + (sel ? `background:${line(0.15)};box-shadow:inset 0 0 0 1px ${line(0.3)}` : ''), null, [name]));
    });
    return box;
  }
  function check(on, shown) {
    const el = h('span', `flex:none;position:relative;box-sizing:border-box;width:14px;height:14px;border-radius:4px;visibility:${shown ? 'visible' : 'hidden'};` + (on ? `background:${T.accent}` : `box-shadow:inset 0 0 0 1px ${line(0.45)}`), { 'data-check': '1' });
    if (on) el.appendChild(svg(14, 14, '0 0 14 14', 'position:absolute;left:0;top:0', [{ d: 'M3.6 7.3l2.3 2.3 4.5-5', fill: 'none', stroke: T.bg, 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]));
    return el;
  }
  // An issue's state, the way Linear draws it: a circle that fills as the work goes.
  function stateIcon(kind) {
    const C = { backlog: T.dim, todo: line(0.75), progress: T.warning, review: T.success, done: T.accent, canceled: T.dim }[kind];
    const ring = { tag: 'circle', cx: 7, cy: 7, r: 5.25, fill: 'none', stroke: C, 'stroke-width': 1.5 };
    const parts = [ring];
    if (kind === 'backlog') ring['stroke-dasharray'] = '1.6 2.1';
    if (kind === 'progress') parts.push({ d: 'M7 3.9A3.1 3.1 0 0 1 7 10.1Z', fill: C });
    if (kind === 'review') parts.push({ d: 'M7 7V3.9A3.1 3.1 0 1 1 3.9 7Z', fill: C });
    if (kind === 'done') { ring.fill = C; parts.push({ d: 'M4.4 7.2l1.8 1.8 3.4-3.8', fill: 'none', stroke: T.bg, 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }); }
    if (kind === 'canceled') { ring.fill = C; parts.push({ d: 'M5 5l4 4M9 5l-4 4', fill: 'none', stroke: T.bg, 'stroke-width': 1.5, 'stroke-linecap': 'round' }); }
    return svg(14, 14, '0 0 14 14', 'flex:none;display:block', parts);
  }
  // Its priority: bars that rise, an urgent one a filled square.
  function prioIcon(p) {
    if (p === 'urgent') return svg(14, 14, '0 0 14 14', 'flex:none;display:block', [
      { tag: 'rect', x: 1.5, y: 1.5, width: 11, height: 11, rx: 3, fill: T.warning },
      { tag: 'rect', x: 6.2, y: 3.8, width: 1.6, height: 4.2, rx: 0.6, fill: T.bg },
      { tag: 'rect', x: 6.2, y: 9, width: 1.6, height: 1.6, rx: 0.6, fill: T.bg }
    ]);
    if (p === 'none') return svg(14, 14, '0 0 14 14', 'flex:none;display:block', [2, 5.75, 9.5].map(x => ({ tag: 'rect', x, y: 6.25, width: 2.5, height: 1.5, rx: 0.6, fill: line(0.35) })));
    const n = { low: 1, medium: 2, high: 3 }[p];
    return svg(14, 14, '0 0 14 14', 'flex:none;display:block', [[2, 4], [5.75, 7], [9.5, 10]].map((b, i) => ({ tag: 'rect', x: b[0], y: 12 - b[1], width: 2.5, height: b[1], rx: 0.7, fill: i < n ? line(0.85) : line(0.25) })));
  }
  // A program at work (the run ring of a tab).
  function ring(c) {
    c = c || T.accent;
    return svg(12, 12, '0 0 12 12', 'flex:none;display:block', [
      { tag: 'circle', cx: 6, cy: 6, r: 4.5, fill: 'none', stroke: BM.ink(c, 0.3), 'stroke-width': 1.5 },
      { d: 'M6 1.5A4.5 4.5 0 0 1 10.5 6', fill: 'none', stroke: c, 'stroke-width': 1.5, 'stroke-linecap': 'round' }
    ]);
  }
  const caret = () => h('span', `flex:none;display:inline-block;width:2px;height:17px;margin-left:1px;border-radius:1px;background:${T.cursor};vertical-align:-3px`);
  function field(o) {
    const box = row(`box-sizing:border-box;height:30px;padding:0 6px 0 10px;border-radius:7px;gap:8px;cursor:text;box-shadow:inset 0 0 0 1px ${o.focus ? BM.ink(T.accent, 0.8) : line(0.3)};` + (o.style || ''));
    if (o.text) { box.appendChild(row('flex:none;gap:1px', [txt(o.text, { size: 13.5 }), o.focus ? caret() : null])); box.appendChild(gap()); }
    else { if (o.focus) box.appendChild(caret()); box.appendChild(run(o.hint || '', { size: 13.5, color: T.dim })); }
    if (o.note) box.appendChild(txt(o.note, { size: 12, color: T.dim }));
    if (o.key) box.appendChild(keycap(o.key));
    return box;
  }
  const caps = text => txt(text.toUpperCase(), { size: 11.5, color: T.dim, style: ';letter-spacing:.04em' });

  // ── the list ──
  function matches(r, f) {
    if (!f) return true;
    const s = f.toLowerCase();
    return r.title.toLowerCase().includes(s) || r.id.toLowerCase().includes(s) || r.labels.some(l => l.includes(s));
  }
  function issueRow(r, o) {
    const at = M.at === r.id, picked = (M.picked || []).includes(r.id), working = (M.agents || []).includes(r.id);
    const el = row(`flex:none;box-sizing:border-box;height:34px;margin:0 9px;padding:0 9px;border-radius:7px;gap:10px;` +
      (at ? `background:${BM.ink(T.accent, 0.37)};box-shadow:inset 0 0 0 1px ${BM.ink(T.accent, 0.7)}` : picked ? `background:${BM.ink(T.accent, 0.14)}` : ''));
    el.appendChild(check(picked, at || !!(M.picked && M.picked.length)));
    el.appendChild(prioIcon(r.prio));
    el.appendChild(h('span', `flex:none;width:62px;white-space:pre;font-size:13px;color:${T.dim}`, null, [r.id]));
    el.appendChild(run(r.title));
    // The agent's mark: its ring turns while its pane prints; where the pane has gone quiet the
    // agent has stopped (it is done, or it waits for you), and the mark says so. It stands on a ground
    // of its own and a press on it goes to the agent's pane (⇧W on the issue the keys are for,
    // and Go to the agent in the line's menu, do the same).
    const idle = working && (M.idle || []).includes(r.id);
    const chip = `flex:none;gap:6px;height:22px;padding:0 7px;border-radius:6px;cursor:pointer;background:${BM.ink(T.fg, 0.07)};box-shadow:inset 0 0 0 1px ${BM.ink(T.fg, 0.1)}`;
    if (working && !idle) el.appendChild(row(chip, [ring(), txt('Claude', { size: 12, color: T.accent })], { title: 'Claude works on it. Go to its pane' }));
    if (idle) el.appendChild(row(chip, [txt('Claude idle', { size: 12, color: T.warning })], { title: 'Claude has stopped: it is done, or it waits for you. Go to its pane' }));
    if (o.labels) r.labels.forEach(l => el.appendChild(row('flex:none;gap:6px', [h('span', `width:7px;height:7px;border-radius:50%;background:${LABEL[l]}`), txt(l, { size: 12, color: T.dim })])));
    if (o.who && (M.scope === 'all' || M.whose)) el.appendChild(h('span', `flex:none;width:56px;text-align:right;white-space:pre;font-size:12px;color:${T.dim}`, null, [r.who === undefined ? 'you' : r.who || '']));
    if (o.date) el.appendChild(h('span', `flex:none;width:52px;text-align:right;white-space:pre;font-size:13px;color:${T.dim}`, null, [r.at]));
    ORDER.push(r.id);
    el.style.cursor = 'pointer';
    el.addEventListener('click', e => { M.at = r.id; if (e.target.closest('[data-check]')) toggle(r.id); redraw(); });
    return el;
  }
  function groupHead(g, n) {
    return row('flex:none;height:34px;padding:0 18px;gap:10px;margin-top:4px', [
      svg(9, 6, '0 0 9 6', `flex:none;transform:rotate(${g.closed ? -90 : 0}deg)`, [{ d: 'M1 1h7L4.5 5.5Z', fill: T.dim }]),
      stateIcon(g.key),
      txt(g.name, { weight: 700, color: g.closed ? T.dim : T.fg }),
      txt(String(n), { size: 13, color: T.dim })
    ]);
  }
  function list(o) {
    const box = col(`flex:1 1 0;min-height:0;overflow:${M.open === 'row-status' || M.open === 'row-context' ? 'visible' : 'hidden'};padding-bottom:6px`);
    ORDER.length = 0;
    (M.rows || GROUPS).forEach(g => {
      let all = !M.rows && M.scope === 'all' ? (OTHERS[g.key] || []).concat(g.rows) : g.rows;
      if (M.created && g.key === 'todo') all = [NEW].concat(all);
      const rows = all.filter(r => matches(r, M.filter) && !(M.done && r.id === M.shown));
      if (M.filter && !rows.length) return;
      box.appendChild(groupHead(g, M.filter ? rows.length : M.rows ? g.count || rows.length : (g.count || 0) + (M.scope === 'all' && g.count ? 1 : 0) || rows.length));
      rows.forEach(r => {
        const el = issueRow(r, o);
        // s, p, a and l change the issue under the cursor, or the ones selected: the menu opens by it.
        if (M.open === 'row-status' && M.at === r.id) { el.style.position = 'relative'; const m = menu(['Backlog', 'Todo', 'In Progress', 'In Review', 'Done', 'Canceled'], null, `Status of ${M.picked.length} issues`); m.style.left = '96px'; m.style.top = '36px'; el.appendChild(m); }
        if (M.open === 'row-context' && M.at === r.id) { el.style.position = 'relative'; el.appendChild(issueMenu()); }
        box.appendChild(el);
      });
    });
    // A list brings 500 issues at most, and says so where it was cut.
    if (M.cap) box.appendChild(row('flex:none;padding:12px 18px 0', [run('The 500 issues changed last. Filter them, or go to a list, for the others.', { size: 12.5, color: T.dim })]));
    return box;
  }
  // ── the head: which list, and what is asked of it ──
  const chevron = () => svg(8, 5, '0 0 8 5', 'flex:none;display:block', [{ d: 'M1 1l3 3 3-3', fill: 'none', stroke: T.dim, 'stroke-width': 1.3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]);
  // A name that gives way: where it is longer than its room it is cut with a fade (tabs::title_fade).
  function fit(text, max, o) {
    const long = text.length * (o.size || 13.5) * 0.62 > max;
    return h('span', `flex:0 1 auto;min-width:0;max-width:${max}px;overflow:hidden;white-space:pre;font-size:${o.size || 13.5}px;font-weight:${o.weight || 400};color:${o.color || T.fg}` +
      (long ? `;-webkit-mask-image:${BM.FADE};mask-image:${BM.FADE}` : ''), null, [text]);
  }
  // Which list: one control at the start of the head, the same at every width. It says the list
  // shown and its count, and opens the others (g): My issues and All issues (1 and 2 go to them from
  // the list too), what the person starred in Linear (3 to 9), each team's issues and cycle, the
  // views people saved, the projects. A long name is cut with a fade; the control grows into the
  // head's free room and moves nothing.
  function lists() {
    const cur = M.scope === 'all' ? 'all' : 'mine';
    const n = M.n != null ? M.n : cur === 'all' ? '500+' : OPEN + (M.created ? 1 : 0) - (M.done ? 1 : 0);
    const kids = M.list ? [fit(M.list.name, 190, { weight: 700 }), M.list.sub ? txt(M.list.sub, { size: 12, color: T.dim }) : null, txt(String(M.list.n), { size: 12, color: T.dim })]
      : [txt(cur === 'all' ? 'All issues' : 'My issues', { size: 13.5, weight: 700 }), txt(String(n), { size: 12, color: T.dim })];
    return row(`flex:0 1 auto;min-width:0;box-sizing:border-box;height:30px;padding:0 11px;gap:8px;border-radius:8px;cursor:pointer;background:${line(0.15)};box-shadow:inset 0 0 0 1px ${line(0.3)}`,
      kids.concat([chevron()]), { title: 'Go to another list  g' });
  }
  // The filter's field, which says how many of the list match at its own end.
  const shownOf = () => GROUPS.reduce((sum, g) => sum + g.rows.filter(r => matches(r, M.filter)).length, 0);
  const filterField = (style, typing) => field({ hint: 'Filter issues', text: M.filter || M.query, focus: !!M.filter,
    note: M.filter && !M.none ? shownOf() + ' of ' + OPEN : null, key: typing || M.query ? null : '/', style });
  // The filters Linear is asked with, under the head: the values an issue has, each a control that
  // says what is asked of it (its own name, dim, where nothing is) and opens the menu of its choices:
  // the controls and the menus the issue's own values have. f brings the row with all five, to choose
  // among; once the keyboard is back on the list the row holds the filters that are set and no other,
  // and is gone where none is.
  function filterBar() {
    const F = M.bar, at = M.barAt, all = !!at;
    const el = row('flex:none;flex-wrap:wrap;padding:0 16px 9px;gap:8px;row-gap:8px');
    if (all) el.appendChild(chip([stateIcon('backlog'), said('Status', true)], { tip: 'Status', focus: at === 'status' }));
    if (all) el.appendChild(chip([prioIcon('none'), said('Priority', true)], { tip: 'Priority' }));
    if (all || F.assignee) {
      const whose = chip([person(), F.assignee ? said(F.assignee) : said('Assignee', true)], { tip: 'Assignee', focus: at === 'assignee' });
      if (M.open === 'f-assignee') whose.appendChild(menu(['Me', 'Deniz', 'Mert', 'Ada', 'No assignee'], 'Me'));
      el.appendChild(whose);
    }
    const tags = [];
    (F.labels || []).forEach(l => { tags.push(dot(LABEL[l])); tags.push(said(l)); });
    if (all || tags.length) el.appendChild(chip(tags.length ? tags : [tag(), said('Labels', true)], { tip: 'Labels' }));
    if (all) el.appendChild(chip([box3(), said('Project', true)], { tip: 'Project' }));
    if (F.assignee || F.labels) el.appendChild(button('Clear filters', null));
    return el;
  }
  // Nothing in the list matches what was typed: the way to look in all of Linear.
  function noMatch() {
    const card = col('align-items:center;gap:12px');
    card.appendChild(txt('Nothing in My issues matches', { size: 15, weight: 700 }));
    card.appendChild(button('Search all of Linear', '⌘Enter', { primary: true }));
    return row('flex:1 1 0;justify-content:center', [card]);
  }
  // Go to: every list of the workspace, found by typing. My issues and All issues, what the person
  // starred in Linear (3 to 9 go to those from the list too), each team's issues and cycle, the views
  // people saved, the projects.
  function gotoCard() {
    const q = (M.find || '').toLowerCase();
    const SETS = [[null, [['My issues', 'Assigned to you', '1'], ['All issues', 'The workspace', '2']]], ['Favorites', FAVORITES], ['Teams', TEAM_LISTS], ['Views', VIEW_LISTS], ['Projects', PROJECT_LISTS]];
    const total = SETS.reduce((sum, set) => sum + set[1].length, 0);
    const card = col(`position:absolute;left:50%;top:44px;transform:translateX(-50%);box-sizing:border-box;width:560px;max-width:calc(100% - 32px);max-height:calc(100% - 96px);overflow:hidden;border-radius:12px;background:var(--bt-band);box-shadow:inset 0 0 0 1px ${line(0.3)},0 18px 50px rgba(0,0,0,.35)`);
    card.appendChild(row('flex:none;padding:12px 12px 10px', [field({ hint: 'Go to a view, a project, a team or a cycle', text: M.find, focus: true, style: 'flex:1 1 0;min-width:0;height:32px' })]));
    card.appendChild(h('div', `flex:none;height:1px;background:${line(0.18)}`));
    const body = col('flex:0 1 auto;min-height:0;overflow:hidden;padding:6px');
    let shown = 0;
    SETS.forEach(set => {
      const rows = set[1].filter(r => !q || r[0].toLowerCase().includes(q));
      if (!rows.length) return;
      if (set[0] && !q) body.appendChild(row('flex:none;height:26px;padding:6px 10px 0', [caps(set[0])]));
      rows.forEach(r => {
        shown++;
        body.appendChild(row(`flex:none;box-sizing:border-box;height:30px;padding:0 10px;gap:10px;border-radius:6px;` + (r[0] === M.goto ? `background:${BM.ink(T.accent, 0.37)};box-shadow:inset 0 0 0 1px ${BM.ink(T.accent, 0.7)}` : ''),
          [run(r[0], { size: 13.5 }), txt(r[1], { size: 12, color: T.dim }), r[2] ? keycap(r[2]) : null]));
      });
    });
    card.appendChild(body);
    card.appendChild(row(`flex:none;height:32px;padding:0 12px;gap:8px;box-shadow:inset 0 1px 0 ${line(0.18)}`, [keycap('Enter'), txt('Open', { size: 12, color: T.dim }), h('span', 'width:6px'), keycap('Esc'), txt('Close', { size: 12, color: T.dim }), gap(),
      txt(q ? `${shown} of ${total}` : `${total} lists`, { size: 12, color: T.dim })]));
    return card;
  }

  // The bar of the selection: the line under the page while issues are selected. How many,
  // the values to change (the room says how many of them), More (the palette, all of them) and Clear.
  // Each value opens its menu over the bar, for all of the issues selected.
  function selectionBar(n, W) {
    const el = row(`flex:none;position:relative;box-sizing:border-box;height:29px;padding:0 8px 0 12px;gap:7px;overflow:visible;background:var(--bt-band);box-shadow:inset 0 1px 0 ${line(0.3)}`);
    el.appendChild(txt(n + ' selected', { size: 12.5, weight: 700, color: T.accent }));
    el.appendChild(h('span', 'width:4px'));
    const all = [['Status', 's'], ['Priority', 'p'], ['Assignee', 'a'], ['Labels', 'l'], ['Project', '⇧P'], ['Cycle', '⇧C']];
    const shown = W >= 1000 ? all : W >= 640 ? all.slice(0, 4) : [all[0], all[2]];
    shown.forEach(a => {
      const b = button(a[0], a[1], { style: ';height:22px;padding:0 7px;position:relative' });
      if (M.open === 'bar-status' && a[0] === 'Status') {
        const m = menu(['Backlog', 'Todo', 'In Progress', 'In Review', 'Done', 'Canceled'], null, `Status of ${n} issues`);
        m.style.top = 'auto'; m.style.bottom = '28px';
        b.appendChild(m);
      }
      el.appendChild(b);
    });
    el.appendChild(gap());
    el.appendChild(button('More', '⌘K', { style: ';height:22px;padding:0 7px', tip: 'Every change, for the issues selected' }));
    el.appendChild(button('Clear', 'Esc', { style: ';height:22px;padding:0 7px' }));
    return el;
  }
  // The menu of an issue: a right click on its line, or More for a selection. Its values,
  // what is copied, and the way to it in Linear; each with its key.
  function issueMenu() {
    const card = col(`position:absolute;left:96px;top:36px;z-index:3;box-sizing:border-box;min-width:250px;padding:5px;border-radius:9px;background:var(--bt-band);box-shadow:inset 0 0 0 1px ${line(0.3)},0 14px 40px rgba(0,0,0,.4)`);
    const item = (t, k, on) => card.appendChild(row(`height:26px;padding:0 9px;gap:9px;border-radius:5px;` + (on ? `background:${BM.ink(T.accent, 0.37)}` : ''), [txt(t, { size: 13 }), gap(), txt(k, { size: 12, color: T.dim })]));
    const sep = () => card.appendChild(h('div', `height:1px;margin:4px 6px;background:${line(0.18)}`));
    [['Status', 's', true], ['Priority', 'p'], ['Assignee', 'a'], ['Assign to me', 'i'], ['Labels', 'l'], ['Project', '⇧P'], ['Cycle', '⇧C'], ['Estimate', '⇧E'], ['Due date', '⇧D'], ['Rename', 'r']].forEach(i => item(i[0], i[1], i[2]));
    sep();
    [['Copy ID', '⌘⇧I'], ['Copy branch name', '⌘⇧B'], ['Copy link', '⌘⇧L']].forEach(i => item(i[0], i[1]));
    sep();
    item('Open in Linear', '⇧O');
    return card;
  }
  // The icons of the values an issue's detail has besides its status, priority, assignee and labels.
  const cycleIcon = () => svg(14, 14, '0 0 14 14', 'flex:none;display:block', [
    { tag: 'circle', cx: 7, cy: 7, r: 5, fill: 'none', stroke: line(0.75), 'stroke-width': 1.3 },
    { d: 'M7 2v5l3 2', fill: 'none', stroke: line(0.75), 'stroke-width': 1.3, 'stroke-linecap': 'round' }]);
  const estimateIcon = () => svg(14, 14, '0 0 14 14', 'flex:none;display:block', [
    { d: 'M2 11h3V8h3V5h4', fill: 'none', stroke: line(0.75), 'stroke-width': 1.3, 'stroke-linejoin': 'round' }]);
  const dateIcon = () => svg(14, 14, '0 0 14 14', 'flex:none;display:block', [
    { tag: 'rect', x: 2, y: 3, width: 10, height: 9, rx: 2, fill: 'none', stroke: line(0.75), 'stroke-width': 1.3 },
    { d: 'M2 6h10M5 1.8v2.4M9 1.8v2.4', fill: 'none', stroke: line(0.75), 'stroke-width': 1.3, 'stroke-linecap': 'round' }]);

  // Nothing in My issues: said once, with the way to the others.
  function nothing() {
    const card = col('align-items:center;gap:12px');
    card.appendChild(txt('Nothing is assigned to you', { size: 15, weight: 700 }));
    card.appendChild(button('Show all issues', '2', { primary: true }));
    return row('flex:1 1 0;justify-content:center', [card]);
  }
  // The bar of the pane. The list at the start, then the free room, then places of a width of their own.
  // It is measured by the pane, so an issue opened beside the list changes nothing in it; what is
  // selected, what is typed and the issue the cursor is on change words inside a place, never the place.
  function head(o) {
    const typing = !!M.filter || M.panel === 'work' || M.panel === 'new';
    const form = M.panel === 'work' || M.panel === 'new';
    const el = row('flex:none;padding:13px 16px 9px;gap:10px');
    el.appendChild(lists());
    el.appendChild(gap());
    if (!o.tight) el.appendChild(filterField(`flex:none;width:${o.wide ? 260 : 200}px;height:28px`, typing));
    // (The buttons keep their keys while words are typed or a form is open: a key that went away
    // would make its button narrower and move the field beside it. New issue is dim with a form open.)
    if (o.wide) el.appendChild(button('Refresh', '⌘R', { tip: 'Updated 2 minutes ago' }));
    if (o.roomy) el.appendChild(button('New issue', 'c', { tip: 'Write an issue and add it to Linear', style: form ? ';opacity:.45;cursor:default' : '' }));
    return el;
  }
  function foot(keys, o) {
    const el = row(`flex:none;box-sizing:border-box;height:29px;padding:0 12px;gap:14px;overflow:hidden;background:var(--bt-band);box-shadow:inset 0 1px 0 ${line(0.3)}`);
    keys.forEach(k => el.appendChild(row('flex:none;gap:6px', [keycap(k[0]), txt(k[1], { size: 12, color: T.dim })])));
    el.appendChild(gap());
    if (!o.tight) el.appendChild(row('flex:none;gap:6px', [keycap('⌘K'), txt('commands', { size: 12, color: T.dim })]));
    el.appendChild(row('flex:none;gap:6px', [keycap('?'), txt('keys', { size: 12, color: T.dim })]));
    return el;
  }

  // ── an issue, beside the list ──
  const para = (kids, style) => h('div', `font-size:13.5px;line-height:21px;color:${line(0.9)};white-space:normal;` + (style || ''), null, kids);
  const code = text => h('span', `padding:1px 5px;border-radius:4px;background:${line(0.1)};font-size:12.5px`, null, [text]);
  function issuePanel(id) {
    // The panel keeps the issue it shows when a change takes it off the list (it was marked done):
    // what was done is seen, and can be taken back.
    const r = find(M.shown || id);
    const box = col(`flex:1 1 0;min-width:0;min-height:0;overflow:${M.open === 'status' ? 'visible' : 'hidden'};padding:13px 16px 0`);
    // What is done with the issue, over what it is: to work on it at the start of the line, to leave it
    // at the end. Work on is here and nowhere else: the issue's, whatever is selected in the list (a
    // selection changes values; it starts no agent). W presses it.
    box.appendChild(row('gap:8px', [button('Work on issue', M.renaming ? null : 'w', { primary: true, tip: 'Start an agent on it, in a pane beside this one' }), gap(), button('Open in Linear', M.renaming ? null : '⇧O'), button('Close', 'Esc')]));
    box.appendChild(row('margin-top:14px', [txt(r.id, { size: 13, color: T.dim })]));
    if (M.renaming) box.appendChild(h('div', `flex:none;box-sizing:border-box;margin:-2px -6px 5px;padding:4px 6px;border-radius:7px;font-size:16px;font-weight:700;line-height:23px;white-space:normal;cursor:text;box-shadow:inset 0 0 0 1px ${BM.ink(T.accent, 0.8)}`, null, [r.title, caret()]));
    else box.appendChild(h('div', `margin:3px 0 10px;font-size:16px;font-weight:700;line-height:23px;white-space:normal;cursor:text`, { title: 'Edit the title  e' }, [r.title]));
    // What the New issue form sets, changed here the same way: each value opens its menu. What the
    // pen does not change (the cycle) stays words.
    const values = row('flex:none;flex-wrap:wrap;gap:8px;row-gap:8px');
    const state = M.done ? ['done', 'Done'] : [r.group.key, r.group.name];
    const status = chip([stateIcon(state[0]), said(state[1])], { tip: 'Status  s', focus: M.open === 'status' });
    if (M.open === 'status') status.appendChild(menu(['Backlog', 'Todo', 'In Progress', 'In Review', 'Done', 'Canceled'], 'In Progress'));
    values.appendChild(status);
    values.appendChild(chip([prioIcon(r.prio), said(PRIO[r.prio], r.prio === 'none')], { tip: 'Priority  p' }));
    values.appendChild(chip([person(), said('Me')], { tip: 'Assignee  a' }));
    const tags = [];
    r.labels.forEach(l => { tags.push(dot(LABEL[l])); tags.push(said(l)); });
    values.appendChild(chip(tags.length ? tags : [tag(), said('Labels', true)], { tip: 'Labels  l' }));
    values.appendChild(chip([box3(), said('Project', true)], { tip: 'Project  ⇧P' }));
    values.appendChild(chip([cycleIcon(), said('Cycle 24')], { tip: 'Cycle  ⇧C' }));
    values.appendChild(chip([estimateIcon(), said('Estimate', true)], { tip: 'Estimate  ⇧E' }));
    values.appendChild(chip([dateIcon(), said('Due date', true)], { tip: 'Due date  ⇧D' }));
    box.appendChild(values);
    if (M.refused) box.appendChild(row('margin-top:12px;gap:8px', [dot(T.warning), run('Linear did not change it: this key cannot change issues', { size: 13, color: T.warning })]));
    if (!r.text) {
      // The issues round it: each a line that opens it.
      const near = col('margin-top:12px;gap:2px');
      [['Parent', 'ACM-400', 'Billing limits per plan'], ['Blocked by', 'ACM-389', 'Cache the pricing table at the edge']].forEach(n =>
        near.appendChild(row('height:24px;gap:10px;cursor:pointer', [h('span', `flex:none;width:84px;font-size:12.5px;color:${T.dim};white-space:pre`, null, [n[0]]), txt(n[1], { size: 12.5, color: T.dim }), run(n[2], { size: 13 })])));
      box.appendChild(near);
    }
    box.appendChild(h('div', `height:1px;margin:14px -16px 14px;background:${line(0.18)}`));
    if (r.text) {
      box.appendChild(para([r.text]));
      box.appendChild(row('gap:8px;margin:20px 0 4px', [caps('Comments'), txt('0', { size: 11.5, color: T.dim })]));
      box.appendChild(txt('No comments', { size: 13, color: T.dim }));
      return box;
    }
    box.appendChild(para(['The public API has no limit per key. On Nov 3 one customer’s import script took the read replicas down.']));
    box.appendChild(para(['What we want'], `margin-top:12px;font-weight:700;color:${T.fg}`));
    [['A limit per API key, 600 requests a minute unless the plan says more'], [code('429'), ' with a ', code('Retry-After'), ' header'], ['The limit shown on the usage page (ACM-371)']].forEach(kids =>
      box.appendChild(row('align-items:flex-start;gap:9px;margin-top:4px', [h('span', `flex:none;width:4px;height:4px;margin-top:9px;border-radius:50%;background:${T.dim}`), para(kids, 'flex:1 1 0;min-width:0')])));
    box.appendChild(row('gap:8px;margin:20px 0 4px', [caps('Comments'), txt('2', { size: 11.5, color: T.dim })]));
    [['Deniz', 'Nov 6', 'Redis is already there for the sessions. A sliding window in a Lua script would do.'],
     ['Mert', 'Nov 8', 'Keep a fallback for when Redis is down. We cannot fail closed on reads.']].forEach(c => {
      box.appendChild(row('gap:8px;margin-top:10px', [txt(c[0], { size: 13, weight: 700 }), txt(c[1], { size: 12, color: T.dim })]));
      box.appendChild(para([c[2]], 'margin-top:2px'));
    });
    box.appendChild(field({ hint: 'Leave a comment', key: '⇧M', style: 'flex:none;margin-top:14px;height:32px' }));
    return box;
  }

  // ── Work on: what the agent gets, and where it starts ──
  function formRow(label, control, note, close) {
    const el = col(`gap:6px;margin-top:${close ? 7 : 12}px`);
    el.appendChild(row('gap:10px', [h('span', `flex:none;width:64px;font-size:13px;color:${T.dim};white-space:pre`, null, [label]), control]));
    if (note) el.appendChild(row('gap:0;padding-left:74px', [run(note, { size: 12, color: T.dim })]));
    return el;
  }
  // The form of Work on is for the one issue. It asks what the start needs: the agent, the folder,
  // where the pane goes, and whether the issue moves to In Progress; and, last, words of the person's
  // for the agent (Prompt, optional: "release it when it is done"), which end its prompt (user
  // 2026-11-19). The file the agent is given holds the issue; left empty, the person writes to
  // the agent in its pane.
  function workPanel(short) {
    const r = find(M.at);
    const box = col('flex:1 1 0;min-width:0;min-height:0;overflow:hidden;padding:13px 16px 0');
    box.appendChild(row('gap:8px', [txt('Work on ' + r.id, { size: 15, weight: 700 }), gap(), button('Close', 'Esc')]));
    box.appendChild(row('margin-top:6px;gap:10px', [run(r.title, { size: 13.5, color: line(0.9) })]));
    box.appendChild(h('div', `height:1px;margin:14px -16px 2px;background:${line(0.18)}`));
    box.appendChild(formRow('Agent', segmented(['Claude', 'Codex', 'Cursor'], 'Claude'), null, short));
    box.appendChild(formRow('Folder', segmented(['This folder', 'New worktree'], 'New worktree'), null, short));
    box.appendChild(formRow('Open in', segmented(['Split right', 'New tab'], 'Split right'), null, short));
    if (r.group.key === 'todo' || r.group.key === 'backlog') box.appendChild(formRow('Status', segmented(['In Progress', 'Unchanged'], 'In Progress'), null, short));
    const words = h('div', `flex:1 1 0;min-width:0;box-sizing:border-box;height:${short ? 38 : 76}px;padding:8px 10px;border-radius:7px;font-size:13.5px;line-height:21px;white-space:normal;cursor:text;color:${T.dim};box-shadow:inset 0 0 0 1px ${line(0.3)}`, null,
      ['More for the agent, such as: release it when it is done']);
    const prompt = row(`gap:10px;align-items:flex-start;margin-top:${short ? 7 : 12}px`, [h('span', `flex:none;width:64px;margin-top:9px;font-size:13px;color:${T.dim}`, null, ['Prompt']), words]);
    box.appendChild(prompt);
    box.appendChild(row(`margin-top:${short ? 12 : 20}px`, [button('Start Claude', '⌘Enter', { primary: true, style: ';height:32px;padding:0 14px' })]));
    return box;
  }

  // ── New issue: a title, what it is about, and what Linear's own form asks ──
  // Under the words, the values of the issue as Linear's composer has them: each a control that
  // says its value and opens a menu of the others (the host's menu). One not chosen says its own
  // name, dim. A workspace with one team has no Team; the draft stays when the form is closed, and
  // goes when the issue is made.
  const person = () => svg(14, 14, '0 0 14 14', 'flex:none;display:block', [
    { tag: 'circle', cx: 7, cy: 5, r: 2.3, fill: 'none', stroke: line(0.75), 'stroke-width': 1.4 },
    { d: 'M2.8 12a4.2 4.2 0 0 1 8.4 0', fill: 'none', stroke: line(0.75), 'stroke-width': 1.4, 'stroke-linecap': 'round' }]);
  const box3 = () => svg(14, 14, '0 0 14 14', 'flex:none;display:block', [
    { d: 'M7 1.8l4.6 2.6v5.2L7 12.2 2.4 9.6V4.4Z', fill: 'none', stroke: line(0.75), 'stroke-width': 1.3, 'stroke-linejoin': 'round' },
    { d: 'M2.6 4.5L7 7l4.4-2.5M7 7v5', fill: 'none', stroke: line(0.75), 'stroke-width': 1.3, 'stroke-linejoin': 'round' }]);
  const tag = () => svg(14, 14, '0 0 14 14', 'flex:none;display:block', [
    { d: 'M2 2.6h4.6l5.2 5.2-4.2 4.2-5.6-5.6Z', fill: 'none', stroke: line(0.75), 'stroke-width': 1.3, 'stroke-linejoin': 'round' },
    { tag: 'circle', cx: 4.8, cy: 5.2, r: 0.9, fill: line(0.75) }]);
  const dot = c => h('span', `flex:none;width:7px;height:7px;border-radius:50%;background:${c}`);
  // A value that opens a menu: what it is now (or its name, where nothing is chosen) and the mark
  // that it opens.
  function chip(kids, o) {
    o = o || {};
    const el = row(`flex:none;position:relative;box-sizing:border-box;height:28px;padding:0 9px;gap:7px;border-radius:7px;cursor:pointer;white-space:pre;background:${line(0.07)};box-shadow:inset 0 0 0 1px ${o.focus ? BM.ink(T.accent, 0.8) : line(0.3)}`, kids, { title: o.tip || null });
    el.appendChild(svg(8, 5, '0 0 8 5', 'flex:none;display:block;margin-left:1px', [{ d: 'M1 1l3 3 3-3', fill: 'none', stroke: T.dim, 'stroke-width': 1.3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]));
    return el;
  }
  const said = (text, unset) => txt(text, { size: 13, color: unset ? T.dim : T.fg });
  // The host's menu, under the control that opened it: the values, the one chosen marked.
  function menu(items, on, head) {
    const card = col(`position:absolute;left:0;top:32px;z-index:2;box-sizing:border-box;min-width:172px;padding:5px;border-radius:9px;background:var(--bt-band);box-shadow:inset 0 0 0 1px ${line(0.3)},0 14px 40px rgba(0,0,0,.4)`);
    if (head) card.appendChild(row('height:26px;padding:0 9px', [txt(head, { size: 12, color: T.dim })]));
    items.forEach(it => card.appendChild(row(`height:26px;padding:0 9px;gap:9px;border-radius:5px;` + (it === on ? `background:${BM.ink(T.accent, 0.37)}` : ''), [txt(it, { size: 13 })])));
    return card;
  }
  function newPanel(short) {
    const typed = !!M.draft;
    const box = col(`flex:1 1 0;min-width:0;min-height:0;overflow:${M.open === 'priority' ? 'visible' : 'hidden'};padding:13px 16px 0`);
    box.appendChild(row('gap:8px', [txt('New issue', { size: 15, weight: 700 }), gap(), button('Close', 'Esc')]));
    box.appendChild(field({ hint: 'Title', text: typed ? NEW.title : null, focus: !typed, style: 'flex:none;margin-top:12px;height:32px' }));
    const writing = typed && !M.open;
    const about = h('div', `flex:none;box-sizing:border-box;min-height:${short ? 58 : 104}px;margin-top:8px;padding:8px 10px;border-radius:7px;font-size:13.5px;line-height:21px;white-space:normal;cursor:text;color:${typed ? T.fg : T.dim};box-shadow:inset 0 0 0 1px ${writing ? BM.ink(T.accent, 0.8) : line(0.3)}`, null,
      typed ? [NEW.text, writing ? caret() : null] : ['Description']);
    box.appendChild(about);
    const values = row('flex:none;flex-wrap:wrap;gap:8px;row-gap:8px;margin-top:12px');
    if (M.teams) values.appendChild(chip([said('ACM')], { tip: 'Team' }));
    values.appendChild(chip([stateIcon('todo'), said('Todo')], { tip: 'Status' }));
    const prio = chip(typed ? [prioIcon('high'), said('High')] : [prioIcon('none'), said('Priority', true)], { tip: 'Priority', focus: M.open === 'priority' });
    if (M.open === 'priority') prio.appendChild(menu(['No priority', 'Urgent', 'High', 'Medium', 'Low'], 'High'));
    values.appendChild(prio);
    values.appendChild(chip([person(), said('Me')], { tip: 'Assignee' }));
    values.appendChild(chip(typed ? [dot(LABEL.bug), said('bug'), dot(LABEL.api), said('api')] : [tag(), said('Labels', true)], { tip: 'Labels' }));
    values.appendChild(chip([box3(), said('Project', true)], { tip: 'Project' }));
    box.appendChild(values);
    if (M.refused) box.appendChild(row('margin-top:14px;gap:8px', [dot(T.warning), run('Linear did not make it: this key cannot create issues', { size: 13, color: T.warning })]));
    box.appendChild(row(`margin-top:${M.refused ? 10 : 16}px`, [button('Create issue', '⌘Enter', { primary: true, style: ';height:32px;padding:0 14px' + (typed ? '' : ';opacity:.45;cursor:default'), tip: typed ? null : 'Give it a title first' })]));
    return box;
  }

  // ── the keys, all of them ──
  // The card is the palette's table in groups, a key said once: the keys of a command are caps (a
  // modifier a cap of its own), and commands that share keys are one line. It scrolls where the pane is
  // short; two columns where it is wide enough for the longest line to be whole.
  function keysCard(W, H) {
    const SETS = [
      ['Move', [[['↓', 'J'], 'Next issue'], [['↑', 'K'], 'Previous issue'], [['Home'], 'First issue'], [['End'], 'Last issue'], [['←'], 'Close the group'], [['→'], 'Open the group']]],
      ['Select', [[['X'], 'Select the issue'], [['⇧', '↑', '⇧', '↓'], 'Select more'], [['⌘', 'A'], 'Select all']]],
      ['Change', [[['S'], 'Status'], [['P'], 'Priority'], [['A'], 'Assignee'], [['I'], 'Assign to me'], [['L'], 'Labels'], [['⇧', 'P'], 'Project'], [['⇧', 'C'], 'Cycle'], [['⇧', 'E'], 'Estimate'], [['⇧', 'D'], 'Due date'], [['R'], 'Rename']]],
      ['Copy', [[['⇧', '⌘', 'I'], 'Copy ID'], [['⇧', '⌘', 'B'], 'Copy branch name'], [['⇧', '⌘', 'L'], 'Copy link']]],
      ['Issue', [[['Enter', 'O'], 'Open beside the list'], [['⇧', 'O'], 'Open in Linear'], [['⇧', '⌘', '↑'], 'Open the parent issue'], [['⇧', '⌘', '↓'], 'Open a sub-issue or a related issue'],
        [['Space'], 'Scroll the issue down'], [['⇧', 'Space'], 'Scroll the issue up'], [['W'], 'Work on the issue'], [['⇧', 'W'], 'Go to the agent'], [['⇧', 'M'], 'Leave a comment'], [['⌘', 'Enter'], 'Post the comment'], [['C'], 'New issue']]],
      ['Work on, New issue', [[['Tab'], 'Next field'], [['←', '→', 'Enter'], 'Choose'], [['⌘', 'Enter'], 'Start the agent, create the issue']]],
      ['Everywhere', [[['G'], 'Go to a list'], [['1'], 'Show my issues'], [['2'], 'Show all issues'], [['3'], 'Go to a favorite (3 to 9)'], [['/'], 'Filter issues'], [['F'], 'Filter by status, label and more'],
        [['⇧', 'F'], 'Clear the filters'], [['⌘', 'Enter'], 'Search all of Linear'], [['⌘', 'R'], 'Ask Linear again'], [['⌘', 'K'], 'Find a command'], [['?'], 'Show the keys'], [['Esc'], 'Go back']]]
    ];
    const set = s => {
      const c = col('gap:7px;margin-bottom:18px');
      c.appendChild(caps(s[0]));
      s[1].forEach(k => c.appendChild(row('gap:8px;height:22px;flex:none', k[0].map(keycap).concat([run(k[1], { size: 13, color: line(0.9) })]))));
      return c;
    };
    const width = Math.min(640, W - 32), inner = width - 36, two = width >= 620;
    const card = col(`position:absolute;left:50%;top:40px;transform:translateX(-50%);box-sizing:border-box;width:${width}px;padding:16px 18px 0;border-radius:12px;background:var(--bt-band);box-shadow:inset 0 0 0 1px ${line(0.3)},0 18px 50px rgba(0,0,0,.35)`);
    card.appendChild(row('gap:8px;margin-bottom:16px', [txt('Keys', { size: 15, weight: 700 }), gap(), button('Close', 'Esc')]));
    const columns = row(`align-items:flex-start;gap:28px;width:${inner}px`);
    if (two) {
      columns.appendChild(col('flex:none;width:210px', SETS.slice(0, 4).map(set)));
      columns.appendChild(col(`flex:none;width:${inner - 28 - 210}px`, SETS.slice(4).map(set)));
    } else columns.appendChild(col(`flex:none;width:${inner}px`, SETS.map(set)));
    card.appendChild(h('div', `max-height:${Math.max(H - 160, 160)}px;overflow:hidden`, null, [columns]));
    return card;
  }

  // ── first run, loading, no answer ──
  function connect() {
    const card = col('box-sizing:border-box;width:380px;max-width:calc(100% - 32px);gap:12px');
    card.appendChild(svg(28, 28, '0 0 12 12', 'display:block', BM.faceParts(BM.ICONS.linearpen)));
    card.appendChild(txt('Connect Linear', { size: 16, weight: 700 }));
    card.appendChild(col('gap:6px', [txt('API key', { size: 12, color: T.dim }), field({ hint: 'lin_api_', focus: true, style: 'height:32px' })]));
    card.appendChild(row('gap:8px', [button('Connect', 'Enter', { primary: true }), button('Create a key in Linear', null)]));
    card.appendChild(col('gap:2px', [txt('A key with Read access shows your issues.', { size: 12.5, color: T.dim }), txt('Create issues lets you make new ones.', { size: 12.5, color: T.dim }), txt('Write lets you change them.', { size: 12.5, color: T.dim })]));
    return row('flex:1 1 0;justify-content:center', [card]);
  }
  function loading() {
    const box = col('flex:1 1 0;min-height:0;overflow:hidden');
    box.appendChild(row('flex:none;padding:13px 16px 9px;gap:10px;height:28px', [txt('My issues', { size: 15, weight: 700 }), ring(T.dim), txt('Loading', { size: 13, color: T.dim })]));
    [[52, 38, 61, 44], [47, 58], [41, 66, 35]].forEach((ws, gi) => {
      box.appendChild(row('height:34px;padding:0 18px;margin-top:4px', [h('span', `width:${[112, 96, 60][gi]}px;height:10px;border-radius:5px;background:${line(0.16)}`)]));
      ws.forEach(w => box.appendChild(row('height:34px;padding:0 18px 0 42px;gap:12px', [h('span', `width:54px;height:9px;border-radius:5px;background:${line(0.08)}`), h('span', `width:${w}%;height:9px;border-radius:5px;background:${line(0.1)}`)])));
    });
    return box;
  }
  function failed() {
    const card = col('align-items:center;gap:10px');
    card.appendChild(txt('Linear did not answer', { size: 15, weight: 700 }));
    card.appendChild(txt('api.linear.app timed out after 10 s', { size: 13, color: T.dim }));
    card.appendChild(row('gap:8px;margin-top:6px', [button('Try again', 'r', { primary: true })]));
    return row('flex:1 1 0;justify-content:center', [card]);
  }

  // ── the page ──
  function page(term, b) {
    const W = b.w, H = b.h;
    const root = col(`position:absolute;left:0;right:0;top:${b.top}px;bottom:0;overflow:hidden;background:${T.bg};font-family:${BM.MONO};font-size:14px;line-height:20px;color:${T.fg};cursor:default`);
    if (M.screen) {
      root.appendChild(M.screen === 'connect' ? connect() : M.screen === 'loading' ? loading() : failed());
      root.appendChild(foot(M.screen === 'connect' ? [['Tab', 'next']] : [], { tight: W < 620 || M.screen === 'connect' }));
      return root;
    }
    const over = M.panel && W < 760;          // no room for two: the panel takes the pane
    // (At least 420: the three buttons over an issue are whole in it.)
    const panelW = Math.round(Math.min(520, Math.max(420, W * 0.44)));
    // the list's own room says what its keys hold: under 640 the line of keys is the short one
    const room = M.panel && !over ? W - panelW : W;
    const tight = room < 640;
    const short = H - b.top < 440;
    const body = row('flex:1 1 0;min-height:0;align-items:stretch');
    // The head is the list's and stays as it is whatever is beside the list (nothing, an issue, a form).
    // Under 640 of pane the filter has a line of its own over the list. An issue or a form that takes
    // the pane has it to itself: the head goes with the list, and so do its keys.
    const narrow = W < 640;
    if (!over) root.appendChild(head({ tight: narrow, wide: W >= 880, roomy: W >= 760, over }));
    if (!over) {
      const left = col('flex:1 1 0;min-width:0;min-height:0');
      if (narrow) left.appendChild(row('flex:none;padding:0 16px 8px', [filterField('flex:1 1 0;min-width:0', !!M.filter)]));
      if (M.bar) left.appendChild(filterBar());
      left.appendChild(M.empty ? nothing() : M.none ? noMatch() : list({ labels: !M.panel && W >= 760, date: W >= 420, who: !M.panel && W >= 880 }));
      body.appendChild(left);
    }
    if (M.panel) {
      const side = col(`flex:none;width:${over ? W : panelW}px;min-height:0;` + (over ? '' : `box-shadow:inset 1px 0 0 ${line(0.23)}`));
      side.appendChild(M.panel === 'issue' ? issuePanel(M.at) : M.panel === 'new' ? newPanel(short) : workPanel(short));
      body.appendChild(side);
    }
    root.appendChild(body);
    // In the form Enter is said where it chooses: on a value, not in the words.
    // Where the issue has the whole pane the list is not on the page: the arrows scroll the issue,
    // and j and k go to the issue after and the one before.
    // g goes to another list and f brings the filters; while words are typed, Command+Enter looks for
    // them in all of Linear (Enter opens the issue under the cursor, as it does).
    const more = tight ? [['g', 'go to'], ['f', 'filter']] : [['s', 'status'], ['g', 'go to'], ['f', 'filter']];
    const KEYS = M.goto ? []
      : M.open === 'f-assignee' ? [['↑ ↓', 'move'], ['Enter', 'choose'], ['Esc', 'close']]
      : M.barAt ? [['Tab', 'next'], ['Enter', 'choose'], ['Esc', 'back to the list']]
      : M.none ? [['⌘Enter', 'search all of Linear'], ['Esc', 'clear']]
      : M.hint ? [['↑ ↓', 'move'], ['Enter', 'open'], ['⌘Enter', 'search all of Linear']].concat(tight ? [] : [['Esc', 'clear']])
      : M.list && M.list.search ? [['↑ ↓', 'move'], ['x', 'select'], ['Enter', 'open'], ['Esc', 'back']]
      : M.renaming ? [['Enter', 'save'], ['Esc', 'cancel']]
      : M.empty ? [['g', 'go to'], ['f', 'filter']]
      : over && M.panel === 'issue' ? [['↑ ↓', 'scroll'], ['j k', 'next issue'], ['s', 'status']]
      : (M.picked || []).length ? (tight ? [['↑ ↓', 'move'], ['x', 'select'], ['s', 'status'], ['Esc', 'clear']] : [['↑ ↓', 'move'], ['x', 'select'], ['Shift ↑ ↓', 'select more'], ['Enter', 'open'], ['s', 'status'], ['Esc', 'clear the selection']])
      : !M.panel || M.panel === 'issue' ? [['↑ ↓', 'move'], ['x', 'select'], ['Enter', 'open']].concat(M.panel === 'issue' && !tight ? [['Space', 'scroll']] : [], more)
      : M.panel === 'new' ? [['Tab', 'next field']].concat(M.open ? [['Enter', 'choose']] : [])
      : [['Tab', 'next field'], ['← →', 'choose']];
    const n = (M.picked || []).length;
    root.appendChild(n && !over ? selectionBar(n, W) : foot(KEYS, { tight }));
    if (M.keys) { root.appendChild(h('div', `position:absolute;inset:0;background:${BM.ink(T.bg, 0.55)}`)); root.appendChild(keysCard(W, H - b.top)); }
    if (M.goto) { root.appendChild(h('div', `position:absolute;inset:0;background:${BM.ink(T.bg, 0.55)}`)); root.appendChild(gotoCard()); }
    return root;
  }
  BM.Page = { render: page };

  // ── the window round it ──
  function data(now) {
    const P = '~/code/acme-app';
    const lin = { id: 'lin', g: 'app', ic: 'linearpen', t: 'linearpen', dir: P, term: BM.term.view({ view: { program: 'linearpen', title: M.screen === 'connect' ? null : 'acme', face: BM.ICONS.linearpen } }) };
    if (M.split) {
      const a = { st: 'working', at: now - 21 * 1000, dir: P + '-acm-412', branch: 'you/acm-412-add-rate-limiting', title: 'ACM-412 Add rate limiting to the public API', ic: 'claude' };
      BM.term.AGENT.steps = [
        [['⏺ ', 'fg'], ['Read', 'fg', 600], ['(issues.md)', 'dim']],
        [['  ⎿  ', 'dim'], ['3 issues, 7 comments', 'dim']],
        [],
        [['⏺ ', 'fg'], ['Search', 'fg', 600], ['(pattern: "middleware", path: "api/src")', 'dim']],
        [['  ⎿  ', 'dim'], ['Found 6 files', 'dim']],
        []
      ];
      lin.agents = [a];
      lin.panes = 2;
      lin.focus = 0;
      lin.tree = { d: 'h', a: { p: BM.Win.newPane(lin, 0, null) }, b: { p: BM.Win.newPane(lin, 1, a) }, r: 0.5 };
    }
    return {
      groups: [{ id: 'app', name: 'acme-app' }],
      sel: 'lin',
      tabs: [
        { id: 'web', g: 'app', ic: 'prompt', t: 'npm run dev', term: BM.term.shell({ path: BM.term.abs(P + '/web'), branch: 'main', ports: [5173], blocks: [BM.term.block('npm run dev', { started: now - 95 * 1000 })], busy: true }) },
        lin,
        { id: 'tests', g: 'app', ic: 'claude', t: 'Fix flaky checkout test', agents: [{ st: 'idle', at: now - 2 * 3600 * 1000, dir: P + '/web', branch: 'fix/checkout-test' }] },
        { id: 'repo', g: 'app', ic: 'prompt', t: 'acme-app', term: BM.term.shell({ path: BM.term.abs(P), branch: 'main', blocks: [BM.term.block('git status -sb')] }) }
      ]
    };
  }

  BM.variant = {
    title: 'linearpen',
    description: 'A pen for Linear: your issues in the pane, and an agent started on the ones you pick.',
    settings: { 'mock.w': 1280, 'mock.h': 800 },
    data,
    aside: SHOT ? 0 : 292
  };

  // ── beside the window: the moments, to walk through them ──
  // a neutral ground round the window, so a dark theme is not judged against a white page
  document.documentElement.style.background = '#3a3f47';
  const whenReady = fn => (document.body ? fn() : addEventListener('DOMContentLoaded', fn));
  if (!SHOT) whenReady(() => {
    // One list, in the order of a person's use: the list, what is done to issues, the lists and the
    // search, the keys and the screens, a new issue, changing one.
    const LIST = [
      ['big', 'List (My issues)'], ['big-select', 'Selection: 3 issues (only to change values)'], ['big-issue', 'Issue open: Work on is in the detail'], ['big-select-issue', 'Issue open with a selection'],
      ['big-work', 'Work on: form (one issue, from the detail)'], ['big-select-menu', 'Selection bar: status menu'], ['big-context', 'Right click: issue menu'],
      ['all', 'All issues'], ['empty', 'Nothing assigned to me'], ['filter', 'Filter'], ['started', 'Agent started (split)'], ['started-idle', 'Agent stopped (idle)'],
      ['goto', 'g: lists'], ['goto-typed', 'g: find by typing'], ['cycle', 'The team\'s cycle'], ['all-big', 'All issues 500+'],
      ['filter-bar', 'f: filter row'], ['filter-menu', 'f: assignee menu'], ['filtered', 'Filtered'],
      ['search-hint', 'While typing: search all of Linear'], ['search-none', 'Not in the list'], ['search', 'Results from all of Linear'],
      ['keys', 'Keys'], ['connect', 'First run: key'], ['loading', 'Loading'], ['error', 'Linear did not answer'],
      ['new', 'New issue: empty form'], ['new-typed', 'New issue: typed'], ['new-menu', 'New issue: a value\'s menu'], ['new-teams', 'New issue: several teams'],
      ['new-error', 'New issue: Linear refused'], ['created', 'New issue created'],
      ['edit-menu', 'Change: status menu'], ['edit-done', 'Change: set to Done'],
      ['edit-title', 'Change: title'], ['edit-many', 'Change: status of the selected'], ['edit-error', 'Change: Linear refused']
    ];
    const KEEP = 'linearpen-aside-scroll';
    const panel = h('div', 'position:fixed;right:0;top:0;bottom:0;width:292px;box-sizing:border-box;padding:14px 14px 18px;overflow:auto;background:#1b1e24;border-left:1px solid #30343c;font:13px -apple-system,sans-serif;color:#9aa1ad;z-index:10');
    // Loading the page again (another size, another theme, a split) keeps the list where it was.
    const go = patch => { const u = new URLSearchParams(location.search); for (const k in patch) patch[k] == null ? u.delete(k) : u.set(k, patch[k]); try { sessionStorage.setItem(KEEP, String(panel.scrollTop)); } catch (e) { /* no storage: the list starts at its top */ } location.search = u.toString(); };
    const base = name => name.replace(/-split$/, '');
    const beside = () => /-split$/.test(STATE);
    const same = (a, b) => !!a.split === !!b.split && (a.screen === 'connect') === (b.screen === 'connect');
    // A moment that needs the same window is drawn in it; another loads the page.
    function show(name) {
      const next = MOMENTS[name];
      if (!next) return;
      if (!globalThis.mock || !same(next, M)) return go({ lp: name });
      STATE = name; M = Object.assign({}, next);
      const u = new URLSearchParams(location.search); u.set('lp', name); history.replaceState(null, '', '?' + u.toString());
      redraw(); build();
    }
    const css = 'display:block;padding:5px 10px;border-radius:7px;font:13px -apple-system,sans-serif;color:#d8dbe2;cursor:pointer;text-decoration:none';
    const title = text => h('div', 'margin:14px 10px 5px;font-weight:600;color:#fff', null, [text]);
    const item = (label, on, press) => { const a = h('a', css + (on ? ';background:#343a46;color:#fff' : ''), null, [label]); a.addEventListener('click', press); return a; };
    const pair = items => { const box = h('div', 'display:flex;gap:6px;margin:0 6px 6px'); items.forEach(it => { const a = item(it[0], it[1], it[2]); a.style.cssText += ';flex:1 1 0;text-align:center;box-shadow:inset 0 0 0 1px #30343c'; box.appendChild(a); }); return box; };
    function build() {
      const at = panel.scrollTop;
      panel.textContent = '';
      const names = LIST.map(n => beside() && MOMENTS[n[0] + '-split'] ? n[0] + '-split' : n[0]);
      const i = names.indexOf(STATE);
      const hasSplit = !!MOMENTS[base(STATE) + '-split'];
      panel.appendChild(h('div', 'margin:0 10px 8px;font-weight:600;color:#fff', null, ['linearpen · moments']));
      panel.appendChild(pair([['‹ Previous', false, () => show(names[(i - 1 + names.length) % names.length])], ['Next ›', false, () => show(names[(i + 1) % names.length])]]));
      const where = pair([['Wide pane', !beside(), () => show(base(STATE))], ['Beside the agent', beside(), () => hasSplit && show(base(STATE) + '-split')]]);
      if (!hasSplit) where.style.opacity = '.45';
      panel.appendChild(where);
      LIST.forEach((n, k) => panel.appendChild(item(n[1], names[k] === STATE, () => show(names[k]))));
      panel.appendChild(h('div', 'margin:8px 10px 0;font-size:12px;line-height:17px;color:#8d94a1', null, ['The list is live: click a row, move with ↑ ↓ or j k, select with x, open with Enter, close with Esc. Work on is only in an issue\'s detail: not in the list, and a selection does not change it. [ and ] go to the previous and next moment.']));
      panel.appendChild(title('Appearance'));
      [['Dark (bateri)', { theme: null }], ['Light (bateri-light)', { theme: 'bateri-light' }], ['Nord', { theme: 'nord' }], ['Gruvbox light', { theme: 'gruvbox-light' }]].forEach(t => panel.appendChild(item(t[0], false, () => go(t[1]))));
      panel.appendChild(title('Size'));
      [['Wide window', { settings: null }], ['80 × 24', { settings: JSON.stringify({ 'mock.w': 700, 'mock.h': 486, 'mock.sidebar': false, 'appearance.tab_position': 'top' }) }]].forEach(t => panel.appendChild(item(t[0], false, () => go(t[1]))));
      panel.scrollTop = at;
    }
    document.body.appendChild(panel);
    build();
    try { panel.scrollTop = +sessionStorage.getItem(KEEP) || 0; } catch (e) { /* no storage */ }
    // The keys of a moment, tried on the page: the arrows and j, k move the cursor, x selects,
    // Enter opens the issue and closes it, Esc closes it or clears what is selected. [ and ] go to the
    // moment before and the one after.
    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
      let did = true;
      if (e.key === '[' || e.key === ']') { const all = Array.from(panel.querySelectorAll('a')), k = all.findIndex(a => a.textContent.endsWith(e.key === '[' ? 'Previous' : 'Next ›')); if (k >= 0) all[k].click(); }
      else if (M.goto || M.screen || !M.at) did = false;
      else {
        const k = ORDER.indexOf(M.at);
        if (e.key === 'ArrowDown' || e.key === 'j') M.at = ORDER[Math.min(ORDER.length - 1, k + 1)] || M.at;
        else if (e.key === 'ArrowUp' || e.key === 'k') M.at = ORDER[Math.max(0, k - 1)] || M.at;
        else if (e.key === 'x') toggle(M.at);
        else if (e.key === 'Enter') M.panel = M.panel ? null : 'issue';
        else if (e.key === 'Escape') { if (M.panel) M.panel = null; else M.picked = null; }
        else did = false;
        if (did) redraw();
      }
      if (did) { e.preventDefault(); e.stopPropagation(); }
    }, true);
  });
})();
