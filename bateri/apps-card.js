// The question a new server asks once (set 095): the programs of the person's list that are not on the
// machine bateri just connected to. A card over the top right of the server's pane, where a terminal's oldest
// lines are and not its input: it takes no keyboard but ⌘Enter and ⌘Esc (Shell ▸ Install Programs Here), so the
// person keeps typing, and it waits until it is answered (apps_card.rs). Only on a server with shell
// integration and not marked Production; once for a server, on the first pane of one tab.
// Driven by events: { type: 'appsCard', scene: 'ask' | 'many' | 'none' | 'installing' | 'failed' | 'done' }.
(function () {
  const { h, T, Win } = BM;
  const READY_MS = 3000;   // apps_card.rs: READY_SECONDS
  // The server and the programs it lacks, from outside: { host, user, path, lists: { two: [...], many: [...] } }.
  const said = () => (BM.demos && BM.demos.appsCard) || { host: 'server', user: 'you', path: '~', lists: { two: ['program'], many: ['program'] } };
  const CN = { stage: 'gone', rows: [], mock: null };
  const fill = names => names.map(name => ({ name, on: true, st: '', why: '' }));
  const later = fn => setTimeout(fn, 1300);
  const win = () => CN.mock && CN.mock.win;
  const redraw = () => { const w = win(); if (w) w.render(); };

  // A tab on a plain server, not one marked production, where nobody asks: made once, the first time.
  function tabOn(w) {
    const { host, user, path } = said();
    let t = w.tabs.find(x => x.host === host && x.apps);
    if (t) return t;
    const near = w.tabs.find(x => x.id === w.o.sel);
    t = { id: 'server-' + host, apps: true, g: near ? near.g : null, ic: 'server', t: `${user}@${host}:${path}`, host, term: BM.term.shell({ remote: { host, user, path }, blocks: [BM.term.block('ls')] }) };
    w.tabs.unshift(t);
    return t;
  }
  function scene(s, mock) {
    CN.mock = mock || CN.mock;
    CN.rows = fill(s === 'many' ? said().lists.many : said().lists.two);
    CN.stage = ({ installing: 'installing', failed: 'failed', done: 'done', gone: 'gone' })[s] || 'ask';
    if (s === 'none') CN.rows.forEach(r => { r.on = false; });
    if (s === 'installing') { CN.rows[0].st = 'ok'; CN.rows[1].st = 'busy'; }
    if (s === 'failed') { CN.rows[0].st = 'ok'; CN.rows[1].st = 'bad'; CN.rows[1].why = 'No space left on this machine.'; }
    if (s === 'done') { CN.rows.forEach(r => { r.st = 'ok'; }); setTimeout(() => { if (CN.stage === 'done') { CN.stage = 'gone'; redraw(); } }, READY_MS); }
    const w = win();
    if (w && CN.stage !== 'gone') w.select(tabOn(w).id); else redraw();
  }

  // ── its parts ──
  const FONT = 'font:12.5px/1.35 -apple-system,BlinkMacSystemFont,system-ui,sans-serif';
  const edge = () => BM.ink(T.fg, 0.16);
  if (!document.getElementById('cn-style')) {
    const st = document.createElement('style');
    st.id = 'cn-style';
    st.textContent = '@keyframes cn-spin{to{transform:rotate(360deg)}} .cn-btn:hover{filter:brightness(.93)}';
    document.head.appendChild(st);
  }
  function button(text, key, kind, on, act) {
    const main = kind === 'main';
    const b = h('button', `${FONT};height:24px;padding:0 10px;border:0;border-radius:7px;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;cursor:${on ? 'pointer' : 'default'};opacity:${on ? 1 : 0.45};background:${main ? T.accent : BM.ink(T.fg, 0.1)};color:${main ? T.bg : T.fg};box-shadow:0 0 0 .5px ${edge()}`, { class: 'cn-btn' }, [
      text, key ? h('span', 'opacity:.6;font-size:11.5px', null, [key]) : null
    ]);
    if (on) b.addEventListener('click', e => { e.stopPropagation(); act(); });
    return b;
  }
  const svg16 = inner => { const s = h('span', 'display:block;width:14px;height:14px;flex:none'); s.innerHTML = `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`; return s; };
  function mark(r) {
    if (r.st === 'ok') return h('span', `width:16px;height:16px;flex:none;display:grid;place-items:center`, null, [h('i', `width:7px;height:7px;border-radius:50%;background:${T.success}`)]);
    if (r.st === 'busy') return h('i', `width:11px;height:11px;margin:2.5px;flex:none;box-sizing:border-box;border-radius:50%;border:1.5px solid ${T.dim};border-top-color:transparent;animation:cn-spin .8s linear infinite`);
    if (r.st === 'bad') { const s = svg16('<path d="M8 2.2 14.3 13.3H1.7Z"/><path d="M8 6.4v3.2"/><path d="M8 11.5v.1"/>'); s.style.color = T.warning; return s; }
    if (CN.stage !== 'ask') return h('span', 'width:16px;height:16px;flex:none');
    const box = h('span', `width:16px;height:16px;flex:none;border-radius:4px;display:grid;place-items:center;cursor:pointer;color:${T.bg};background:${r.on ? T.accent : 'transparent'};box-shadow:inset 0 0 0 1px ${r.on ? T.accent : BM.ink(T.fg, 0.35)}`, { role: 'checkbox', 'aria-checked': String(r.on), 'aria-label': r.name });
    if (r.on) box.appendChild(svg16('<path d="m4 8.4 2.7 2.6L12 5.4"/>'));
    box.addEventListener('click', e => { e.stopPropagation(); r.on = !r.on; redraw(); });
    return box;
  }
  function list() {
    return h('div', 'display:flex;flex-direction:column;gap:6px;max-height:132px;overflow:auto;margin-top:8px', null, CN.rows.map(r => h('div', 'display:flex;gap:6px;align-items:flex-start;min-width:0', null, [
      mark(r),
      h('div', 'min-width:0;flex:1', null, [
        h('div', 'white-space:nowrap;overflow:hidden;-webkit-mask-image:linear-gradient(to left,transparent 0,#000 22px)', { title: r.name }, [r.name]),
        r.why ? h('div', `color:${T.dim};font-size:11.5px;margin-top:1px`, null, [r.why]) : null
      ])
    ])));
  }
  function install() {
    CN.rows = CN.rows.filter(r => r.on);
    CN.stage = 'installing';
    CN.rows.forEach((r, i) => { r.st = i ? '' : 'busy'; });
    redraw();
    const step = i => later(() => {
      if (CN.stage !== 'installing') return;
      CN.rows[i].st = 'ok';
      if (CN.rows[i + 1]) { CN.rows[i + 1].st = 'busy'; redraw(); step(i + 1); return; }
      CN.stage = 'done'; redraw();
      setTimeout(() => { if (CN.stage === 'done') { CN.stage = 'gone'; redraw(); } }, READY_MS);
    });
    step(0);
  }
  function retry() {
    const r = CN.rows.find(x => x.st === 'bad');
    if (!r) return;
    r.st = 'busy'; r.why = ''; CN.stage = 'installing'; redraw();
    later(() => { r.st = 'ok'; CN.stage = 'done'; redraw(); });
  }
  const skip = () => { CN.stage = 'gone'; redraw(); };
  function body() {
    const any = CN.rows.some(r => r.on);
    const title = ({ ask: `Programs you follow aren’t on ${said().host}`, installing: `Installing on ${said().host}`, failed: `Installing on ${said().host}`, done: `Ready on ${said().host}` })[CN.stage];
    const buttons = CN.stage === 'ask'
      ? [button('Not Here', '⌘Esc', '', true, skip), button('Install', '⌘Enter', 'main', any, install)]
      : CN.stage === 'failed' ? [button('Close', '', '', true, skip), button('Try Again', '', 'main', true, retry)] : null;
    return [
      h('div', 'font-weight:600', null, [title]),
      list(),
      buttons ? h('div', 'display:flex;justify-content:flex-end;gap:8px;margin-top:12px', null, buttons) : null
    ];
  }
  const card = box => h('div', `position:absolute;top:${(box.top || 0) + 10}px;right:12px;width:264px;box-sizing:border-box;padding:11px 12px;border-radius:10px;${FONT};color:${T.fg};background:${T.bg};box-shadow:0 0 0 .5px ${edge()},0 10px 28px rgba(0,0,0,.3)`, { role: 'status' }, body());
  // ── over the pane ──
  const render = BM.Pane.render;
  BM.Pane.render = function (pane, box) {
    const root = render(pane, box);
    if (CN.stage === 'gone' || !box.tab || box.tab.host !== said().host || !box.live) return root;
    const first = box.tab.tree ? Win.leaves(box.tab.tree)[0] : pane;
    if (first !== pane) return root;
    root.appendChild(card(box));
    return root;
  };

  // ⌘Enter and ⌘Esc are the menu's items, greyed unless a card asks over this tab.
  addEventListener('keydown', e => {
    if (CN.stage !== 'ask' || !e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    if (e.key === 'Enter' && CN.rows.some(r => r.on)) { e.preventDefault(); e.stopPropagation(); install(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); skip(); }
  }, true);
  BM.appsCard = { scene, asking: () => CN.stage === 'ask', install: () => CN.stage === 'ask' && CN.rows.some(r => r.on) && install(), notHere: () => CN.stage === 'ask' && skip() };
})();
