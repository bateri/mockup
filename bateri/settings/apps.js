// Settings ▸ Apps: the programs bateri follows, the Add field, and the sheets that approve a key and
// remove a program (sets 094 and 095; settings_window/apps.rs). A page of its own file, as in the app:
// `app.js` holds the rows that are settings.toml keys, this one the list that is written only by its
// own buttons. `app.js` makes it once it has its helpers: BS.createApps({ h, svg, render }).
(() => {
  'use strict';
  globalThis.BS.createApps = ({ h, svg, render }) => {
  // ---------- the data: made-up programs and made-up keys (none is bateri's) ----------
  const KEY_A = 'ed25519:q7Hc2yTn0uZk4Vd1XbRw8LpM3sJf6EaN9gYtOiKh5vU=';
  const KEY_B = 'ed25519:Zk3mP9wLq1xD7sVb0nJ4tHc8RaE2yUf6OgIiKd5Yh+A=';
  const KEY_C = 'ed25519:Nb6wQe1Tz8yVh3Kp0LxD5sMc9RaJ2uFg7OiYt4EdHk+=';
  const mk = (name, version, source, state, extra) => ({ name, version, source, state, ...extra });
  const TEXTPEN = mk('textpen', '1.0.0', 'bateri/textpen', 'ok');
  const SCENARIOS = {
    default: { title: 'Today’s list', sub: 'Only textpen: signed with bateri’s own key, no approval needed', apps: () => [TEXTPEN] },
    all: { title: 'Every state', sub: 'Eight rows: one state per row', apps: () => [
      TEXTPEN,
      mk('notes', '0.3.1', 'acme/notes', 'ok'),
      mk('sketch', '2.1.0', 'mina/sketch', 'needs', { newer: '3.0.0' }),
      mk('lab', '0.9.0', 'https://lab.example.org/app.json', 'await', { key: KEY_B }),
      mk('draw', '1.4.2', 'kai/draw', 'changed', { key: KEY_C, was: KEY_A }),
      mk('mono', '1.0.0', 'olga/mono', 'nothere'),
      mk('flaky', '', 'dev/flaky', 'fail', { why: 'Can’t reach github.com' }),
      mk('twin', '', 'zoe/notes', 'fail', { why: 'Another program already has this name', stuck: true }),
    ] },
    long: { title: 'Long names', sub: 'When name, source and status do not fit: the last 22 pt fades, the full text is in the tooltip', apps: () => [
      TEXTPEN,
      mk('kubernetes-cluster-resource-inspector-and-log-follower', '12.4.10', 'platform-engineering-tools/kubernetes-cluster-resource-inspector', 'ok'),
      mk('lab', '0.9.0', 'https://downloads.internal.example-company.org/releases/latest/lab/app.json', 'await', { key: KEY_B }),
      mk('flaky', '', 'dev/flaky', 'fail', { why: 'Can’t reach downloads.internal.example-company.org' }),
    ], sheet: null },
    hover: { title: 'On hover', sub: 'The sign’s words: what happened, what happens next', apps: () => SCENARIOS.all.apps(), tip: 'sketch' },
    'hover-ok': { title: 'On hover: up to date', sub: 'The green dot’s tooltip shows the last check', apps: () => SCENARIOS.all.apps(), tip: 'textpen' },
    'hover-nothere': { title: 'On hover: no file on this computer', sub: 'Gray dot; the sentence about servers is gone', apps: () => SCENARIOS.all.apps(), tip: 'mono' },
    'hover-stuck': { title: 'On hover: an error for the author to fix', sub: 'Trying again will not fix it: no Try Again', apps: () => SCENARIOS.all.apps(), tip: 'twin' },
    'check-now': { title: 'Check Now pressed', sub: 'A ring in the header; failed rows are tried again', apps: () => SCENARIOS.all.apps(), checking: true },
    unchecked: { title: 'Check did not start', sub: 'A triangle on every row; Check Now in the header tries again', apps: () => SCENARIOS.all.apps().map(a => ({ ...a, state: 'unchecked', version: '' })), tip: 'textpen' },
    'sheet-remove': { title: 'Remove: confirmation', sub: 'The question from the trash can; Cancel is the default', apps: () => SCENARIOS.all.apps(), sheet: () => ({ kind: 'remove', name: 'notes', version: '0.3.1', source: 'acme/notes' }) },
    'sheet-long': { title: 'Approval sheet: long source', sub: 'On the sheet the name and source are not cut off; the line wraps', apps: () => SCENARIOS.long.apps(), sheet: () => ({ from: 'row', name: 'lab', version: '0.9.0', source: 'https://downloads.internal.example-company.org/releases/latest/lab/app.json', key: KEY_B }) },
    empty: { title: 'Empty list', sub: 'The file has sources = []', apps: () => [] },
    'add-typing': { title: 'Add: typing', sub: 'Add turns blue once something is typed', apps: () => [TEXTPEN], add: { text: 'acme/notes' } },
    'add-looking': { title: 'Add: looking up', sub: 'The source is being read; a spinning ring where Add was', apps: () => [TEXTPEN], add: { text: 'acme/notes', looking: true } },
    'add-error': { title: 'Add: not found', sub: 'The message sits under the field; nothing was written', apps: () => [TEXTPEN], add: { text: 'acme/missing', error: 'No release of acme/missing has an app.json.' } },
    'sheet-new': { title: 'Approval sheet: new key', sub: 'An unknown key, coming from Add', apps: () => [TEXTPEN], add: { text: 'acme/notes' }, sheet: () => ({ from: 'add', name: 'notes', version: '0.3.1', source: 'acme/notes', key: KEY_A }) },
    'sheet-changed': { title: 'Approval sheet: key changed', sub: 'Updates have stopped; the old and new keys side by side', apps: () => SCENARIOS.all.apps(), sheet: () => ({ from: 'row', name: 'draw', version: '1.5.0', source: 'kai/draw', key: KEY_C, was: KEY_A }) },
  };
  // ---------- state ----------
  const S = { scenario: 'default', apps: [], sheet: null, add: { text: '', looking: false, error: null }, toast: null, focusAdd: false, checking: false, checkedAt: 'today at 12:31', tipFor: null };
  let timers = [];
  const later = (ms, fn) => { const t = setTimeout(fn, ms); timers.push(t); };

  function load(id) {
    const sc = SCENARIOS[id] || SCENARIOS.default;
    timers.forEach(clearTimeout); timers = [];
    S.scenario = id in SCENARIOS ? id : 'default';
    S.apps = sc.apps().map(a => ({ ...a }));
    S.add = { text: '', looking: false, error: null, ...(sc.add || {}) };
    S.sheet = sc.sheet ? sc.sheet() : null;
    S.toast = null;
    S.tipFor = sc.tip || null;
    S.checking = false; S.checkedAt = 'today at 12:31';
    if (S.add.looking) later(2600, () => { S.add.looking = false; render(); });
    if (sc.checking) return checkNow(8000);
    render();
  }

  // ---------- the page ----------
  const STATUS = a => {
    switch (a.state) {
      case 'ok': return ['ok', 'Up to date', `Checked ${S.checkedAt}.`];
      case 'checking': return ['busy', 'Checking', 'bateri is looking at it.'];
      case 'unchecked': return ['warn', 'Not checked', 'bateri could not start checking. Check\u00a0Now tries again.'];
      case 'busy': return ['busy', `Downloading ${a.version}`, ''];
      case 'needs': return ['warn', `${a.newer} needs a newer bateri`, `${a.version} stays until bateri is updated.`];
      case 'await': return ['warn', 'Waiting for approval', 'Review shows who signed it.'];
      case 'changed': return ['bad', 'Signed with another key', 'Updates stopped. Review to decide.'];
      case 'nothere': return ['', 'No file for this computer', 'Its author has not built it for this kind of computer.'];
      case 'fail': return ['warn', a.why, a.stuck ? 'Its author has to fix it, or remove it.' : 'bateri tries again soon.'];
      default: return ['', '', ''];
    }
  };

  let tipTimer = 0;
  function showTip(el) {
    hideTip();
    const t = h('div', { class: 'tip', role: 'tooltip' }, h('b', {}, el.dataset.tip), el.dataset.more && h('span', {}, el.dataset.more));
    const win = document.querySelector('.win') || document.body, wr = win.getBoundingClientRect();
    win.append(t); // inside the window: its colours are the window's
    const r = el.getBoundingClientRect(), w = t.offsetWidth;
    t.style.top = `${r.bottom + 6}px`;
    t.style.left = `${Math.max(wr.left + 8, Math.min(r.left + r.width / 2 - w / 2, wr.right - w - 8))}px`;
  }
  function hideTip() { clearTimeout(tipTimer); document.querySelectorAll('.tip').forEach(t => t.remove()); }
  document.addEventListener('mouseover', e => {
    const el = e.target.closest && e.target.closest('[data-tip]');
    if (!el) return;
    clearTimeout(tipTimer); tipTimer = setTimeout(() => showTip(el), 450);
  });
  document.addEventListener('mouseout', e => { if (e.target.closest && e.target.closest('[data-tip]')) hideTip(); });

  function markCut() {
    document.querySelectorAll('.app .nm, .app .d, .app .st .tx').forEach(e => e.classList.toggle('cut', e.scrollWidth > e.clientWidth + 1));
  }

  // Every status is a sign: a dot when all is well (green) or there is nothing to do (grey), a
  // turning ring while it downloads, a triangle for a warning. Its words are in the tooltip.
  const WARN = new Set(['needs', 'await', 'changed', 'fail', 'unchecked']);

  function appRow(a) {
    const [cls, text, more] = STATUS(a);
    const decide = a.state === 'await' || a.state === 'changed';
    // Try Again where a try may mend it: an address that did not answer, a file that came wrong.
    // A name, a signature or an app.json that is wrong waits for its author. No check at all is
    // every row at once: the header's Check Now tries again, not a button on each row.
    const retry = a.state === 'fail' && !a.stuck;
    return h('div', { class: 'row app' },
      h('div', { class: 'l' },
        h('span', { class: 't' }, h('span', { class: 'nm', title: a.name }, a.name), a.version && h('span', { class: 'ver' }, a.version)),
        h('span', { class: 'd', title: a.source }, a.source)),
      h('div', { class: 'c' },
        // The buttons stand left of the sign, so every sign is in one column by the trash can.
        decide && h('button', { class: 'btn', onclick: () => openSheet(a) }, 'Review'),
        retry && h('button', { class: 'btn', onclick: () => tryAgain(a) }, 'Try Again'),
        a.state === 'needs' && h('button', { class: 'btn', onclick: () => toast('bateri is looking for an update.') }, 'Update bateri'),
        h('span', { class: `st sign ${WARN.has(a.state) ? 'icon ' : ''}${cls}`, 'data-tip': text, 'data-more': more, 'data-row': a.name, 'aria-label': more ? `${text}. ${more}` : text, role: 'img' },
          WARN.has(a.state) && svg('<path d="M8 2.2 14.3 13.3H1.7Z"/><path d="M8 6.4v3.2"/><path d="M8 11.5v.1"/>')),
        h('button', { class: 'btn icon', title: `Remove ${a.name}`, 'aria-label': `Remove ${a.name}`, onclick: () => askRemove(a) }, svg('<path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5M7 7v4M9 7v4"/>'))));
  }

  function listGroup() {
    return h('div', { class: 'group' }, S.apps.length ? S.apps.map(appRow) : h('div', { class: 'empty' }, 'No programs yet.'));
  }

  function addGroup() {
    const input = h('input', {
      id: 'add', placeholder: 'user/repo or the address of an app.json', value: S.add.text, spellcheck: 'false', autocapitalize: 'off',
      oninput: e => { S.add.text = e.target.value; S.add.error = null; const b = document.getElementById('addbtn'); if (b) b.disabled = !S.add.text.trim() || S.add.looking; const n = document.getElementById('adderr'); if (n) n.remove(); },
      onkeydown: e => { if (e.key === 'Enter') { e.stopPropagation(); add(); } },
    });
    return [
      h('div', { class: 'group' },
        h('div', { class: 'row addrow' }, input,
          S.add.looking
            ? h('span', { class: 'app' }, h('span', { class: 'st busy' }, 'Looking up'))
            : h('button', { id: 'addbtn', class: `btn${S.add.text.trim() ? ' default' : ''}`, disabled: !S.add.text.trim(), onclick: add }, 'Add'))),
      S.add.error && h('div', { class: 'note bad', id: 'adderr' }, S.add.error),
    ];
  }

  function page() {
    return [
      h('div', { class: 'sec' }, 'Following', h('span', { class: 'aside' }, 'kept on this computer; a server gets one when you ask'),
        S.apps.length > 0 && h('span', { class: 'end' }, S.checking
          ? h('span', { class: 'app' }, h('span', { class: 'st busy' }, 'Checking'))
          : h('button', { class: 'btn', onclick: () => checkNow(1400) }, 'Check Now'))),
      listGroup(),
      h('div', { class: 'sec' }, 'Add'),
      addGroup(),
    ];
  }

  // ---------- actions ----------
  function add() {
    const text = S.add.text.trim();
    if (!text || S.add.looking) return;
    const github = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(text);
    if (!github && !/^(https:\/\/|file:\/\/\/)\S+$/.test(text)) { S.add.error = 'That is not a GitHub project (user/repo) or an address.'; S.focusAdd = true; return render(); }
    if (S.apps.some(a => a.source === text)) { S.add.error = 'It is in the list already.'; S.focusAdd = true; return render(); }
    S.add.looking = true; S.add.error = null; render();
    later(900, () => {
      S.add.looking = false;
      if (/missing/.test(text)) { S.add.error = `No release of ${text} has an app.json.`; S.focusAdd = true; return render(); }
      const name = (github ? text.split('/')[1] : 'app').toLowerCase().replace(/[^a-z0-9-]/g, '-');
      if (text.startsWith('bateri/')) return land({ name, version: '1.0.0', source: text });
      S.sheet = { from: 'add', name, version: '0.3.1', source: text, key: KEY_A };
      render();
    });
  }
  function land(a) {
    S.apps.push({ ...a, state: 'busy' });
    S.add = { text: '', looking: false, error: null };
    render();
    later(1300, () => { const x = S.apps.find(y => y.name === a.name); if (x) x.state = 'ok'; render(); });
  }
  // A try comes back: what a try mends lands (a version for a row that had none).
  const mended = a => { a.state = 'ok'; if (!a.version) a.version = '0.4.0'; };
  function tryAgain(a) {
    a.state = 'checking'; render();
    later(1200, () => { mended(a); render(); });
  }
  function checkNow(ms) {
    S.checking = true;
    S.apps.forEach(a => { if ((a.state === 'fail' && !a.stuck) || a.state === 'unchecked') a.state = 'checking'; });
    render();
    later(ms, () => {
      S.checking = false; S.checkedAt = 'today at 12:34';
      S.apps.forEach(a => { if (a.state === 'checking') mended(a); });
      render();
    });
  }
  function openSheet(a) { S.sheet = { from: 'row', name: a.name, version: a.newer || a.version, source: a.source, key: a.key, was: a.was }; render(); }
  function approve() {
    const s = S.sheet; S.sheet = null;
    if (s.from === 'add') return land({ name: s.name, version: s.version, source: s.source });
    const a = S.apps.find(x => x.name === s.name);
    if (a) { a.state = 'busy'; a.version = s.version; delete a.was; }
    render();
    later(1300, () => { if (a) a.state = 'ok'; render(); });
  }
  function cancel() {
    const s = S.sheet; S.sheet = null;
    if (s && s.from === 'add') S.focusAdd = true; // nothing was written; the field keeps what was typed
    render();
  }
  function askRemove(a) { S.sheet = { kind: 'remove', name: a.name, version: a.version, source: a.source }; render(); }
  function remove() {
    const s = S.sheet; S.sheet = null;
    S.apps = S.apps.filter(x => x.name !== s.name);
    toast(`${s.name} removed.`);
    render();
  }
  function toast(text) { S.toast = text; later(2600, () => { S.toast = null; render(); }); }

  // ---------- the sheet ----------
  function sheet() {
    const s = S.sheet; if (!s) return null;
    if (s.kind === 'remove') return [
      h('div', { class: 'scrim' }),
      h('div', { class: 'sheet', role: 'dialog', 'aria-label': 'Remove a program' },
        h('h3', {}, h('span', { class: 'nm' }, `Remove ${s.name}?`)),
        h('div', { class: 'from' }, `from ${s.source}`),
        h('div', { class: 'fine' }, 'It is deleted from this computer now. The servers keep their copies: take one off there with bateri package remove. Adding it again brings it back.'),
        h('div', { class: 'buttons' },
          h('button', { class: 'btn default', onclick: cancel }, 'Cancel', h('span', { class: 'k' }, 'Esc')),
          h('button', { class: 'btn risky', onclick: remove }, 'Remove'))),
    ];
    const changed = !!s.was;
    return [
      h('div', { class: 'scrim' }),
      h('div', { class: 'sheet', role: 'dialog', 'aria-label': 'Follow a program' },
        h('h3', {}, h('span', { class: 'nm' }, s.name), h('span', { class: 'ver' }, s.version)),
        h('div', { class: 'from' }, `from ${s.source}`),
        h('dl', {},
          changed ? [
            h('dt', {}, 'Approved key'), h('dd', {}, h('code', { class: 'key' }, s.was)),
            h('dt', {}, 'Signed now with'), h('dd', {}, h('code', { class: 'key new' }, s.key)),
          ] : [
            h('dt', {}, 'Signed with'), h('dd', {}, h('code', { class: 'key' }, s.key)),
          ]),
        changed
          ? h('div', { class: 'warnbox bad' }, h('b', {}, 'This release is not signed with the key you approved. '), 'Updates stopped. It is the author’s new key, or someone else’s.')
          : h('div', { class: 'warnbox' }, h('b', {}, 'It runs on this computer with your permissions. A server gets it only when you ask it to.')),
        h('div', { class: 'fine' }, changed
          ? 'Trust the new key only if the author told you about it. Until you decide, the release you have stays.'
          : 'Later releases are taken only when signed with this key. If it changes, updates stop and bateri asks again.'),
        h('div', { class: 'buttons' },
          h('button', { class: `btn${changed ? ' default' : ''}`, onclick: cancel }, 'Cancel', h('span', { class: 'k' }, 'Esc')),
          changed
            ? h('button', { class: 'btn risky', onclick: approve }, 'Trust New Key')
            : h('button', { class: 'btn default', onclick: approve }, 'Follow', h('span', { class: 'k' }, 'Enter')))),
    ];
  }

  // ---------- keys: Esc and Enter on the sheet ----------
  document.addEventListener('keydown', e => {
    if (!S.sheet) return;
    const changed = !!S.sheet.was || S.sheet.kind === 'remove';
    if (e.key === 'Escape') { e.preventDefault(); cancel(); }
    else if (e.key === 'Enter') { e.preventDefault(); changed ? cancel() : approve(); }
  });

  // What the window does after each drawing: the fades, the tip a scenario holds open, the Add field's focus.
  function settle() {
    markCut();
    hideTip();
    if (S.tipFor) { const el = document.querySelector(`[data-row="${S.tipFor}"]`); if (el) showTip(el); }
    if (S.focusAdd) { S.focusAdd = false; const i = document.getElementById('add'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
  }
  load('default');
  return {
    page, sheet, settle, load,
    toast: () => S.toast && h('div', { class: 'toast' }, S.toast),
    scenarios: Object.entries(SCENARIOS).map(([id, sc]) => ({ id, title: sc.title, sub: sc.sub })),
  };
  };
})();
