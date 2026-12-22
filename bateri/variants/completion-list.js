// Two trials of typing at a prompt: what Tab offers in a card by the line, and the text a dead key or an
// input method holds, drawn in the line's own cells.
//
// The list (Tab):
// - Where: its words stand over the word being completed, so the eye goes straight up or down. It opens
//   under the line when it fits there and over it when it does not; over a dock, always (GAP over the plate).
// - The filter is on the line's side of the card: at the top when the card is under the line, at the foot
//   when it is over it. The card shrinks from its far end, so the filter never moves while one types in it.
// - A row: a mark of its kind, the word in the terminal's face, what it does beside it (dim, one column).
//   Letters that match are the palette's (semibold, accent). Kinds the shell names head their rows while
//   nothing is typed; a filter sorts across them.
// - Order of a filter: what goes on with the typed word, a start of a word or of the last part of a path,
//   anywhere in it, then the description.
// - Keys: up and down (and ^P, ^N) go round, page keys by 8; Tab, Enter and right put the word on the line
//   and never run it; Shift-Tab is up; Esc closes and leaves what was typed on the line; Space does the
//   same and types itself; Backspace in an empty filter closes and deletes in the line; ^W empties it.
// - One match never opens a card: it is written. A start all matches share is written first.
//
// Pending text: the dead key's `~`, or an input method's word before it is chosen, over the cells from the
// caret on, underlined a rule thick; the line under it does not move.
//
// Open: stage.html?variant=bateri/completion-list (the moments beside the window); &cl=<moment>&shot=1 a still.
(function () {
  'use strict';
  const BM = globalThis.BM;
  const { h, svg, T } = BM;
  const q = new URLSearchParams(location.search);
  const SHOT = q.get('shot') === '1';
  const EMBED = parent !== window;

  // The card's measures, in points; the family is the palette's (bateri/palette.js).
  const C = {
    RADIUS: 12, FIELD: 34, ROW: 24, HEAD: 22, PAD: 6, INSET: 6, ROW_R: 6, LEAD: 8, ICON: 16, ICON_GAP: 7, END: 12,
    MAX_LIST: 318, MIN_W: 240, MAX_W: 620, GAP: 6, EDGE: 8, WORD: 13, DESC: 12, DESC_GAP: 18, WORD_COL: 30, IN: 120, OUT: 90, RISE: 5, PAGE: 8, CAP: 2000
  };
  const TEXT_X = C.INSET + C.LEAD + C.ICON + C.ICON_GAP;   // where the words begin, from the card's left
  BM.COMPLETION = C;

  const ST = { mock: null, list: null, timers: [], roots: new WeakMap() };
  const chars = s => Array.from(s);
  const fold = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  // ── the marks: a 16-unit square, a line 1.2 thick ──
  const MARKS = {
    folder: 'M2 5.1c0-.9.6-1.5 1.5-1.5h2.7l1.5 1.6h4.8c.9 0 1.5.6 1.5 1.5v4.4c0 .9-.6 1.5-1.5 1.5h-9c-.9 0-1.5-.6-1.5-1.5z',
    file: 'M4 3.4c0-.8.5-1.3 1.3-1.3h3.6L12 5.2v7.4c0 .8-.5 1.3-1.3 1.3H5.3c-.8 0-1.3-.5-1.3-1.3zM8.8 2.2v3.1H12',
    program: 'M2.2 4.6c0-.9.6-1.5 1.5-1.5h8.6c.9 0 1.5.6 1.5 1.5v6.8c0 .9-.6 1.5-1.5 1.5H3.7c-.9 0-1.5-.6-1.5-1.5zM4.9 6.3 6.8 8 4.9 9.7M8.2 9.9h2.6',
    option: 'M2.6 5.4h5.2M11.4 5.4h2M2.600 10.600h2M8.200 10.600h5.200M9.600 7a1.600 1.600 0 1 0 0-3.200 1.600 1.600 0 0 0 0 3.200zM6.400 12.200a1.600 1.600 0 1 0 0-3.200 1.600 1.600 0 0 0 0 3.200z',
    branch: 'M5 5.6v4.8M5 5.6a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2zM5 13.6a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2zM11 6.9a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2zM11 6.9c0 2-1.6 2.6-6 3',
    page: 'M8 4.2C6.8 3.3 5 3 2.6 3.1v8.8c2.4-.1 4.200.2 5.400 1.100 1.200-.9 3-1.200 5.400-1.100V3.100C11 3 9.200 3.300 8 4.200zM8 4.200V13',
    search: 'M7 11.200a4.200 4.200 0 1 0 0-8.400 4.200 4.200 0 0 0 0 8.400zM10.100 10.100 13.200 13.200'
  };
  const mark = (kind, color, size, style) => svg(size, size, '0 0 16 16', style, [{ d: MARKS[kind] || MARKS.file, fill: 'none', stroke: color, 'stroke-width': 1.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]);

  // ── what the shell offers: made-up files, git's commands and branches ──
  const FOLDERS = 'api assets benches config crates deploy docs examples fixtures migrations ops public scripts src target tests tools web'.split(' ').map(w => w + '/');
  const FILES = 'AUTHORS CHANGELOG.md CODE_OF_CONDUCT.md CONTRIBUTING.md Cargo.lock Cargo.toml Dockerfile Dockerfile.dev LICENSE Makefile README.md SECURITY.md build.rs clippy.toml compose.override.yml compose.yml coverage-summary.json deny.toml justfile package-lock.json package.json playwright.config.ts pnpm-workspace.yaml rust-toolchain.toml rustfmt.toml tsconfig.json turbo.json vitest.config.ts wrangler.toml'.split(' ');
  const files = FOLDERS.map(word => ({ word, kind: 'folder' })).concat(FILES.map(word => ({ word, kind: 'file' }))).sort((a, b) => (fold(a.word) < fold(b.word) ? -1 : 1));
  const of = (kind, group, rows) => rows.map(([word, desc]) => ({ word, desc, kind, group }));
  const GIT = [].concat(
    of('program', 'Main commands', [['add', 'add file contents to the index'], ['bisect', 'find the change that introduced a bug by binary search'], ['branch', 'list, create or delete branches'], ['checkout', 'check out a branch or paths to the working tree'], ['cherry-pick', 'apply the changes of existing commits'], ['clone', 'clone a repository into a new directory'], ['commit', 'record changes to the repository'], ['diff', 'show changes between commits, the index and the working tree'], ['fetch', 'download objects and refs from another repository'], ['grep', 'print lines that match a pattern'], ['log', 'show the commit logs'], ['merge', 'join two or more development histories together'], ['pull', 'fetch from another repository and merge with a local branch'], ['push', 'update remote refs along with their objects'], ['rebase', 'reapply commits on top of another base'], ['reset', 'reset the current HEAD to a state'], ['restore', 'restore working tree files'], ['show', 'show objects of various types'], ['stash', 'put the changes of a dirty working directory away'], ['status', 'show the working tree status'], ['switch', 'switch branches'], ['tag', 'create, list, delete or verify a tag'], ['worktree', 'manage several working trees']]),
    of('program', 'Your aliases', [['co', 'checkout'], ['lg', 'log --graph --oneline --decorate'], ['undo', 'reset --soft HEAD~1']]),
    of('program', 'More commands', [['config', 'get and set repository or global options'], ['gc', 'clean up files and optimize the repository'], ['reflog', 'manage reflog information'], ['remote', 'manage the tracked repositories'], ['submodule', 'initialize, update or inspect submodules']])
  );
  const COMMIT = of('option', null, [['--all', 'stage every modified and deleted file'], ['--allow-empty', 'record a commit with no changes'], ['--amend', 'replace the tip of the current branch by a new commit'], ['--author=', 'override the author of the commit'], ['--branch', 'show the branch even in short format'], ['--cleanup=', 'how the message is cleaned up before the commit'], ['--date=', 'override the author date'], ['--dry-run', 'only show the paths that would be committed'], ['--edit', 'edit the message further in the editor'], ['--file=', 'take the message from a file'], ['--fixup=', 'write a message for use with rebase --autosquash'], ['--gpg-sign', 'sign the commit'], ['--message=', 'use this message'], ['--no-verify', 'skip the pre-commit and commit-msg hooks'], ['--only', 'commit only the paths that are named, whatever is staged'], ['--patch', 'choose the changes piece by piece'], ['--quiet', 'say nothing on success'], ['--signoff', 'add a Signed-off-by line'], ['--squash=', 'write a message for a squash with rebase --autosquash'], ['--verbose', 'show the diff in the message template']]);
  const BRANCHES = ['docs/migration', 'feat/checkout', 'feat/checkout-address-autocomplete-for-guests-behind-a-flag', 'feat/rate-limit', 'feat/search', 'fix/checkout-test', 'fix/upload-retry', 'main', 'release/2.14', 'release/2.15'].map(word => ({ word, kind: 'branch' }));
  // more pages than a card takes: the shell sends the first CAP and says there are more
  const TOPICS = 'archive block cache device event file group handle image job key link mount node option page queue rule signal timer user volume window'.split(' ');
  const VERBS = 'add apply bind check clear close copy create delete dump edit export fetch filter find flush format get grep init insert kill link list load lock merge move open parse print purge query read remove rename reset resize restore run save scan search send set show sort split start stat stop store swap sync test trace unlink update wait watch write'.split(' ');
  const PAGES = TOPICS.flatMap(t => VERBS.map(v => ({ word: `${t}-${v}`, kind: 'page', desc: `${t}: ${v}` }))).concat(TOPICS.flatMap(t => VERBS.map(v => ({ word: `${v}_${t}`, kind: 'page', desc: `${t}: ${v} (C library)` })))).sort((a, b) => (a.word < b.word ? -1 : 1));

  // What Tab finds for a line: the word under the caret and what may stand in its place.
  function complete(line) {
    const at = line.lastIndexOf(' ') + 1;
    const typed = line.slice(at), before = line.slice(0, at).trim();
    const pool = before === 'git' ? GIT : before === 'git commit' ? COMMIT : /^git (switch|checkout|merge|rebase)$/.test(before) ? BRANCHES : before === 'man' ? PAGES
      : before === 'cd' ? files.filter(f => f.kind === 'folder') : before ? files : [];
    const hits = pool.filter(i => fold(i.word).startsWith(fold(typed)));
    return { typed, items: hits.slice(0, C.CAP), more: hits.length > C.CAP };
  }
  const shared = items => items.reduce((p, { word }) => { let n = 0; while (n < p.length && p[n] === word[n]) n++; return p.slice(0, n); }, items[0].word);

  // The filter over the whole list: [{ item, marks }], best first.
  function filtered(list, query) {
    if (!query) return list.items.map(item => ({ item, marks: [] }));
    const w = fold(query), out = [];
    list.items.forEach((item, i) => {
      const t = fold(item.word), tail = t.replace(/\/$/, '').lastIndexOf('/') + 1;
      let rank = -1, at = -1;
      if (t.startsWith(fold(list.typed) + w)) { rank = 0; at = list.typed.length; }
      else if (t.startsWith(w)) { rank = 1; at = 0; }
      else if (t.startsWith(w, tail)) { rank = 1; at = tail; }
      else if ((at = t.search(new RegExp('(?<=[^a-z0-9])' + w.replace(/[^\w]/g, '\\$&')))) >= 0) rank = 1;
      else if ((at = t.indexOf(w)) >= 0) rank = 2;
      else if (item.desc && fold(item.desc).includes(w)) rank = 3;
      if (rank >= 0) out.push({ item, rank, i, marks: rank < 3 ? Array.from({ length: w.length }, (_, k) => at + k) : [] });
    });
    return out.sort((a, b) => a.rank - b.rank || a.i - b.i);
  }

  // ── the line a pane is at: the dock's, or a prompt in the grid of a shell without a dock ──
  const lineOf = term => (term.plain ? term.plain.line : (term.input && term.input.text) || '');
  const atEnd = term => term.plain || !term.input || term.input.caret == null;
  const prompting = term => !!term && (!!term.plain || (term.kind === 'shell' && !term.busy && !term.remote && !term.raw && !term.alt));
  function setLine(term, text) {
    if (term.plain) { term.plain.line = text; plainScreen(term); }
    else Object.assign(term.input || (term.input = {}), { text, caret: null, typed: null, erased: null });
    ST.mock.redraw();
  }
  function plainScreen(term) {
    const p = term.plain;
    term.fixed = true;
    term.screen = p.above.concat([p.prompt.concat([[p.line, 'fg'], ['', 'caret']])], Array(p.below || 0).fill(''));
  }

  // Where things stand, in the window's points: the pane, the caret's cell and the dock's top.
  function place(term) {
    const root = ST.mock.win.root, pane = ST.roots.get(term);
    const el = pane && pane.isConnected && pane.querySelector('.bt-caret');
    if (!el) return null;
    const at = node => { let x = 0, y = 0; for (let n = node; n && n !== root; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return { x, y }; };
    const p = at(pane), c = at(el), dock = pane.querySelector('.pdock');
    const s = ST.mock.winOptions().settings;
    const m = BM.cellMetrics({ family: s.fontFamily || BM.MONO, size: s.fontSize, lineHeight: s.lineHeight, letterSpacing: s.letterSpacing });
    return { pane: { x: p.x, y: p.y, w: pane.offsetWidth, h: pane.offsetHeight }, caret: c, dock: dock ? at(dock).y : null, m };
  }

  // ── the card ──
  class List {
    constructor(term, found) {
      Object.assign(this, { term, items: found.items, typed: found.typed, more: found.more, query: '', lit: 0 });
      this.groups = new Set(found.items.map(i => i.group || '')).size > 1;
      this.cw = BM.textW('0', 400, C.WORD, BM.MONO);
      this.build();
    }
    get reduce() { return !!ST.mock.settings['motion.reduce_motion']; }

    build() {
      this.el = h('div', `position:absolute;z-index:29;border-radius:${C.RADIUS}px;background:var(--bt-dock);box-shadow:inset 0 0 0 1px var(--bt-pal-line),var(--bt-pal-shadow);overflow:hidden;font-family:${BM.SANS};color:${T.fg};cursor:default;user-select:none;-webkit-user-select:none`, { class: 'bt-completion', role: 'listbox' });
      this.band = h('div', `position:absolute;left:0;right:0;height:${C.FIELD}px`);
      this.band.appendChild(mark('search', T.dim, 14, `position:absolute;left:${C.INSET + C.LEAD + 1}px;top:${(C.FIELD - 14) / 2}px`));
      this.input = h('input', `position:absolute;left:${TEXT_X}px;top:0;height:${C.FIELD}px;border:0;outline:0;background:transparent;padding:0;font:400 ${C.WORD}px ${BM.MONO};color:${T.fg};caret-color:var(--bt-find-caret)`, { placeholder: 'Filter', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Filter' });
      this.input.addEventListener('input', () => { this.query = this.input.value; this.lit = 0; this.refresh(true); });
      this.count = h('div', `position:absolute;right:${C.INSET + C.LEAD}px;top:0;height:${C.FIELD}px;line-height:${C.FIELD}px;font-size:12px;color:${T.dim};font-variant-numeric:tabular-nums`);
      this.rule = h('div', 'position:absolute;left:0;right:0;height:1px;background:var(--bt-pal-line)');
      this.view = h('div', 'position:absolute;left:0;right:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none');
      this.view.addEventListener('scroll', () => this.paint());
      this.band.append(this.input, this.count);
      this.el.append(this.view, this.band, this.rule);
      this.el.addEventListener('mousedown', e => { if (e.target !== this.input) e.preventDefault(); e.stopPropagation(); });
      ST.mock.win.root.appendChild(this.el);
      this.refresh(true);
      const from = this.over ? C.RISE : -C.RISE;
      if (!this.reduce && !SHOT) this.el.animate([{ opacity: 0, transform: `translateY(${from}px)` }, { opacity: 1, transform: 'none' }], { duration: C.IN, easing: 'cubic-bezier(.2,.8,.2,1)' });
      if (!SHOT && !EMBED || document.hasFocus()) this.input.focus({ preventScroll: true });
    }

    // the rows and where each stands: { row } or { head }, `y` and its height
    refresh(reveal) {
      const hits = filtered(this, this.query);
      this.laid = [];
      this.pick = [];
      let y = C.PAD, head = null;
      for (const hit of hits) {
        const g = hit.item.group || '';
        if (this.groups && !this.query && g !== head) { head = g; this.laid.push({ head: g, y, h: C.HEAD }); y += C.HEAD; }
        this.pick.push(this.laid.length);
        this.laid.push({ hit, y, h: C.ROW });
        y += C.ROW;
      }
      this.full = hits.length ? y + C.PAD : 2 * C.PAD + C.ROW + 8;
      this.lit = Math.max(0, Math.min(this.lit, this.pick.length - 1));
      const all = this.items.length.toLocaleString('en-US') + (this.more ? '+' : '');
      this.count.textContent = this.query ? `${hits.length.toLocaleString('en-US')} of ${all}` : all;
      this.lay();
      if (reveal) this.reveal();
      this.paint();
    }

    // the card's frame: its words over the word being completed, on the side of the line with room
    lay() {
      const at = place(this.term);
      if (!at) return;
      const { pane, caret, dock, m } = at;
      if (!this.wide) {   // the width is the whole list's, so it holds while one filters
        const words = Math.max(...this.items.map(i => chars(i.word).length)) * this.cw;
        const said = this.items.filter(i => i.desc);
        this.col = Math.min(Math.max(...this.items.map(i => chars(i.word).length)), C.WORD_COL) * this.cw;
        const desc = said.length ? Math.max(...said.slice(0, 400).map(i => Math.max(this.col, chars(i.word).length * this.cw) + C.DESC_GAP + BM.textW(i.desc, 400, C.DESC))) : 0;
        this.wide = TEXT_X + Math.ceil(Math.max(words, desc)) + C.INSET + C.END;
      }
      const w = Math.min(Math.max(C.MIN_W, Math.min(C.MAX_W, this.wide)), pane.w - 2 * C.EDGE);
      const wordX = caret.x - chars(this.typed).length * m.w;
      const x = Math.max(pane.x + C.EDGE, Math.min(wordX - TEXT_X, pane.x + pane.w - C.EDGE - w));
      const top = dock != null ? dock - C.GAP : caret.y - 4, foot = caret.y + m.h + 4;
      const wants = C.FIELD + Math.min(this.full, C.MAX_LIST);
      const under = dock != null ? 0 : pane.y + pane.h - C.EDGE - foot, over = top - pane.y - BM.K.HEAD;
      if (this.over == null) this.over = wants > under && over > under;
      const room = this.over ? over : under;
      const height = Math.min(wants, room);
      this.w = w;
      this.list = height - C.FIELD;
      Object.assign(this.el.style, { left: Math.round(x) + 'px', width: w + 'px', height: height + 'px', top: Math.round(this.over ? top - height : foot) + 'px' });
      this.band.style.top = this.over ? this.list + 'px' : '0';
      this.rule.style.top = (this.over ? this.list : C.FIELD - 1) + 'px';
      this.view.style.top = this.over ? '0' : C.FIELD + 'px';
      this.view.style.height = this.list + 'px';
      this.input.style.width = w - TEXT_X - BM.textW(this.count.textContent, 400, 12) - 2 * C.LEAD - C.INSET + 'px';
    }
    reveal() {
      const row = this.laid[this.pick[this.lit]];
      if (!row) { this.view.scrollTop = 0; return; }
      const over = this.laid[this.pick[this.lit] - 1];
      const from = (over && over.head != null ? over.y : row.y) - C.PAD, to = row.y + row.h + C.PAD;
      if (from < this.view.scrollTop) this.view.scrollTop = from;
      else if (to > this.view.scrollTop + this.list) this.view.scrollTop = to - this.list;
    }

    // only the rows in sight are drawn
    paint() {
      const top = this.view.scrollTop, end = top + this.list;
      const inner = h('div', `position:relative;height:${this.full}px`);
      if (!this.pick.length) inner.appendChild(h('div', `position:absolute;left:${TEXT_X}px;top:0;height:${this.full}px;line-height:${this.full}px;font-size:12.5px;color:${T.dim}`, null, ['No matches']));
      this.laid.forEach((r, i) => { if (r.y + r.h > top - 40 && r.y < end + 40) inner.appendChild(r.head != null ? this.headEl(r) : this.rowEl(r, i)); });
      if (this.inner) this.inner.replaceWith(inner); else this.view.appendChild(inner);
      this.inner = inner;
      // more above or below: the list's end fades
      const a = top > 1 ? 16 : 0, b = end < this.full - 1 ? 16 : 0;
      const mask = `linear-gradient(to bottom, transparent, #000 ${a}px, #000 calc(100% - ${b}px), transparent)`;
      this.view.style.maskImage = this.view.style.webkitMaskImage = a || b ? mask : 'none';
    }
    headEl(r) {
      return h('div', `position:absolute;left:${C.INSET + C.LEAD}px;top:${r.y}px;height:${r.h}px;line-height:${r.h + 2}px;font-size:11px;font-weight:500;color:${T.dim}`, null, [r.head]);
    }
    rowEl(r, i) {
      const { item, marks } = r.hit, lit = this.pick[this.lit] === i;
      const el = h('div', `position:absolute;left:${C.INSET}px;top:${r.y}px;width:${this.w - 2 * C.INSET}px;height:${r.h}px;border-radius:${C.ROW_R}px;${lit ? 'background:var(--bt-pal-lit)' : ''}`, { role: 'option', 'aria-selected': lit });
      el.appendChild(mark(item.kind, lit ? T.fg : T.dim, C.ICON, `position:absolute;left:${C.LEAD}px;top:${(r.h - C.ICON) / 2}px`));
      const room = this.w - TEXT_X - C.INSET - C.END;
      const letters = chars(item.word), fits = Math.floor(room / this.cw);
      // a word too long for the card is cut in its middle: its start and its end both tell it apart
      const cut = letters.length > fits, lead = Math.ceil((fits - 1) * 0.6), tail = letters.length - (fits - 1 - lead);
      const word = h('div', `position:absolute;left:${TEXT_X - C.INSET}px;top:0;height:${r.h}px;line-height:${r.h}px;font:400 ${C.WORD}px/${r.h}px ${BM.MONO};white-space:pre`);
      const hit = new Set(marks);
      letters.forEach((ch, k) => {
        // letters found in the part cut out: the ellipsis carries their color
        if (cut && k === lead) word.appendChild(h('span', `color:${marks.some(m => m >= lead && m < tail) ? T.accent : T.dim}`, null, ['…']));
        if (cut && k >= lead && k < tail) return;
        if (hit.has(k)) word.appendChild(h('span', `color:${T.accent};font-weight:600`, null, [ch]));
        else if (word.lastChild && word.lastChild.nodeType === 3) word.lastChild.data += ch;
        else word.appendChild(document.createTextNode(ch));
      });
      el.appendChild(word);
      if (item.desc) {
        const x = Math.max(this.col, letters.length * this.cw) + C.DESC_GAP;
        if (room - x > 60) el.appendChild(h('div', `position:absolute;left:${TEXT_X - C.INSET + x}px;top:0;width:${room - x}px;height:${r.h}px;line-height:${r.h}px;font-size:${C.DESC}px;color:${T.dim};white-space:nowrap;overflow:hidden;text-overflow:ellipsis`, null, [item.desc]));
      }
      el.addEventListener('mousemove', e => { const k = this.pick.indexOf(i); if ((e.movementX || e.movementY) && k !== this.lit) { this.lit = k; this.paint(); } });
      el.addEventListener('mouseup', () => { this.lit = this.pick.indexOf(i); this.choose(); });
      return el;
    }

    move(by, page) {
      const n = this.pick.length;
      if (!n) return;
      this.lit = page ? Math.max(0, Math.min(n - 1, this.lit + by)) : (this.lit + by + n) % n;
      this.reveal();
      this.paint();
    }
    choose() {
      const row = this.laid[this.pick[this.lit]];
      if (!row) return;
      const word = row.hit.item.word, line = lineOf(this.term);
      this.close();
      setLine(this.term, line.slice(0, line.length - this.typed.length) + word + (/[/=]$/.test(word) ? '' : ' '));
    }
    // closes and leaves what was typed in the filter on the line, `then` after it
    leave(then) {
      const text = this.query + (then || '');
      this.close();
      if (text) setLine(this.term, lineOf(this.term) + text);
    }
    close() {
      if (ST.list !== this) return;
      ST.list = null;
      const el = this.el;
      el.style.pointerEvents = 'none';
      if (this.reduce) el.remove();
      else el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: C.OUT, easing: 'ease-in', fill: 'forwards' }).onfinish = () => el.remove();
      this.input.blur();
      ST.mock.redraw();
    }

    key(e) {
      const k = e.key, ctl = e.ctrlKey && !e.metaKey, bare = !e.metaKey && !e.ctrlKey && !e.altKey;
      const act = k === 'ArrowDown' || (ctl && k === 'n') ? () => this.move(1)
        : k === 'ArrowUp' || (ctl && k === 'p') || (k === 'Tab' && e.shiftKey) ? () => this.move(-1)
        : k === 'PageDown' ? () => this.move(C.PAGE, true) : k === 'PageUp' ? () => this.move(-C.PAGE, true)
        : k === 'Tab' || k === 'Enter' || (k === 'ArrowRight' && this.input.selectionStart === this.query.length) ? () => this.choose()
        : k === 'Escape' || (ctl && k === 'g') ? () => this.leave()
        : k === ' ' && bare ? () => this.leave(' ')
        : k === 'Backspace' && !this.query ? () => { const line = lineOf(this.term); this.close(); setLine(this.term, chars(line).slice(0, -1).join('')); }
        : ctl && k === 'w' ? () => this.type('') : null;
      if (!act) return false;
      act();
      return true;
    }
    type(text) { this.input.value = this.query = text; this.lit = 0; this.refresh(true); }
  }

  // Tab: writes what every match shares, the only match whole, and opens the card for the rest.
  function tab(term) {
    if (!prompting(term) || !atEnd(term)) return;
    const line = lineOf(term), found = complete(line);
    if (!found.items.length) return;
    const keep = line.slice(0, line.length - found.typed.length);
    if (found.items.length === 1) { const w = found.items[0].word; setLine(term, keep + w + (/[/=]$/.test(w) ? '' : ' ')); return; }
    const start = shared(found.items);
    if (start.length > found.typed.length) { found.typed = start; setLine(term, keep + start); }
    ST.list = new List(term, found);
    ST.mock.redraw();
  }

  // ── drawing: the caret is hollow while the filter has the keyboard; pending text over the cells ──
  const paneRender = BM.Pane.render;
  BM.Pane.render = function (pane, box) {
    const term = BM.term.of(pane, box.tab);
    const typing = ST.list && ST.list.term === term;
    const root = paneRender.call(this, pane, typing ? Object.assign({}, box, { focused: false }) : box);
    if (box.live) ST.roots.set(term, root);
    if (term.pending && box.live) pending(root, term, box);
    return root;
  };
  function pending(root, term, box) {
    const el = root.querySelector('.bt-caret');
    if (!el) return;
    const s = box.settings || {};
    const m = BM.cellMetrics({ family: s.fontFamily || BM.MONO, size: s.fontSize, lineHeight: s.lineHeight, letterSpacing: s.letterSpacing });
    const cells = BM.Pane.wrap([[term.pending, 'fg']], 999, 0)[0].cells;
    const n = cells.reduce((a, c) => a + c.w, 0);
    const over = h('div', `position:absolute;left:${el.style.left};top:${el.style.top};width:${n * m.w}px;height:${m.h}px;background:${term.plain ? T.bg : 'var(--bt-dock)'}`, { class: 'bt-pending' });
    for (const c of cells) over.appendChild(h('span', `position:absolute;left:${c.col * m.w}px;top:0;width:${c.w * m.w}px;height:${m.h}px;line-height:${m.h}px;text-align:center;color:${T.fg}`, null, [c.ch]));
    over.appendChild(h('div', `position:absolute;left:0;right:0;top:${Math.round(m.baseline + 2)}px;height:${m.rule}px;background:${T.fg}`));
    el.parentNode.insertBefore(over, el);
    // the caret stands after the pending text, on whatever letter is there
    el.style.marginLeft = n * m.w + 'px';
    const text = chars(lineOf(term)), at = term.input && term.input.caret != null ? term.input.caret : text.length;
    const under = el.querySelector('span');
    if (under) under.textContent = text[at + n] || '';
  }

  // ── keys: Tab at a prompt, the open card's, and a prompt in the grid ──
  addEventListener('keydown', e => {
    const mock = ST.mock || (ST.mock = globalThis.mock);
    if (!mock || (mock.palette && mock.palette.open)) return;
    const eat = () => { e.preventDefault(); e.stopPropagation(); };
    if (ST.list) {
      if (e.isComposing) return;
      if (ST.list.key(e)) return eat();
      if (e.target !== ST.list.input && !e.metaKey && !e.ctrlKey && (e.key.length === 1 || e.key === 'Backspace')) { eat(); ST.list.input.focus({ preventScroll: true }); ST.list.type(e.key === 'Backspace' ? ST.list.query.slice(0, -1) : ST.list.query + e.key); }
      return;
    }
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    const term = mock.termOf();
    if (e.key === 'Tab' && !e.metaKey && !e.ctrlKey && !e.altKey && prompting(term)) { eat(); if (!e.shiftKey) tab(term); return; }
    if (term && term.plain && !e.metaKey && !e.ctrlKey) {
      if (e.key.length === 1) { eat(); setLine(term, term.plain.line + e.key); }
      else if (e.key === 'Backspace') { eat(); setLine(term, chars(term.plain.line).slice(0, -1).join('')); }
    }
  }, true);
  addEventListener('mousedown', e => { if (ST.list && !ST.list.el.contains(e.target)) ST.list.leave(); }, true);

  // ── the window: a shell with the dock, the same shell without one, and a split ──
  function data(now) {
    const P = '~/code/acme-app';
    const sh = (path, blocks, extra) => BM.term.shell(Object.assign({ path: BM.term.abs(path), branch: 'main', blocks }, extra || {}));
    const prompt = [['~/code/acme-app', 'blue'], [' main ', 'dim'], ['% ', 'fg']];
    const said = (cmd, out) => [prompt.concat([[cmd, 'fg']])].concat(out);
    const status = said('git status -sb', [[['## ', 'fg'], ['main', 'green'], ['...', 'fg'], ['origin/main', 'red']], [[' M ', 'red'], ['api/src/limits.rs', 'fg']], [['?? ', 'red'], ['docs/limits.md', 'fg']]]);
    const log = said('git log --oneline', ['Limit requests per key', 'Say how long to wait', 'Read the limits from the config', 'Take the new client', 'Name the retry', 'Drop the old queue', 'Hold a request once', 'Say the header once', 'Move the clock out', 'Test the edges', 'Name the errors', 'Count per route', 'Keep the window', 'Log the refusals', 'Read the key', 'Add the table', 'Start the limiter', 'Split the config', 'Write the plan', 'Try a token bucket', 'Clean the routes', 'Open the module', 'Add the feature flag', 'Take the lint', 'Bump the toolchain'].map((t, i) => [[(0x1ea47e4 + i * 7919).toString(16).slice(0, 7) + ' ', 'yellow'], [t, 'fg']]));
    const plain = (above, below) => { const t = BM.term.program({ path: BM.term.abs(P), branch: 'main', plain: { prompt, line: '', above, below } }); plainScreen(t); return t; };
    const mix = { id: 'mix', g: 'infra', ic: 'prompt', t: 'release', panes: 4, focus: 3 };
    const ps = [0, 1, 2, 3].map(i => BM.Win.newPane(mix, i, null));
    ps[0].term = sh(P + '/web', [BM.term.block('npm run dev', { started: now - 95 * 1000 })], { busy: true, ports: [5173], node: { version: '22.11.0' } });
    ps[0].title = 'npm run dev';
    ps[1].term = sh(P + '/api', [BM.term.block('git status -sb')]);
    ps[2].term = sh(P + '/api', [BM.term.block('cargo build')]);
    ps[3].term = sh(P, [BM.term.block('git log --oneline')]);
    mix.tree = { d: 'v', a: { d: 'h', a: { p: ps[0] }, b: { p: ps[1] }, r: 0.5 }, b: { d: 'h', a: { p: ps[2] }, b: { p: ps[3] }, r: 0.5 }, r: 0.4 };
    return {
      groups: [{ id: 'app', name: 'acme-app' }, { id: 'infra', name: 'infra' }],
      sel: 'repo',
      tabs: [
        { id: 'api', g: 'app', ic: 'claude', t: 'Add rate limiting to the API', edgeAt: 120, agents: [{ st: 'working', at: now - 3 * 60000, dir: P + '/api', branch: 'feat/rate-limit' }] },
        { id: 'repo', g: 'app', ic: 'prompt', t: 'acme-app', term: sh(P, [BM.term.block('git log --oneline'), BM.term.block('git status -sb')]) },
        { id: 'plain', g: 'app', ic: 'prompt', t: 'no dock', term: plain(status, 27) },
        { id: 'foot', g: 'app', ic: 'prompt', t: 'no dock, full', term: plain(log.concat(status)) },
        mix
      ]
    };
  }

  BM.variant = {
    title: 'completion-list',
    description: 'What Tab offers, in a card by the line; and a dead key\'s pending text in the line\'s own cells.',
    settings: { 'mock.w': 1180, 'mock.h': 760 },
    data,
    aside: SHOT || EMBED ? 0 : 300
  };

  // ── beside the window: the moments ──
  const MOMENTS = [
    { group: 'Tab, over the dock' },
    { id: 'files', label: 'ls ⇥: 47 files', tab: 'repo', line: 'ls ', play: ['tab'] },
    { id: 'filter', label: '…then typing: co', tab: 'repo', line: 'ls ', play: ['tab', 700, 'c', 350, 'o'] },
    { id: 'choose', label: '…then ↓ and Enter: on the line, not run', tab: 'repo', line: 'ls ', play: ['tab', 700, 'c', 250, 'o', 500, 'down', 300, 'down', 600, 'enter'] },
    { id: 'git', label: 'git ⇥: groups and descriptions', tab: 'repo', line: 'git ', play: ['tab'] },
    { id: 'options', label: 'git commit --⇥: options', tab: 'repo', line: 'git commit --', play: ['tab'] },
    { id: 'branches', label: 'git switch f⇥, a long name', tab: 'repo', line: 'git switch f', play: ['tab'] },
    { id: 'many', label: 'man ⇥: more than 2,000', tab: 'repo', line: 'man ', play: ['tab'] },
    { id: 'none', label: 'Nothing matches', tab: 'repo', line: 'ls ', play: ['tab', 500, 'x', 200, 'y'] },
    { group: 'Tab, elsewhere' },
    { id: 'plain', label: 'No dock: under the line', tab: 'plain', line: 'ls ', play: ['tab'] },
    { id: 'foot', label: 'No dock, line at the foot: over it', tab: 'foot', line: 'ls ', play: ['tab'] },
    { id: 'narrow', label: 'A narrow pane', tab: 'mix', line: 'git commit --', play: ['tab'] },
    { group: 'Dead key and input method' },
    { id: 'dead', label: 'Dead ~: seen at once, then Space', tab: 'repo', line: 'cd ', play: [400, 'hold:~', 1600, 'put:~'] },
    { id: 'middle', label: 'Dead ~ inside a line: over it', tab: 'repo', line: 'cp notes.md /backup', caret: 12, play: [400, 'hold:~'] },
    { id: 'ime', label: 'Japanese, before it is chosen', tab: 'repo', line: 'echo ', play: [300, 'hold:に', 300, 'hold:にほ', 300, 'hold:にほん'] },
    { id: 'plaindead', label: 'Dead ~, no dock', tab: 'plain', line: 'cd ', play: [400, 'hold:~'] }
  ];
  const ORDER = MOMENTS.filter(x => x.id);
  let current = ORDER.some(x => x.id === q.get('cl')) ? q.get('cl') : 'files';

  function play(id) {
    const mock = ST.mock = globalThis.mock;
    const mo = ORDER.find(x => x.id === id);
    if (!mock || !mo) return;
    ST.timers.forEach(clearTimeout);
    ST.timers = [];
    if (ST.list) ST.list.close();
    current = id;
    const u = new URLSearchParams(location.search);
    u.set('cl', id);
    history.replaceState(null, '', '?' + u.toString());
    build();
    if (mock.win.o.sel !== mo.tab) mock.emit({ type: 'select', tab: mo.tab });
    const term = mock.termOf(mo.tab);
    term.pending = null;
    setLine(term, mo.line);
    if (mo.caret != null) { term.input.caret = mo.caret; mock.redraw(); }
    let wait = SHOT ? 60 : 350;
    for (const step of mo.play) {
      if (typeof step === 'number') { wait += SHOT ? 20 : step; continue; }
      if (SHOT && step.startsWith('put:')) continue;
      ST.timers.push(setTimeout(() => {
        const l = ST.list;
        if (step === 'tab') tab(term);
        else if (step.startsWith('hold:')) { term.pending = step.slice(5); mock.redraw(); }
        else if (step.startsWith('put:')) { term.pending = null; setLine(term, lineOf(term) + step.slice(4)); }
        else if (!l) return;
        else if (step === 'down') l.move(1);
        else if (step === 'enter') l.choose();
        else l.type(l.query + step);
      }, wait));
    }
  }
  BM.clPlay = play;   // tools drive the moments by name

  document.documentElement.style.background = '#3a3f47';
  let panel = null;
  function build() {
    if (!panel) return;
    const at = panel.scrollTop;
    panel.textContent = '';
    const item = (label, on, press) => { const a = h('a', 'display:block;padding:5px 10px;border-radius:7px;color:#d8dbe2;cursor:pointer;text-decoration:none' + (on ? ';background:#343a46;color:#fff' : ''), null, [label]); a.addEventListener('click', press); return a; };
    const title = text => h('div', 'margin:14px 10px 5px;font-weight:600;color:#fff', null, [text]);
    const theme = globalThis.mock && globalThis.mock.settings['appearance.theme'];
    panel.appendChild(h('div', 'margin:0 10px 4px;font-weight:600;color:#fff', null, ['Typing at a prompt']));
    panel.appendChild(h('div', 'margin:0 10px 6px;font-size:12px;line-height:17px;color:#8d94a1', null, ['Click the window and type: Tab works after ls, cd, git, git commit --, git switch and man.']));
    for (const mo of MOMENTS) panel.appendChild(mo.group ? h('div', 'margin:12px 10px 4px;font-size:12px;color:#8d94a1', null, [mo.group]) : item(mo.label, mo.id === current, () => play(mo.id)));
    panel.appendChild(title('Theme'));
    [['Dark (bateri)', 'bateri'], ['Light (bateri-light)', 'bateri-light'], ['Nord', 'nord']].forEach(([label, name]) => panel.appendChild(item(label, theme === name, () => { globalThis.mock.emit({ type: 'theme', name }); play(current); })));
    panel.scrollTop = at;
  }
  const begin = () => {
    if (!SHOT && !EMBED) {
      panel = h('div', 'position:fixed;right:0;top:0;bottom:0;width:300px;box-sizing:border-box;padding:14px 14px 18px;overflow:auto;background:#1b1e24;border-left:1px solid #30343c;font:13px -apple-system,sans-serif;color:#9aa1ad;z-index:10');
      document.body.appendChild(panel);
      build();
    }
    // the window is made after this file: play the first moment once it is there
    const wait = () => {
      if (!globalThis.mock) return setTimeout(wait, 30);
      ST.mock = globalThis.mock;
      ST.mock.on('change', () => { if (ST.list && ST.mock.termOf() !== ST.list.term) ST.list.close(); });
      ST.mock.on('settings', () => { if (ST.list) ST.list.refresh(); });
      if (!EMBED) play(current);
    };
    wait();
  };
  if (document.body) begin(); else addEventListener('DOMContentLoaded', begin);
})();
