// ghpen: a design for a pen that shows your GitHub pull requests, reviews, inbox and issues in the
// pane, through the `gh` you are signed in to, and starts an agent on the one you pick. Not a program
// yet: this file draws the moments of the design over the mock window, one per `?gp=` value, so they
// can be looked at and shot.
//
//   stage.html?pen=ghpen&gp=<moment>      (served: make serve)
//   stage.html?pen=ghpen&moment=<name>    the name of a picture of ghpen/docs (NAMES, below)
//   review in the diff (set 003): rv-today | rv-thread | rv-comment | rv-split | rv-new-file | rv-narrow |
//   rv-panel | rv-panel-talk | rv-form | rv-own;
//   the writes and New issue: issue-close | issues-open | issue-closed | issue-reopen | pr-ready | pr-merge |
//   pr-draft | inbox-done | new-issue | new-sub-issue | keys | keys-end;
//   the pen as it is: prs | reviews | own | review-form | diff | inbox | issues | work | started | signed-out |
//   no-gh | narrow-prs | narrow-pr, and more | work-outside | diff-large
//   &shot=1 leaves the list of moments beside the window out; &measure=1 writes the places of the fixed
//   slots into <pre id="ghpen-measure"> (to check that nothing moves between moments).
//
// The layout is today's linearpen (linearpen/src/view/lib/sizes.lua and linearpen/docs/*.png), not the
// older one linearpen.js draws: the head lives in the list column (tabs and the filter), what is open
// stands beside the list from the top of the page with an edge, the line of keys is across the foot.
// The page is drawn the way a kit page is: the terminal's type, the theme's roles, no colour of its own.
// Everything shown is made up; nothing comes from a real account.
//
// What the pen does, as GitHub does:
// - It asks GitHub only through `gh`, as the person signed in to it; it keeps no token of its own.
// - Four lists on tabs (1 to 4): My pull requests (grouped by who has the ball), Reviews, Inbox, My
//   issues. More (g) opens the other lists: the pull requests and the issues of the repository of the
//   folder the pen runs in, and a search of GitHub for what is typed.
// - A pull request opens beside the list: Work on (W), Review (V; dim on your own, it does not go
//   away), Open on GitHub (Shift O), Close (Esc); the one line that says why it cannot merge yet; its
//   checks (a failed one opens to the tail of its log), its review, its files (Enter opens a file's
//   diff over the whole page), its description and its conversation.
// - Review submits a review (Comment, Approve, Request changes) as `gh pr review` does. Work on starts
//   an agent on the pull request with a task picked from its state.
// - The writes that finish what a list shows (in GitHub's words): Close issue (as completed, as not
//   planned), Reopen issue, Unassign me / Assign yourself, Merge pull request (a dialog of the methods the
//   repository allows), Ready for review, Close and Reopen pull request, Done and Mark all as read in the
//   Inbox, and New issue and Create sub-issue (a form in the panel).
(function () {
  const BM = globalThis.BM;
  const { h, svg, T } = BM;
  const Q = new URLSearchParams(location.search);
  const SHOT = Q.has('shot');
  const MEASURE = Q.has('measure');
  const line = a => BM.ink(T.fg, a);
  const SHADOW = a => BM.ink('var(--bt-dock-shadow)', a);

  // ── the pen's own mark: a pull request, in the green of an open one ──
  const MARK = 'var(--bt-ansi2)';
  BM.ICONS.ghpen = { lines: [
    ['M3.6 3.4V8.6', 1.35, MARK, 0.65],
    ['M3.6 1.3A1.05 1.05 0 1 0 3.6 3.4A1.05 1.05 0 1 0 3.6 1.3ZM3.6 8.6A1.05 1.05 0 1 0 3.6 10.7A1.05 1.05 0 1 0 3.6 8.6ZM8.6 8.6A1.05 1.05 0 1 0 8.6 10.7A1.05 1.05 0 1 0 8.6 8.6Z', 1.35, MARK, 1],
    ['M8.6 8.6V5C8.6 3.9 8 3.3 6.9 3.3H5.7M7 2 5.7 3.3 7 4.6', 1.35, MARK, 0.65]
  ] };

  // ── sizes: linearpen's (sizes.lua), and ghpen's own where its page holds more ──
  const SIZE = {
    row: 34, group: 34, group_gap: 4, pad: 16, head_top: 13, head_bottom: 9, control: 28,
    body: 14, small: 13, tiny: 12, foot: 26, edge: 7, gap: 8,
    // What stands beside the list: at least as wide as its four buttons over a pull request (Work on,
    // Review, Open on GitHub, Close) are whole, with room between them; linearpen's 420 holds three.
    side_least: 460, side_most: 520, side_share: 0.44, stacked: 440,
    // The fixed slots of a row.
    // (The repository by the shortest name that is unique in the list; the state word fits "Conflicts".)
    shape: 14, repo: 64, number: 44, agent: 120, checks: 34, review: 74, author: 72, reason: 132, labels: 128, date: 52,
    narrow_repo: 48, narrow_agent: 16,
    // The list's room from which a row has its date.
    dated: 700,
    filter: 200, filter_tight: 160,
  };
  SIZE.beside = SIZE.side_least + SIZE.edge + SIZE.stacked;
  const tw = (s, size, weight) => BM.textW(s, weight || 400, size, BM.MONO);

  // ── made-up data: you are ada; the pen runs in ~/code/acme-api (acme/api) ──
  const YOU = 'ada';
  const FOLDER = { path: '~/code/acme-api', repo: 'acme/api' };
  const P = (repo, n, title, o) => Object.assign({ kind: 'pr', repo, n, title, state: 'open', checks: null, review: '', conflicts: false, at: '', author: YOU }, o);
  const N = (kind, repo, n, title, reason, at, state) => ({ kind, repo, n, title, reason, at, state: state || 'open' });
  const I = (repo, n, title, labels, at, state) => ({ kind: 'issue', repo, n, title, labels, at, state: state || 'open' });
  const keyOf = r => r.repo + '#' + (r.n == null ? r.title : r.n);

  const MINE = [
    { key: 'needs', name: 'Needs you', rows: [
      P('acme/api', 231, 'Add per-key rate limits to the public API', { checks: ['fail', 1], review: 'Changes', at: 'Nov 9' }),
      P('acme/web', 96, 'Move the settings page to the new router', { checks: ['pass'], review: 'Approved', conflicts: true, at: 'Nov 8' }),
      P('acme/api', 226, 'Drop the v1 usage endpoint', { checks: ['fail', 2], review: 'Waiting', at: 'Nov 7' })] },
    { key: 'ready', name: 'Ready to merge', rows: [
      P('acme/api', 227, 'Return 429 with a Retry-After header', { checks: ['pass'], review: 'Approved', at: 'Nov 8' }),
      P('acme/infra', 61, 'Pin the runner image to Ubuntu 24.04', { checks: ['pass'], review: 'Approved', at: 'Nov 6' })] },
    { key: 'review', name: 'In review', rows: [
      P('acme/web', 88, 'Show the plan limit on the usage page', { checks: ['run'], review: 'Waiting', at: 'Nov 9' }),
      P('acme/api', 229, 'Cache the pricing table at the edge', { checks: ['pass'], review: 'Waiting', at: 'Nov 8' }),
      P('acme/docs', 40, 'Write the 3.0 migration guide', { review: 'Waiting', at: 'Nov 5' })] },
    { key: 'draft', name: 'Draft', rows: [
      P('acme/api', 233, 'Try a sliding window in Redis', { state: 'draft', checks: ['run'], at: 'Nov 10' }),
      P('bateri/ghpen', 17, 'Play a sound when checks finish', { state: 'draft', checks: ['pass'], at: 'Nov 4' })] },
    { key: 'merged', name: 'Merged', closed: true, count: 12, rows: [] },
    { key: 'closed', name: 'Closed', closed: true, count: 3, rows: [] }
  ];
  const REVIEWS = [
    { key: 'you', name: 'Waiting for you', rows: [
      P('acme/api', 235, 'Stream the audit log export', { checks: ['pass'], author: 'deniz', at: 'Nov 10' }),
      P('acme/api', 236, 'Fix the wording of the 429 message', { checks: ['pass'], author: 'kofi-dev', at: 'Nov 10' }),
      P('bateri/ghpen', 19, 'Bind Command R to refresh', { checks: ['fail', 1], author: 'mert', at: 'Nov 9' })] },
    { key: 'teams', name: 'Your teams', rows: [
      P('acme/api', 230, 'Split the billing worker from the API', { checks: ['run'], author: 'lena', at: 'Nov 9' }),
      P('acme/infra', 58, 'Rotate signing keys without downtime', { checks: ['pass'], author: 'mert', at: 'Nov 6' })] },
    { key: 'reviewed', name: 'Reviewed', closed: true, count: 7, rows: [] }
  ];
  const INBOX = [
    { key: 'unread', name: 'Unread', dot: true, rows: [
      N('pr', 'acme/api', 235, 'Stream the audit log export', 'Review requested', 'Nov 10'),
      N('discussion', 'acme/api', 212, 'Should a 429 count against the plan quota?', 'Mention', 'Nov 10'),
      N('pr', 'acme/web', 96, 'Move the settings page to the new router', 'Comment', 'Nov 9'),
      N('issue', 'acme/api', 224, 'Rate limit headers are missing on 304', 'Assigned', 'Nov 9')] },
    { key: 'read', name: 'Read', ring: true, rows: [
      N('pr', 'acme/web', 88, 'Show the plan limit on the usage page', 'CI activity', 'Nov 9'),
      N('release', 'acme/cli', null, 'v3.0.0-rc.1', 'Subscribed', 'Nov 8'),
      N('issue', 'acme/web', 140, 'Safari date picker shows the wrong month', 'Team mention', 'Nov 7', 'closed'),
      N('pr', 'acme/infra', 57, 'Move the deploy key to the vault', 'State change', 'Nov 6', 'merged')] }
  ];
  const ISSUES = [
    { key: 'todo', name: 'Todo', rows: [
      I('acme/api', 224, 'Rate limit headers are missing on 304', ['bug', 'api'], 'Nov 9'),
      I('acme/web', 143, 'Show the reset time on the usage page', ['web'], 'Nov 8'),
      I('bateri/ghpen', 12, 'Remember the last list between runs', [], 'Nov 4')] },
    { key: 'progress', name: 'In progress', rows: [
      I('acme/api', 218, 'Let a key be limited to read-only endpoints', ['api', 'security'], 'Nov 7'),
      I('acme/docs', 37, 'Document the webhook signature', ['docs'], 'Nov 6')] },
    { key: 'inreview', name: 'In review', rows: [
      I('acme/infra', 55, 'Archive build logs older than a year', ['infra'], 'Nov 3')] },
    { key: 'backlog', name: 'Backlog', closed: true, count: 5, rows: [] }
  ];
  // Where GitHub has no status for the issues (statuses are set on the issue itself, a preview since
  // 2026-11-23), My issues is one group, Open, and the issue says no status.
  const OPEN_ISSUES = [{ key: 'open', name: 'Open', rows: ISSUES.reduce((all, g) => all.concat(g.rows), []) }];
  const LISTS = { mine: MINE, reviews: REVIEWS, inbox: INBOX, issues: ISSUES };
  // After a close: the issue leaves Open for a folded Closed group at the end (assigned to you, closed in
  // the last 14 days), as My pull requests has Merged and Closed. Drawn from the moment, not by changing
  // the lists, so that the moments drawn in place before and after it stay as they are.
  const closedOf = id => (M.closed || []).includes(id);
  function groupsOf() {
    if (M.groups === 'open') return OPEN_ISSUES;
    if (M.groups === 'closed') {
      const all = OPEN_ISSUES[0].rows;
      const gone = all.filter(r => closedOf(keyOf(r))).map(r => Object.assign({}, r, { state: 'not_planned' }));
      return [{ key: 'open', name: 'Open', rows: all.filter(r => !closedOf(keyOf(r))) },
        { key: 'closed', name: 'Closed', closed: !M.unfold, count: gone.length, rows: M.unfold ? gone : [] }];
    }
    return LISTS[M.list];
  }
  const LABEL = { bug: T.red, api: T.blue, docs: T.cyan, web: T.magenta, security: T.green, infra: T.cyan };
  const findRow = id => { for (const k in LISTS) for (const g of LISTS[k]) for (const r of g.rows) if (keyOf(r) === id) return r; return null; };

  // The tail of a failed check's log, as `gh run view --log-failed` gives it (its prefixes taken off).
  const LOG = [
    ['    Finished `test` profile in 41.20s'],
    ['     Running unittests src/lib.rs'],
    ['running 14 tests'],
    [''],
    ['failures:'],
    ['---- limits::retry_after stdout ----'],
    ["thread 'limits::retry_after' panicked at"],
    ['src/api/limits.rs:118:9:'],
    ['assertion `left == right` failed', 'error'],
    ['  left: Some(60)', 'error'],
    [' right: Some(59)', 'error'],
    ['test result: FAILED. 13 passed; 1 failed', 'error']
  ];
  // What a pull request opened beside the list shows.
  const DETAIL = {
    'acme/api#231': {
      head: 'ada/rate-limits', base: 'main', merge: ['blocked', 'Blocked: 1 check failing, changes requested'],
      checks: { total: 6, failed: 1, running: 1, passed: 3, skipped: 1, rows: [['fail', 'test (linux)', LOG], ['run', 'deploy preview']] },
      review: { decision: ['changes', 'Changes requested'], by: [['deniz', 'changes'], ['lena', 'approved']], waiting: 'mert, api-reviewers', open: 2 },
      files: [['src/api/', 'limits.rs', 120, 4], ['src/api/', 'mod.rs', 12, 9], ['src/api/', 'window.rs', 22, 0], ['tests/', 'limits.rs', 56, 0], ['docs/', 'usage-page.md', 3, 14], ['', 'Cargo.toml', 1, 4]],
      text: [['p', 'The public API has no limit per key. On Nov 3 one customer’s import script took the read replicas down.'], ['h', 'What changes'],
        ['li', 'A limit per API key, 600 requests a minute unless the plan says more'], ['li', [['code', '429'], ' with a ', ['code', 'Retry-After'], ' header']], ['li', 'Closes #224']],
      talk: { n: 6, items: [
        { who: 'lena', at: 'Nov 8', did: 'approved', text: 'The window math reads well.' },
        { who: 'deniz', at: 'Nov 9', did: 'changes', text: 'Two things before this goes in.' },
        { path: 'src/api/limits.rs:42', who: 'deniz', at: 'Nov 9', text: 'This 600 should come from the plan, not a constant.', replies: 2 },
        { path: 'src/api/window.rs:18', who: 'deniz', at: 'Nov 9', text: 'Reset the window on the minute, not on the first hit.', replies: 0 },
        { resolved: 2 }] } },
    'acme/api#227': {
      head: 'ada/retry-after', base: 'main', merge: ['ready', 'Ready to merge'],
      checks: { total: 5, passed: 5, rows: [] },
      review: { decision: ['approved', 'Approved'], by: [['lena', 'approved'], ['deniz', 'approved']], open: 1 },
      files: [['src/api/', 'errors.rs', 30, 6], ['tests/', 'limits.rs', 16, 2]],
      text: [['p', 'A client that gets a 429 now knows when to try again.'], ['li', [['code', 'Retry-After'], ' in seconds, from the limiter’s window']], ['li', 'The same header on 503 while a deploy drains']],
      talk: { n: 6, items: [
        { who: 'deniz', at: 'Nov 7', text: 'Seconds, or an HTTP date in the header?' },
        { who: 'ada', at: 'Nov 7', text: 'Seconds. It is what the clients parse today.' },
        { path: 'src/api/errors.rs:17', who: 'mert', at: 'Nov 8', text: 'Name it RETRY_AFTER_SECS so the unit is in the name.', replies: 1 },
        { resolved: 2 },
        { who: 'lena', at: 'Nov 8', did: 'approved', text: 'Ship it.' }] } },
    'acme/api#235': {
      head: 'deniz/audit-export', base: 'main', merge: ['waiting', 'Waiting: 1 approval required'],
      checks: { total: 5, passed: 5, rows: [] },
      review: { decision: ['required', 'Review required'], by: [['mert', 'commented']], waiting: 'you, api-reviewers', open: 3 },
      files: [['src/audit/', 'export.rs', 142, 0], ['src/audit/', 'mod.rs', 13, 8], ['src/api/', 'routes.rs', 9, 2], ['tests/', 'audit_export.rs', 19, 12]],
      text: [['p', 'Exports stream as NDJSON instead of building the file in memory. A 2 GB export took the worker down.'],
        ['li', 'One row per line, flushed as it is read'], ['li', 'The old endpoint stays until 3.0']],
      talk: { n: 4, items: [
        { who: 'mert', at: 'Nov 10', did: 'commented', text: 'Three notes inline.' },
        { path: 'src/audit/mod.rs:48', who: 'mert', at: 'Nov 10', text: '1000 rows can be 40 MB with the payloads. Flush on the bytes too?', replies: 1 }] } },
    'acme/api#236': {
      head: 'kofi-dev:fix-429-text', base: 'main', outside: true, merge: ['waiting', 'Waiting: 1 approval required'],
      checks: { total: 5, passed: 5, rows: [] },
      review: { decision: ['required', 'Review required'], by: [], waiting: 'you', open: 0 },
      files: [['src/api/', 'errors.rs', 2, 2]],
      text: [['p', 'The 429 message said "too many request". It says "too many requests" now.']],
      talk: { n: 0, items: [] } },
    'acme/web#96': {
      head: 'ada/new-router', base: 'main', merge: ['conflict', 'This branch has conflicts'],
      checks: { total: 4, passed: 4, rows: [] },
      review: { decision: ['approved', 'Approved'], by: [['lena', 'approved']], open: 0 },
      files: [['web/src/', 'router.ts', 88, 41], ['web/src/pages/settings/', 'index.tsx', 120, 97], ['web/src/pages/settings/', 'keys.tsx', 61, 50], ['web/src/', 'nav.ts', 32, 0], ['web/', 'package-lock.json', 2410, 1306]],
      text: [['p', 'Moves Settings to the new router. Nothing changes in what the page shows.']],
      talk: { n: 2, items: [
        { who: 'lena', at: 'Nov 7', did: 'approved', text: 'Works here and in the preview.' },
        { who: 'mert', at: 'Nov 9', text: 'main moved the settings routes, this conflicts now.' }] } },
    'acme/api#233': {
      head: 'ada/sliding-window', base: 'main', merge: ['draft', 'This is a draft'],
      checks: { total: 4, running: 1, passed: 3, rows: [['run', 'test (linux)']] },
      review: { decision: ['required', 'Review required'], by: [], open: 0 },
      files: [['src/api/', 'window.rs', 64, 18], ['src/store/', 'redis.rs', 41, 3]],
      text: [['p', 'A sliding window instead of the fixed minute, kept in Redis. Not ready: the numbers are from one run.']],
      talk: { n: 0, items: [] } }
  };
  // How the merge line's words go, in the app's words (model/detail.rs `line`), for measuring the line.
  const MERGE_WORDS = ['Ready to merge', 'This is a draft', 'Waiting: review required', 'Waiting: review required, 2 checks running',
    'Blocked: 1 check failing, changes requested', 'This branch has conflicts that must be resolved', 'Behind main: update the branch', 'Checking whether it can merge'];
  const ISSUE = {
    'acme/web#143': { by: 'deniz', on: 'Nov 8', status: 'Todo', labels: ['web'], assignees: 'ada', near: [],
      text: [['p', 'The usage page says a key is limited, and not until when. Show the time the limit resets, in the person’s time zone.']],
      talk: [['lena', 'Nov 8', 'The header has it in seconds; the page can count down.']] },
    'acme/api#224': { by: 'mert', on: 'Nov 6', status: 'Todo', labels: ['bug', 'api'], assignees: 'ada', milestone: '3.0',
      near: [['Sub-issue', 'issue', 'open', 225, 'Count 304s in the usage numbers'], ['Sub-issue', 'issue', 'closed', 219, 'Send Retry-After on 429'], ['Development', 'pr', 'open', 231, 'Add per-key rate limits to the public API']],
      text: [['p', 'A 304 from the API has no rate limit headers. Clients that cache see no limit and keep going until a 429.'], ['li', [['code', 'X-RateLimit-Remaining'], ' on every answer, 304 too']]],
      talk: [['lena', 'Nov 7', 'The CDN strips them on 304. It has to be set in the edge rule too.'], ['mert', 'Nov 8', 'Agreed, both places.']] }
  };

  // A file's diff: [kind, old line, new line, words]; a hunk's head is ['@', words].
  const DIFF = [
    ['@', '@@ -1,8 +1,10 @@'],
    [' ', 1, 1, 'use std::time::{Duration, Instant};'],
    [' ', 2, 2, ''],
    ['-', 3, null, 'use crate::config::LIMIT;'],
    ['+', null, 3, 'use crate::plans::Plan;'],
    ['+', null, 4, 'use crate::store::Store;'],
    [' ', 4, 5, ''],
    [' ', 5, 6, '/// How many requests a key may make, and when it may again.'],
    [' ', 6, 7, 'pub struct Limiter {'],
    ['-', 7, null, '    max: u32,'],
    ['+', null, 8, '    store: Store,'],
    ['+', null, 9, '    window: Duration,'],
    [' ', 8, 10, '}'],
    ['@', '@@ -34,8 +36,18 @@ impl Limiter {'],
    [' ', 34, 36, '    /// Counts the request and says whether it may go on.'],
    [' ', 35, 37, '    pub fn check(&self, key: &ApiKey) -> Decision {'],
    ['-', 36, null, '        if self.count(key) > LIMIT {'],
    ['-', 37, null, '            return Decision::Refuse;'],
    ['+', null, 38, '        let plan = Plan::of(key);'],
    ['+', null, 39, '        let used = self.store.hit(key.id, self.window);'],
    ['+', null, 40, '        if used > plan.requests_per_minute() {'],
    ['+', null, 41, '            let wait = self.store.reset_in(key.id, self.window);'],
    ['+', null, 42, '            return Decision::Refuse {'],
    ['+', null, 43, '                retry_after: wait.as_secs(),'],
    ['+', null, 44, '            };'],
    [' ', 38, 45, '        }'],
    [' ', 39, 46, '        Decision::Allow'],
    [' ', 40, 47, '    }'],
    [' ', 41, 48, ''],
    ['+', null, 49, '    /// The limit a key has now: the one set on the key, else its plan’s.'],
    ['+', null, 50, '    pub fn limit_of(&self, key: &ApiKey) -> u32 {'],
    ['+', null, 51, '        key.limit.unwrap_or_else(|| Plan::of(key).requests_per_minute())'],
    ['+', null, 52, '    }'],
    ['@', '@@ -60,4 +72,102 @@ mod tests {'],
    [' ', 60, 72, '    #[test]'],
    [' ', 61, 73, '    fn allows_under_the_limit() {'],
    ['+', null, 74, '        let limiter = Limiter::new(Store::memory(), Duration::from_secs(60));']
  ];

  // The diffs of #235 (set 003's moments): its new file, and a file changed in two places.
  const DIFFS = {
    'acme/api#235': {
      0: [
        ['@', '@@ -0,0 +1,142 @@'],
        ['+', null, 1, 'use std::io::{self, Write};'],
        ['+', null, 2, ''],
        ['+', null, 3, 'use serde::Serialize;'],
        ['+', null, 4, ''],
        ['+', null, 5, '/// Writes audit events as NDJSON, one JSON object a line, as they are read from the store: a 2 GB export never sits in memory, and the client sees its first rows at once.'],
        ['+', null, 6, 'pub struct NdjsonWriter<W: Write> {'],
        ['+', null, 7, '    out: io::BufWriter<W>,'],
        ['+', null, 8, '    rows: u64,'],
        ['+', null, 9, '    bytes: u64,'],
        ['+', null, 10, '}'],
        ['+', null, 11, ''],
        ['+', null, 12, 'impl<W: Write> NdjsonWriter<W> {'],
        ['+', null, 13, '    pub fn new(out: W) -> Self {'],
        ['+', null, 14, '        Self { out: io::BufWriter::new(out), rows: 0, bytes: 0 }'],
        ['+', null, 15, '    }'],
        ['+', null, 16, ''],
        ['+', null, 17, '    /// Writes one event and the end of its line.'],
        ['+', null, 18, '    pub fn write<T: Serialize>(&mut self, event: &T) -> io::Result<()> {'],
        ['+', null, 19, '        let line = serde_json::to_vec(event)?;'],
        ['+', null, 20, '        self.out.write_all(&line)?;'],
        ['+', null, 21, '        self.out.write_all(b"\\n")?;'],
        ['+', null, 22, '        self.rows += 1;'],
        ['+', null, 23, '        self.bytes += line.len() as u64 + 1;'],
        ['+', null, 24, '        Ok(())'],
        ['+', null, 25, '    }'],
        ['+', null, 26, ''],
        ['+', null, 27, '    /// How many events were written.'],
        ['+', null, 28, '    pub fn rows(&self) -> u64 {'],
        ['+', null, 29, '        self.rows'],
        ['+', null, 30, '    }'],
        ['+', null, 31, ''],
        ['+', null, 32, '    /// Sends what is buffered to the client.'],
        ['+', null, 33, '    pub fn flush(&mut self) -> io::Result<()> {'],
        ['+', null, 34, '        self.out.flush()'],
        ['+', null, 35, '    }']
      ],
      1: [
        ['@', '@@ -1,9 +1,11 @@'],
        [' ', 1, 1, 'use std::io::Write;'],
        [' ', 2, 2, ''],
        ['-', 3, null, 'use crate::audit::csv::CsvWriter;'],
        ['+', null, 3, 'use crate::audit::export::NdjsonWriter;'],
        [' ', 4, 4, 'use crate::store::Store;'],
        ['+', null, 5, ''],
        ['+', null, 6, 'pub mod export;'],
        [' ', 5, 7, ''],
        [' ', 6, 8, '/// The audit events of an organisation, as the API gives them.'],
        [' ', 7, 9, 'pub struct AuditLog {'],
        [' ', 8, 10, '    store: Store,'],
        [' ', 9, 11, '}'],
        ['@', '@@ -39,15 +41,18 @@ impl AuditLog {'],
        [' ', 39, 41, ''],
        [' ', 40, 42, '    /// Writes every event since `since` to `out`, a line at a time, and says how many.'],
        ['-', 41, null, '    pub fn export(&self, org: OrgId, since: Date) -> Result<Vec<u8>> {'],
        ['-', 42, null, '        let events = self.store.events(org, since)?;'],
        ['-', 43, null, '        let mut out = CsvWriter::new(Vec::new());'],
        ['-', 44, null, '        for event in events {'],
        ['-', 45, null, '            out.write(&event)?;'],
        ['-', 46, null, '        }'],
        ['-', 47, null, '        Ok(out.into_inner())'],
        ['+', null, 43, '    pub fn export(&self, org: OrgId, since: Date, out: impl Write) -> Result<u64> {'],
        ['+', null, 44, '        let mut writer = NdjsonWriter::new(out);'],
        ['+', null, 45, '        let mut rows = self.store.events_after(org, since);'],
        ['+', null, 46, '        while let Some(event) = rows.next()? {'],
        ['+', null, 47, '            writer.write(&event)?;'],
        ['+', null, 48, '            if writer.rows() % 1000 == 0 {'],
        ['+', null, 49, '                writer.flush()?;'],
        ['+', null, 50, '            }'],
        ['+', null, 51, '        }'],
        ['+', null, 52, '        writer.finish()'],
        [' ', 48, 53, '    }'],
        [' ', 49, 54, ''],
        [' ', 50, 55, '    /// How many events an organisation has kept.'],
        [' ', 51, 56, '    pub fn count(&self, org: OrgId) -> Result<u64> {'],
        [' ', 52, 57, '        self.store.count(org)'],
        [' ', 53, 58, '    }']
      ]
    }
  };
  const linesOf = (id, at) => (DIFFS[id] && DIFFS[id][at]) || DIFF;
  // The files of #235 as GitHub tells them: what changed, whether you marked each viewed, how many
  // conversations are open on it.
  const FILE_STATE = { 'acme/api#235': { status: ['added', 'modified', 'modified', 'modified'], viewed: [true, false, false, false], talk: [0, 1, 0, 0] } };
  // The conversations of a file, under their line (`side` R is the new one). An item is [who, when, words,
  // 'pending' where it waits in your review].
  const THREADS = {
    'acme/api#235:1': [
      { line: 43, side: 'R', resolved: true, who: 'mert', text: 'Take impl Write here, so that the tests write to a Vec.' },
      { line: 48, side: 'R', items: [
        ['mert', 'Nov 10', '1000 rows can be 40 MB with the payloads. Flush on the bytes too?'],
        ['deniz', 'Nov 10', 'Rows are what the client counts its progress by. I will flush on both: 1000 rows or 8 MB.'],
        ['ada', 'now', 'Both is right. Say which comes first in the doc comment.', 'pending']] }
    ]
  };
  // The comment added on lines 45 to 47 (`rv-comment`), once it is in your review.
  const ADDED = { line: 47, from: 45, side: 'R', items: [['ada', 'now', 'events_after holds a cursor open for the whole export. What happens to it when the client goes away?', 'pending']] };

  // ── what each moment shows ──
  const MOMENTS = {
    prs: { list: 'mine', at: 'acme/api#231', panel: 'pr', log: true, focus: 'check' },
    'prs-list': { list: 'mine', at: 'acme/api#231' },
    'mid-prs-list': { list: 'mine', at: 'acme/api#231', size: 'mid' },
    reviews: { list: 'reviews', at: 'acme/api#235', panel: 'pr' },
    own: { list: 'mine', at: 'acme/api#227', panel: 'pr', tip: 'review', scroll: 'talk' },
    'review-form': { list: 'reviews', at: 'acme/api#235', panel: 'review' },
    diff: { list: 'mine', at: 'acme/api#231', diff: 0 },
    inbox: { list: 'inbox', at: 'acme/web#96', panel: 'pr' },
    issues: { list: 'issues', at: 'acme/api#224', panel: 'issue' },
    work: { list: 'mine', at: 'acme/api#231', panel: 'work' },
    started: { list: 'mine', at: 'acme/api#231', agents: ['acme/api#231'], passed: ['acme/web#88'], toast: ['pass', 'Checks passed', 'acme/web #88'] },
    'signed-out': { screen: 'signed-out' },
    'no-gh': { screen: 'no-gh' },
    'narrow-prs': { list: 'mine', at: 'acme/api#231', size: 'narrow' },
    'narrow-pr': { list: 'mine', at: 'acme/api#231', panel: 'pr', size: 'narrow' },
    keys: { list: 'mine', at: 'acme/api#231', panel: 'pr', keys: true },
    more: { list: 'mine', at: 'acme/api#231', panel: 'pr', more: true },
    'work-outside': { list: 'reviews', at: 'acme/api#236', panel: 'work' },
    'work-task': { list: 'mine', at: 'acme/api#231', panel: 'work', taskMenu: true },
    'work-other': { list: 'mine', at: 'acme/web#96', panel: 'work', showFolder: true },
    'issues-open': { list: 'issues', at: 'acme/api#224', panel: 'issue', groups: 'open' },
    'mid-prs': { list: 'mine', at: 'acme/api#231', panel: 'pr', log: true, focus: 'check', size: 'mid' },
    'mid-review-form': { list: 'reviews', at: 'acme/api#235', panel: 'review', size: 'mid' },
    'diff-large': { list: 'inbox', at: 'acme/web#96', diff: 4 },
    // The writes and New issue (set 002).
    // (The panel of #224 is taller than the page: these stand scrolled to its description, the comment's
    // row in sight; `issues-open` is the same panel at its top.)
    'issue-close': { list: 'issues', at: 'acme/api#224', panel: 'issue', groups: 'open', scroll: '@description', closeMenu: true },
    'issue-closed': { list: 'issues', at: 'acme/web#143', panel: 'issue', groups: 'closed', closed: ['acme/api#224'], toast: ['pass', 'Closed #224 as not planned'] },
    'issue-reopen': { list: 'issues', at: 'acme/api#224', panel: 'issue', groups: 'closed', closed: ['acme/api#224'], unfold: true, scroll: '@description' },
    'pr-ready': { list: 'mine', at: 'acme/api#227', panel: 'pr' },
    'pr-merge': { list: 'mine', at: 'acme/api#227', panel: 'pr', dialog: 'merge' },
    'pr-draft': { list: 'mine', at: 'acme/api#233', panel: 'pr', scroll: '@review' },
    'inbox-done': { list: 'inbox', at: 'acme/api#212', rowMenu: 'acme/api#212' },
    'new-issue': { list: 'issues', at: 'acme/api#224', panel: 'new', groups: 'open', focus: 'form' },
    'new-sub-issue': { list: 'issues', at: 'acme/api#224', panel: 'new', parent: 'acme/api#224', groups: 'open', focus: 'form' },
    'keys-end': { list: 'mine', at: 'acme/api#231', panel: 'pr', keys: true, keysEnd: true },
    // Review in the diff (set 003): today's diff of the same file, then the proposal. `rv`: which file, one
    // column or two sides, how far it is scrolled (rows), the caret's line, the lines selected, the field
    // of a comment, and how many comments wait in your review.
    'rv-today': { list: 'reviews', at: 'acme/api#235', diff: 1 },
    'rv-thread': { list: 'reviews', at: 'acme/api#235', rv: { file: 1, mode: 'unified', skip: 13, caret: 48, hover: 45, focus: 48, pending: 1 } },
    'rv-reply': { list: 'reviews', at: 'acme/api#235', rv: { file: 1, mode: 'unified', skip: 19, caret: 48, focus: 48, pending: 1, reply: 'Yes: flush at 1000 rows or 4 MB, whichever comes first. The size is the sum of the payloads we already hold.' } },
    'rv-comment': { list: 'reviews', at: 'acme/api#235', rv: { file: 1, mode: 'unified', skip: 15, sel: [45, 47], pending: 1,
      field: { line: 47, from: 45, text: 'events_after holds a cursor open for the whole export. What happens to it when the client goes away?' } } },
    'rv-split': { list: 'reviews', at: 'acme/api#235', rv: { file: 1, mode: 'split', skip: 13, caret: 48, added: true, pending: 2 } },
    'rv-new-file': { list: 'reviews', at: 'acme/api#235', rv: { file: 0, mode: 'split', pending: 2, tip: 'one-side' } },
    'rv-narrow': { list: 'reviews', at: 'acme/api#235', size: 'narrow', rv: { file: 1, mode: 'split', skip: 25, caret: 48, pending: 1, tip: 'narrow' } },
    'rv-panel': { list: 'reviews', at: 'acme/api#235', panel: 'pr', scroll: '@review', pending: 2 },
    'rv-panel-talk': { list: 'reviews', at: 'acme/api#235', panel: 'pr', scroll: '@talk', threadTip: true, pending: 2 },
    'rv-form': { list: 'reviews', at: 'acme/api#235', panel: 'review', pending: 2, verdict: 'Request changes',
      formText: 'Two things inline: the cursor when a client goes away, and which flush comes first.' },
    'rv-own': { list: 'mine', at: 'acme/api#231', panel: 'review', own: true, verdict: 'Comment', pending: 1,
      formText: 'Answered both. The window resets on the minute now.' }
  };
  // The pictures of ghpen/docs, by name, and the moment that draws each: `light-` is bateri's light theme.
  // A picture with no name here (discussion-panel.png, comment-field.png) has no moment drawn yet.
  const NAMES = {
    'prs-list': { gp: 'prs-list' }, 'light-prs-list': { gp: 'prs-list', theme: 'bateri-light' }, 'tabs-prs': { gp: 'prs-list' },
    'mid-prs': { gp: 'mid-prs-list' }, 'narrow-prs': { gp: 'narrow-prs' },
    'pull-panel': { gp: 'prs' }, 'light-pull-panel': { gp: 'prs', theme: 'bateri-light' },
    'conversation': { gp: 'rv-panel-talk' }, 'mid-pr': { gp: 'mid-prs' }, 'narrow-pr': { gp: 'narrow-pr' },
    'diff': { gp: 'diff' }, 'light-diff': { gp: 'diff', theme: 'bateri-light' },
    'diff-thread': { gp: 'rv-thread' }, 'light-diff-thread': { gp: 'rv-thread', theme: 'bateri-light' },
    'diff-reply': { gp: 'rv-reply' }, 'diff-comment': { gp: 'rv-comment' },
    'diff-split': { gp: 'rv-split' }, 'light-diff-split': { gp: 'rv-split', theme: 'bateri-light' },
    'diff-new-file': { gp: 'rv-new-file' }, 'narrow-diff': { gp: 'rv-narrow' }, 'diff-large': { gp: 'diff-large' },
    'own-panel': { gp: 'own' }, 'reviews-panel': { gp: 'reviews' },
    'issue-panel': { gp: 'issues' }, 'issue-close': { gp: 'issue-close' },
    'more-card': { gp: 'more' }, 'keys': { gp: 'keys' },
    'merge-dialog': { gp: 'pr-merge' }, 'draft-panel': { gp: 'pr-draft' }, 'inbox': { gp: 'inbox' },
    'review-form': { gp: 'review-form' }, 'light-review-form': { gp: 'review-form', theme: 'bateri-light' },
    'mid-review-form': { gp: 'mid-review-form' },
    'work-form': { gp: 'work' }, 'light-work-form': { gp: 'work', theme: 'bateri-light' },
    'work-task': { gp: 'work-task' }, 'work-other': { gp: 'work-other' }, 'work-outside': { gp: 'work-outside' },
    'started': { gp: 'started' },
    'new-issue': { gp: 'new-issue' }, 'light-new-issue': { gp: 'new-issue', theme: 'bateri-light' },
    'new-sub-issue': { gp: 'new-sub-issue' }, 'no-gh': { gp: 'no-gh' }, 'signed-out': { gp: 'signed-out' }
  };
  // What `make compare` reads: the moments by the name of their picture, with the theme and the size they
  // are shot in (a moment of its own, without a picture, is by its own name).
  const asked = Q.get('moment');
  const ASKED = NAMES[asked] || (MOMENTS[asked] ? { gp: asked } : undefined);   // or a moment of its own, by its own name
  let STATE = MOMENTS[ASKED ? ASKED.gp : Q.get('gp')] ? (ASKED ? ASKED.gp : Q.get('gp')) : 'prs';
  let M = Object.assign({}, MOMENTS[STATE]);
  // The window each is shot in: stage.html's page round the mock window (48 each side), as it comes.
  BM.pen = {
    name: 'ghpen',
    // the pictures' names, then the moments no picture is named for (`make compare` lists those as having none)
    moments: Object.keys(NAMES).concat(Object.keys(MOMENTS).filter(k => !(k in NAMES) && !Object.values(NAMES).some(n => n.gp === k))),
    url: name => {
      const narrow = ((MOMENTS[(NAMES[name] || { gp: name }).gp] || {}).size) === 'narrow';
      return { url: 'stage.html?pen=ghpen&moment=' + name + '&shot=1', w: narrow ? 796 : 1376, h: narrow ? 582 : 896 };
    }
  };
  const redraw = () => { if (globalThis.mock) globalThis.mock.redraw(); };

  // ── small parts (linearpen.js's, to today's look) ──
  const row = (style, kids, attrs) => h('div', 'display:flex;align-items:center;' + (style || ''), attrs, kids);
  const col = (style, kids, attrs) => h('div', 'display:flex;flex-direction:column;' + (style || ''), attrs, kids);
  const gap = () => h('div', 'flex:1 1 0;min-width:0');
  function txt(text, o) {
    o = o || {};
    return h('span', `flex:none;white-space:pre;font-size:${o.size || SIZE.body}px;font-weight:${o.weight || 400};color:${o.color || T.fg}` + (o.style || ''), o.attrs || null, [text]);
  }
  // A run that gives way: it takes the room left and fades where it is cut (tabs::title_fade).
  function run(text, o) {
    o = o || {};
    return h('span', `flex:1 1 0;min-width:0;overflow:hidden;white-space:pre;font-size:${o.size || SIZE.body}px;font-weight:${o.weight || 400};color:${o.color || T.fg};-webkit-mask-image:${BM.FADE};mask-image:${BM.FADE}` + (o.style || ''), null, [text]);
  }
  // A slot of its own width: what is in it changes inside it. Words longer than it fade where cut.
  function slot(text, width, o) {
    o = o || {};
    const long = tw(text, o.size || SIZE.small, o.weight) > width;
    return h('span', `flex:none;box-sizing:border-box;width:${width}px;overflow:hidden;white-space:pre;font-size:${o.size || SIZE.small}px;font-weight:${o.weight || 400};color:${o.color || T.dim};text-align:${o.right ? 'right' : 'left'}` +
      (long ? `;-webkit-mask-image:${BM.FADE};mask-image:${BM.FADE}` : '') + (o.style || ''), { 'data-slot': o.slot || null, title: o.tip || null }, [text]);
  }
  const box = (width, kids, o) => row(`flex:none;width:${width}px;gap:5px;` + ((o && o.right) ? 'justify-content:flex-end;' : '') + ((o && o.style) || ''), kids, { 'data-slot': (o && o.slot) || null });
  // A key, as the line of keys draws it: one cap per key, filled.
  function keycap(text, o) {
    o = o || {};
    return h('span', `flex:none;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:18px;min-width:18px;padding:0 5px;border-radius:4px;background:${line(o.faint ? 0.07 : 0.11)};font-size:11.5px;line-height:18px;color:${T.dim};white-space:pre`, null, [text]);
  }
  const WORDS = ['Enter', 'Esc', 'Tab', 'Space', 'Home', 'End'];
  const capsOf = k => Array.isArray(k) ? k : WORDS.includes(k) ? [k] : Array.from(k);
  const keys = (k, o) => row('flex:none;gap:3px', capsOf(k).map(c => keycap(c, o)));
  // A tooltip, drawn open (in the app it shows on hover).
  function tip(text, o) {
    o = o || {};
    const at = o.beside ? `top:${o.y || 0}px;left:${o.x || 0}px;` : `${o.up ? 'bottom' : 'top'}:calc(100% + 7px);${o.right ? 'right' : 'left'}:${o.x || 0}px;`;
    return h('div', `position:absolute;${at}z-index:30;box-sizing:border-box;padding:5px 9px;border-radius:6px;white-space:${o.w ? 'normal' : 'pre'};${o.w ? 'width:' + o.w + 'px;' : ''}font-size:12px;font-weight:400;line-height:16px;color:${T.fg};background:var(--bt-band);box-shadow:inset 0 0 0 1px ${line(0.28)},0 8px 24px ${SHADOW(0.3)}`, null, [text]);
  }
  // A control: a verb, filled and thinly framed, its key faint inside it. One that cannot act now is
  // dim in its place, and its tooltip says why.
  function button(label, key, o) {
    o = o || {};
    const main = o.primary;
    // (`o.w`: a button of a fixed width, its words in its middle, as the kit's are.)
    const face = h('span', `display:inline-flex;align-items:center;gap:8px;box-sizing:border-box;height:${o.small ? 24 : SIZE.control}px;padding:0 ${o.small ? 8 : 10}px;border-radius:7px;white-space:pre;` +
      (o.w ? `width:${o.w}px;justify-content:center;` : '') +
      (main ? `background:${T.accent};box-shadow:inset 0 0 0 1px ${BM.ink(T.accent, 0.9)}` : `background:${line(o.faint ? 0.04 : 0.08)};box-shadow:inset 0 0 0 1px ${line(o.faint ? 0.13 : 0.17)}`) +
      (o.dim ? ';opacity:.42' : ''));
    if (o.lead) face.appendChild(o.lead);
    face.appendChild(txt(label, { size: SIZE.small, weight: main ? 700 : 400, color: main ? T.bg : o.faint ? T.dim : T.fg }));
    // (`o.count`: a number after the words, the page's `kit.button` count: the comments waiting in your
    // review, in the accent, so that a review left unsent is seen.)
    if (o.count) face.appendChild(txt(String(o.count), { size: SIZE.small, weight: 700, color: T.accent }));
    // (The kit's order: the words, the mark that it opens a menu, the key.)
    if (o.chevron) face.appendChild(chevron(main ? BM.ink(T.bg, 0.7) : T.dim));
    if (key) face.appendChild(txt(key, { size: SIZE.tiny, color: main ? BM.ink(T.bg, 0.6) : T.dim }));
    const el = h('span', `flex:none;position:relative;display:inline-flex;cursor:${o.dim ? 'default' : 'pointer'}` + (o.style || ''), { title: o.tip || null, 'data-slot': o.slot || null }, [face]);
    if (o.showTip) el.appendChild(tip(o.tip, o.tipAt || {}));
    return el;
  }
  // The width `button` draws: its padding, words, mark and key, and the gaps between them.
  const buttonW = (label, key, o) => {
    o = o || {};
    return 2 * (o.small ? 8 : 10) + tw(label, SIZE.small, o.primary ? 700 : 400) + (o.count ? 8 + tw(String(o.count), SIZE.small, 700) : 0) + (o.chevron ? 8 + 9 : 0) + (key ? 8 + tw(key, SIZE.tiny) : 0);
  };
  // Segments (the kit's `segments`): one choice of a few. One that cannot be chosen is dim in its place,
  // and its tooltip says why; `o.show` draws tooltips open.
  function segmented(items, on, o) {
    o = o || {};
    const el = row(`flex:none;position:relative;box-sizing:border-box;height:30px;padding:2px;border-radius:8px;background:${line(0.05)};box-shadow:inset 0 0 0 1px ${line(0.17)}`);
    items.forEach(name => {
      const sel = name === on, dim = o.dim && o.dim[name], words = dim || (o.tips && o.tips[name]) || null;
      const seg = h('span', `position:relative;display:inline-flex;align-items:center;height:26px;padding:0 10px;border-radius:6px;font-size:13px;white-space:pre;cursor:${dim ? 'default' : 'pointer'};color:${sel ? T.fg : T.dim};font-weight:${sel ? 700 : 400};` + (sel ? `background:${line(0.14)};box-shadow:inset 0 0 0 1px ${line(0.22)}` : ''), { title: words },
        [h('span', dim ? 'opacity:.42' : '', null, [name])]);
      if (o.show && o.show[name] && words) seg.appendChild(tip(words, o.show[name]));
      el.appendChild(seg);
    });
    return el;
  }
  // A value that opens a menu (the kit's `picker`, linearpen's form values): what it is now and the mark
  // that it opens.
  function valueButton(label, o) {
    o = o || {};
    // (As wide as its longest choice, so that choosing another changes the words, not the button.)
    return row(`flex:none;position:relative;box-sizing:border-box;${o.w ? 'width:' + o.w + 'px;' : ''}height:${SIZE.control}px;padding:0 9px 0 10px;gap:9px;border-radius:7px;cursor:pointer;white-space:pre;background:${line(0.08)};box-shadow:inset 0 0 0 1px ${o.focus ? BM.ink(T.accent, 0.8) : line(0.14)}`,
      [txt(label, { size: 13.5 }), gap(), chevron(T.dim)], { title: o.tip || null, 'data-slot': o.slot || null });
  }
  // The host's menu under it: every choice, the one chosen lit; one that does not apply is dim and says
  // why at its end, in small words.
  function choiceMenu(items, picked, o) {
    const card = col(`position:absolute;left:${o.x}px;top:${SIZE.control + 4}px;z-index:30;box-sizing:border-box;width:${o.w}px;padding:5px;border-radius:9px;background:var(--bt-band);box-shadow:inset 0 0 0 1px ${line(0.26)},0 14px 40px ${SHADOW(0.4)}`);
    items.forEach((t, i) => card.appendChild(row(`flex:none;height:28px;padding:0 9px;gap:12px;border-radius:5px;` + (i === picked ? `background:${BM.ink(T.accent, 0.32)}` : ''),
      [txt(t[0], { size: 13, color: t[1] ? line(0.42) : T.fg }), gap(), t[1] ? txt(t[1], { size: SIZE.tiny, color: T.dim }) : null])));
    return card;
  }
  // The host's own menu (`u:menu`), as a Mac draws it: a line for each entry, its keys at its end. It
  // opens under the left edge of what it is of, or above it where the page has no room under it; a
  // right-click menu opens where the pointer is (`o.x`, `o.y`).
  function hostMenu(items, o) {
    o = o || {};
    const at = o.up ? `bottom:${o.y != null ? o.y : SIZE.control + 4}px;` : `top:${o.y != null ? o.y : SIZE.control + 4}px;`;
    const card = col(`position:absolute;left:${o.x || 0}px;${at}z-index:30;box-sizing:border-box;min-width:${o.w || 200}px;padding:5px;border-radius:9px;background:var(--bt-band);box-shadow:inset 0 0 0 1px ${line(0.26)},0 14px 40px ${SHADOW(0.4)}`, null, { 'data-slot': o.slot || null });
    items.forEach((t, i) => card.appendChild(row(`flex:none;height:26px;padding:0 10px;gap:28px;border-radius:5px;` + (o.lit === i ? `background:${BM.ink(T.accent, 0.32)}` : ''),
      [txt(t[0], { size: 13.5 }), gap(), t[1] ? txt(t[1], { size: 13, color: T.dim }) : null])));
    return card;
  }
  const caret = () => h('span', `flex:none;display:inline-block;width:2px;height:17px;margin-left:1px;border-radius:1px;background:${T.cursor};vertical-align:-3px`);
  function field(o) {
    const el = row(`box-sizing:border-box;height:${SIZE.control}px;padding:0 6px 0 10px;border-radius:7px;gap:8px;cursor:text;overflow:hidden;background:${line(0.03)};box-shadow:inset 0 0 0 1px ${o.focus ? BM.ink(T.accent, 0.8) : line(0.24)};` + (o.style || ''), null, { 'data-slot': o.slot || null });
    if (o.text) { el.appendChild(row('flex:1 1 0;min-width:0;gap:1px', [txt(o.text, { size: 13 }), o.focus ? caret() : null])); }
    else { if (o.focus) el.appendChild(caret()); el.appendChild(run(o.hint || '', { size: 13, color: T.dim })); }
    if (o.key) el.appendChild(keys(o.key, { faint: true }));
    return el;
  }
  const caps = text => txt(text.toUpperCase(), { size: 12, color: T.dim, style: ';letter-spacing:.04em' });
  const chevron = (c, deg) => svg(9, 6, '0 0 9 6', `flex:none;display:block;transform:rotate(${deg || 0}deg)`, [{ d: 'M1.2 1.2l3.3 3.3 3.3-3.3', fill: 'none', stroke: c || T.dim, 'stroke-width': 1.3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]);
  const triangle = closed => svg(9, 6, '0 0 9 6', `flex:none;display:block;transform:rotate(${closed ? -90 : 0}deg)`, [{ d: 'M1 1h7L4.5 5.5Z', fill: T.dim }]);
  const dot = (c, size) => h('span', `flex:none;width:${size || 7}px;height:${size || 7}px;border-radius:50%;background:${c}`);
  const sep = (style) => h('div', `flex:none;height:1px;background:${line(0.16)};` + (style || ''));

  // ── shapes, drawn (a font's ✕ ✓ ⚠ fall back to other fonts, ⚠ to a coloured one) ──
  const stroke = (c, w) => ({ fill: 'none', stroke: c, 'stroke-width': w || 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const icon = (size, parts, style) => svg(size, size, '0 0 12 12', 'flex:none;display:block;' + (style || ''), parts);
  const G = {
    pass: (c, s) => icon(s || 12, [Object.assign({ d: 'M2.4 6.4l2.3 2.3 4.9-5.4' }, stroke(c || T.success, 1.6))]),
    fail: (c, s) => icon(s || 12, [Object.assign({ d: 'M3 3l6 6M9 3l-6 6' }, stroke(c || T.error, 1.6))]),
    run: (c, s) => icon(s || 12, [Object.assign({ d: 'M6 2A4 4 0 1 1 2 6' }, stroke(c || T.warning, 1.6))]),
    skip: (c, s) => icon(s || 12, [Object.assign({ d: 'M3.2 6h5.6' }, stroke(c || T.dim, 1.6))]),
    wait: (c, s) => icon(s || 12, [Object.assign({ tag: 'circle', cx: 6, cy: 6, r: 3.4 }, stroke(c || T.dim, 1.4))]),
    warn: (c, s) => icon(s || 12, [Object.assign({ d: 'M6 1.6l4.9 8.6H1.1Z' }, stroke(c || T.warning, 1.3)), Object.assign({ d: 'M6 5v2.3' }, stroke(c || T.warning, 1.4)), { tag: 'circle', cx: 6, cy: 8.9, r: 0.75, fill: c || T.warning }]),
    talk: (c, s) => icon(s || 12, [Object.assign({ d: 'M1.6 2.8a1 1 0 0 1 1-1h6.8a1 1 0 0 1 1 1v4.6a1 1 0 0 1-1 1H5.6L3.4 10.4V8.4h-.8a1 1 0 0 1-1-1Z' }, stroke(c || T.dim, 1.2))]),
    person: (c, s) => icon(s || 12, [Object.assign({ tag: 'circle', cx: 6, cy: 4.2, r: 2 }, stroke(c || T.dim, 1.2)), Object.assign({ d: 'M2.4 10.4a3.6 3.6 0 0 1 7.2 0' }, stroke(c || T.dim, 1.2))])
  };
  // The state of a pull request, GitHub's shapes in the theme's roles: open green, draft dim, merged
  // magenta, closed red.
  const PR_COLOUR = { open: T.green, draft: T.dim, merged: T.magenta, closed: T.red };
  function prShape(state, size) {
    const c = PR_COLOUR[state] || T.dim, s = stroke(c, 1.25);
    const node = (x, y) => Object.assign({ tag: 'circle', cx: x, cy: y, r: 1.25 }, s);
    const parts = [node(3.4, 2.4), node(3.4, 9.6), Object.assign({ d: 'M3.4 3.65V8.35' }, s)];
    if (state === 'merged') parts.splice(1, 2, node(3.4, 9.6), node(8.8, 6.2), Object.assign({ d: 'M3.4 3.65V8.35M3.4 3.65c0 1.7 1.1 2.55 2.9 2.55h1.25' }, s));
    else if (state === 'draft') parts.push(node(8.6, 9.6), { tag: 'circle', cx: 8.6, cy: 3.4, r: 0.8, fill: c }, { tag: 'circle', cx: 8.6, cy: 6.2, r: 0.8, fill: c });
    else if (state === 'closed') parts.push(node(8.6, 9.6), Object.assign({ d: 'M8.6 8.35V6.6M7.2 1.8l2.8 2.8M10 1.8L7.2 4.6' }, s));
    else parts.push(node(8.6, 9.6), Object.assign({ d: 'M8.6 8.35V5.2c0-1-.6-1.6-1.6-1.6H5.8M6.9 2.5 5.8 3.6l1.1 1.1' }, s));
    return icon(size || 14, parts);
  }
  // GitHub's shapes of an issue: open green, closed as completed magenta with a tick, closed as not
  // planned dim with a stroke across.
  function issueShape(state, size) {
    const c = state === 'closed' ? T.magenta : state === 'not_planned' ? T.dim : T.green;
    const parts = [Object.assign({ tag: 'circle', cx: 6, cy: 6, r: 4.7 }, stroke(c, 1.25))];
    if (state === 'closed') parts.push(Object.assign({ d: 'M3.8 6.1l1.5 1.5 3-3.2' }, stroke(c, 1.25)));
    else if (state === 'not_planned') parts.push(Object.assign({ d: 'M2.7 9.3L9.3 2.7' }, stroke(c, 1.25)));
    else parts.push({ tag: 'circle', cx: 6, cy: 6, r: 1.25, fill: c });
    return icon(size || 14, parts);
  }
  const discussionShape = size => G.talk(line(0.75), size || 14);
  const releaseShape = size => icon(size || 14, [Object.assign({ d: 'M1.6 2.2h4.3l4.6 4.6-3.8 3.8-5.1-5.1Z' }, stroke(line(0.75), 1.2)), { tag: 'circle', cx: 4, cy: 4.6, r: 0.8, fill: line(0.75) }]);
  const shapeOf = r => r.kind === 'pr' ? prShape(r.state) : r.kind === 'issue' ? issueShape(r.state) : r.kind === 'discussion' ? discussionShape() : releaseShape();
  // A program at work (the run ring of a tab).
  function ring(c) {
    c = c || T.accent;
    return svg(12, 12, '0 0 12 12', 'flex:none;display:block', [
      { tag: 'circle', cx: 6, cy: 6, r: 4.5, fill: 'none', stroke: BM.ink(c, 0.3), 'stroke-width': 1.5 },
      { d: 'M6 1.5A4.5 4.5 0 0 1 10.5 6', fill: 'none', stroke: c, 'stroke-width': 1.5, 'stroke-linecap': 'round' }]);
  }

  // ── geometry: what the page's width says (never what is open or selected) ──
  const TABS = [['1', 'My pull requests', 'mine'], ['2', 'Reviews', 'reviews', 'dot'], ['3', 'Inbox', 'inbox', 'dot'], ['4', 'My issues', 'issues']];
  const tabW = t => 9 * 2 + tw(t[0], SIZE.tiny) + 6 + tw(t[1], SIZE.body, 700) + (t[3] ? 6 + 6 : 0);
  const moreW = () => 10 * 2 + tw('More', SIZE.small) + 8 + 9;
  const tabsW = () => TABS.reduce((s, t) => s + Math.ceil(tabW(t)), 0) + Math.ceil(moreW()) + 2 * TABS.length;
  // The page's widths at which the layout changes (its width alone says it, never what is open):
  // below `beside` what is open covers the page; from `tabs_from` the head has the tabs, between the
  // two it has the list's button. The tabs need the list's room to hold them and the narrower filter.
  const thresholds = () => ({ beside: SIZE.beside, tabs_from: Math.ceil(SIZE.side_least + SIZE.edge + tabsW() + 2 * SIZE.pad + 10 + SIZE.filter_tight) });
  function geometry(W) {
    const covered = W < SIZE.beside;
    const headLeast = tabsW() + 2 * SIZE.pad + 10;
    const tabbed = W >= thresholds().tabs_from;
    const most = W - SIZE.edge - (tabbed ? headLeast + SIZE.filter : 540);
    const side = covered ? W : Math.round(Math.max(SIZE.side_least, Math.min(SIZE.side_most, W * SIZE.side_share, most)));
    const list = covered ? W : W - side - SIZE.edge;
    const filter = !tabbed ? SIZE.filter : list - headLeast >= SIZE.filter ? SIZE.filter : SIZE.filter_tight;
    return { W, covered, tabbed, side, list, filter, narrow: covered };
  }

  // ── the head: the list's own, in its column ──
  const anyUnread = () => INBOX[0].rows.length > 0;
  function tabEl(t) {
    const on = M.list === t[2];
    const lit = t[2] === 'reviews' ? REVIEWS[0].rows.length > 0 : t[2] === 'inbox' ? anyUnread() : false;
    const el = row(`flex:none;box-sizing:border-box;width:${Math.ceil(tabW(t))}px;height:${SIZE.control}px;padding:0 9px;gap:6px;border-radius:7px;cursor:pointer;` + (on ? `background:${line(0.11)}` : ''),
      [txt(t[0], { size: SIZE.tiny, color: T.dim }), txt(t[1], { weight: on ? 700 : 400, color: on ? T.fg : line(0.72) })],
      { title: `Go to ${t[1]}, key ${t[0]}`, 'data-slot': 'tab-' + t[2] });
    // The dot's place is kept whether it is lit or not, so the tabs do not move as it comes and goes.
    if (t[3]) el.appendChild(h('span', `flex:none;width:6px;height:6px;margin-left:0;border-radius:3px;background:${lit ? T.accent : 'transparent'}`, { title: t[2] === 'inbox' ? 'Unread notifications' : 'A review waits for you' }));
    return el;
  }
  const FILTER_HINT = { mine: 'Filter pull requests', reviews: 'Filter reviews', inbox: 'Filter inbox', issues: 'Filter issues' };
  // New issue stands at the end of the head, beside the filter, where the list's room holds it whole;
  // where it does not (beside a panel, at every width the canvas draws) its key is on the line of keys,
  // as linearpen's does.
  // (By the widest list's button, so that the width alone says it: going to another list does not take
  // the button away.)
  const listButtonW = () => Math.max.apply(null, TABS.map(t => 22 + tw(t[1], SIZE.body, 700) + 8 + tw('12', SIZE.tiny) + 8 + 9));
  const newW = () => Math.ceil(buttonW('New issue', 'C'));
  function holdsNew(g) {
    const room = M.panel && !g.covered ? g.list : g.W;
    return room >= 2 * SIZE.pad + (g.tabbed ? tabsW() : listButtonW()) + 20 + g.filter + 10 + newW();
  }
  const FORMS = ['review', 'work', 'new'];
  function head(g) {
    const el = row(`flex:none;padding:${SIZE.head_top}px ${SIZE.pad}px ${SIZE.head_bottom}px;gap:10px;position:relative`);
    if (g.tabbed) {
      const tabs = row('flex:none;gap:2px', TABS.map(tabEl));
      const more = button('More', null, { lead: null, tip: 'More lists, and a search of GitHub, key G', slot: 'more' });
      more.firstChild.appendChild(chevron(T.dim));
      tabs.appendChild(more);
      el.appendChild(tabs);
    } else {
      // Where the page is narrow the list's button: its name and its count, and the others behind it.
      const name = TABS.find(t => t[2] === M.list)[1];
      const n = LISTS[M.list].reduce((s, g2) => s + (g2.closed ? 0 : g2.rows.length), 0);
      el.appendChild(row(`flex:none;box-sizing:border-box;height:${SIZE.control}px;padding:0 11px;gap:8px;border-radius:7px;cursor:pointer;background:${line(0.11)}`,
        [txt(name, { weight: 700 }), txt(String(n), { size: SIZE.tiny, color: T.dim }), chevron(T.dim)], { title: 'Go to another list, key G', 'data-slot': 'lists' }));
    }
    el.appendChild(gap());
    el.appendChild(field({ hint: FILTER_HINT[M.list], key: '/', style: `flex:none;width:${g.filter}px`, slot: 'filter' }));
    if (holdsNew(g)) {
      const open = FORMS.includes(M.panel);
      el.appendChild(button('New issue', 'C', { dim: open, tip: open ? 'A form is open' : 'Write an issue on GitHub', slot: 'new-issue' }));
    }
    return el;
  }

  // ── a row of a list: fixed slots, the title takes what is left ──
  // The shortest name of a repository that is unique in the list: its own, and its owner's too only where
  // two rows of the list share the name under different owners. The whole name is in the panel and the
  // tooltip.
  function shortName(listKey) {
    const owners = {};
    (listKey === M.list ? groupsOf() : LISTS[listKey]).forEach(g => g.rows.forEach(r => { const p = r.repo.split('/'); (owners[p[1]] = owners[p[1]] || new Set()).add(p[0]); }));
    return repo => { const p = repo.split('/'); return owners[p[1]].size > 1 ? repo : p[1]; };
  }
  function columns(g) {
    const narrow = g.narrow;
    // Where the list's room is short the date goes first (the list's room says it, the same with what is
    // beside it or not); the checks and the state word stay as words.
    return {
      repo: narrow ? SIZE.narrow_repo : SIZE.repo, number: SIZE.number, agent: narrow ? SIZE.narrow_agent : SIZE.agent,
      review: SIZE.review, labels: narrow ? 0 : SIZE.labels, date: (M.panel && !g.covered ? g.list : g.W) >= SIZE.dated ? SIZE.date : 0, short: shortName(M.list), narrow
    };
  }
  function checksSlot(r) {
    let c = r.checks;
    if ((M.passed || []).includes(keyOf(r))) c = ['pass'];
    const kids = !c ? [] : c[0] === 'pass' ? [G.pass()] : c[0] === 'run' ? [G.run()] : [G.fail(), txt(String(c[1]), { size: SIZE.tiny, color: T.error })];
    const words = !c ? null : c[0] === 'pass' ? 'Checks passed' : c[0] === 'run' ? 'Checks running' : c[1] + ' checks failing';
    const el = box(SIZE.checks, kids, { slot: 'col-checks' });
    if (words) el.title = words;
    return el;
  }
  // The state word of a row: why it is where it is, the first that holds of Conflicts, Changes (requested),
  // Approved, Waiting (for review).
  const STATE_COLOUR = { Conflicts: T.warning, Changes: T.error, Approved: T.success, Waiting: T.dim };
  const STATE_TIP = { Conflicts: 'This branch has conflicts', Changes: 'Changes requested', Approved: 'Approved', Waiting: 'Waiting for review' };
  function stateSlot(r, cols) {
    const word = r.conflicts ? 'Conflicts' : r.review || '';
    return slot(word, cols.review, { size: SIZE.small, color: STATE_COLOUR[word], slot: 'col-review', tip: STATE_TIP[word] });
  }
  // The agent's mark, in a place every row keeps, at the end of the title's room: its ring turns while
  // the agent writes, and a press on it goes to the agent's tab (Shift W). It stands over the end of the
  // title, which is cut shorter while it is there; no column moves when it comes or goes.
  function agentMark(r, cols) {
    const anchor = h('span', `flex:none;position:relative;width:0;height:${SIZE.row}px;margin-left:-${SIZE.gap}px`, { 'data-slot': 'col-agent' });
    if (!(M.agents || []).includes(keyOf(r))) return anchor;
    const mark = !cols.narrow ? row(`gap:6px;height:22px;padding:0 7px;border-radius:6px;cursor:pointer;background:${line(0.07)};box-shadow:inset 0 0 0 1px ${BM.ink(T.accent, 0.45)}`,
      [ring(T.accent), txt('Go to Claude', { size: SIZE.tiny, color: T.accent })], { title: 'Claude works on it. Go to its tab, key ⇧W' }) : ring(T.accent);
    anchor.appendChild(row(`position:absolute;right:${SIZE.gap}px;top:0;bottom:0`, [mark]));
    return anchor;
  }
  function itemRow(r, cols) {
    const id = keyOf(r), at = M.at === id, focusHere = at && !M.focus;
    const el = row(`flex:none;box-sizing:border-box;height:${SIZE.row}px;margin:0 9px;padding:0 9px;border-radius:7px;gap:${SIZE.gap}px;cursor:pointer;` +
      (at ? (focusHere ? `background:${BM.ink(T.accent, 0.32)};box-shadow:inset 0 0 0 1px ${BM.ink(T.accent, 0.7)}` : `background:${line(0.08)};box-shadow:inset 0 0 0 1px ${line(0.2)}`) : ''));
    el.appendChild(shapeOf(r));
    el.appendChild(slot(cols.short(r.repo), cols.repo, { slot: 'col-repo', tip: r.repo }));
    el.appendChild(slot(r.n == null ? '' : '#' + r.n, cols.number, { slot: 'col-number' }));
    const working = (M.agents || []).includes(keyOf(r));
    el.appendChild(run(r.title, { style: working ? `;padding-right:${cols.agent + SIZE.gap}px;box-sizing:border-box;-webkit-mask-image:linear-gradient(to right,#000 calc(100% - ${cols.agent + SIZE.gap + 22}px),transparent calc(100% - ${cols.agent + SIZE.gap}px));mask-image:linear-gradient(to right,#000 calc(100% - ${cols.agent + SIZE.gap + 22}px),transparent calc(100% - ${cols.agent + SIZE.gap}px))` : '' }));
    el.appendChild(agentMark(r, cols));
    if (M.list === 'mine') { el.appendChild(checksSlot(r)); el.appendChild(stateSlot(r, cols)); }
    if (M.list === 'reviews') { el.appendChild(checksSlot(r)); el.appendChild(slot(r.author, cols.narrow ? 0 : SIZE.author, { slot: 'col-author' })); }
    if (M.list === 'inbox') el.appendChild(slot(r.reason, cols.narrow ? 96 : SIZE.reason, { color: line(0.8), slot: 'col-reason' }));
    if (M.list === 'issues' && cols.labels) {
      const tags = [];
      r.labels.forEach(l => { tags.push(dot(LABEL[l])); tags.push(txt(l, { size: SIZE.tiny, color: T.dim, style: ';margin-right:4px' })); });
      el.appendChild(row(`flex:none;width:${cols.labels}px;gap:5px;overflow:hidden`, tags, { 'data-slot': 'col-labels' }));
    }
    if (cols.date) el.appendChild(slot(r.at, cols.date, { right: true, slot: 'col-date' }));
    // A row's right-click menu, where the pointer pressed it: what is done with the one notification.
    if (M.rowMenu === id) {
      el.style.position = 'relative';
      el.style.zIndex = '6';
      el.appendChild(hostMenu([['Mark as read', 'U'], ['Done', 'Y']], { x: 380, y: 22, w: 190, slot: 'row-menu' }));
    }
    return el;
  }
  function groupHead(g) {
    const n = g.closed ? g.count : g.rows.length;
    const kids = [triangle(g.closed)];
    if (g.dot) kids.push(dot(T.accent, 8));
    if (g.ring) kids.push(h('span', `flex:none;box-sizing:border-box;width:8px;height:8px;border-radius:50%;box-shadow:inset 0 0 0 1.3px ${T.dim}`));
    kids.push(txt(g.name, { weight: 700, color: g.closed ? T.dim : T.fg }), txt(String(n), { size: SIZE.small, color: T.dim }));
    // Mark all as read: at the end of Unread's head, the whole of what U does for one. It marks every
    // notification read on GitHub, as GitHub's does, not only the ones drawn here.
    if (M.list === 'inbox' && g.key === 'unread') kids.push(gap(), button('Mark all as read', '⇧U', { small: true, tip: 'Mark all your notifications read on GitHub, not only the ones listed here', slot: 'mark-all' }));
    return row(`flex:none;height:${SIZE.group}px;padding:0 18px;gap:10px;margin-top:${SIZE.group_gap}px`, kids);
  }
  function list(g) {
    const el = col('flex:1 1 0;min-height:0;overflow:hidden;padding-bottom:6px');
    const cols = columns(g);
    groupsOf().forEach(grp => {
      el.appendChild(groupHead(grp));
      grp.rows.forEach(r => el.appendChild(itemRow(r, cols)));
    });
    return el;
  }

  // ── a pull request, beside the list ──
  const para = (kids, style) => h('div', `font-size:13.5px;line-height:21px;color:${line(0.9)};white-space:normal;` + (style || ''), null, kids);
  const code = text => h('span', `padding:1px 5px;border-radius:4px;background:${line(0.1)};font-size:12.5px`, null, [text]);
  const words = w => typeof w === 'string' ? [w] : w.map(p => typeof p === 'string' ? p : code(p[1]));
  function markdown(parts) {
    const el = col('gap:0');
    parts.forEach((p, i) => {
      if (p[0] === 'p') el.appendChild(para(words(p[1]), i ? 'margin-top:10px' : ''));
      if (p[0] === 'h') el.appendChild(para([p[1]], `margin-top:12px;font-weight:700;color:${T.fg}`));
      if (p[0] === 'li') el.appendChild(row('align-items:flex-start;gap:9px;margin-top:4px', [h('span', `flex:none;width:4px;height:4px;margin-top:9px;border-radius:50%;background:${T.dim}`), para(words(p[1]), 'flex:1 1 0;min-width:0')]));
    });
    return el;
  }
  const section = (name, n, right) => row('flex:none;gap:8px;margin:22px 0 8px', [caps(name), n != null ? txt(String(n), { size: SIZE.tiny, color: T.dim }) : null, gap(), right || null]);
  // The top line of what stands beside the list: what is done with it at the start, Open on GitHub and
  // Close at the end. Every panel and form keeps these places.
  function topLine(left, right) {
    return row('flex:none;gap:6px;position:relative;z-index:3', left.concat([gap()], right));
  }
  function stateChip(kind, state) {
    const c = kind === 'issue' ? (state === 'closed' ? T.magenta : state === 'not_planned' ? T.dim : T.green) : PR_COLOUR[state];
    const name = { open: 'Open', draft: 'Draft', merged: 'Merged', closed: 'Closed', not_planned: 'Closed as not planned' }[state];
    return row(`flex:none;box-sizing:border-box;height:26px;padding:0 10px 0 8px;gap:6px;border-radius:13px;background:${BM.ink(c, 0.13)};box-shadow:inset 0 0 0 1px ${BM.ink(c, 0.5)}`,
      [kind === 'issue' ? issueShape(state, 13) : prShape(state, 13), txt(name, { size: SIZE.small, weight: 700, color: c })]);
  }
  const MERGE = { blocked: [G.fail, T.error], ready: [G.pass, T.success], waiting: [G.run, T.warning], conflict: [G.warn, T.warning], draft: [G.wait, T.dim] };
  // The one place at the end of the merge line: Ready for review on a draft, Merge pull request on an open
  // pull request (dim where GitHub would not merge it now, and its tooltip says why; the dialog does not
  // open), nothing on a merged or closed one.
  function mergeButton(r, d) {
    if (r.state === 'merged' || r.state === 'closed') return null;
    if (r.state === 'draft') return button('Ready for review', 'R', { tip: 'Ask for reviews: it leaves the drafts', slot: 'merge-button' });
    const ready = d.merge[0] === 'ready';
    return button('Merge pull request', 'M', { dim: !ready, tip: ready ? 'Choose how to merge it into ' + d.base : d.merge[1], slot: 'merge-button' });
  }
  // The fixed part: what the pull request is and the one line that says why it cannot merge yet.
  function prHead(r, d, o) {
    const el = col('flex:none;padding:13px 16px 0;position:relative;z-index:3');
    const own = r.author === YOU;
    const reviewTip = own ? 'You opened this pull request' : 'Comment, approve or request changes';
    el.appendChild(topLine([
      button('Work on', 'W', { primary: true, tip: 'Start an agent on it, in a pane beside this one', slot: 'work' }),
      button('Review', 'V', { dim: own, tip: reviewTip, showTip: own && M.tip === 'review', tipAt: { x: 12 }, slot: 'review' })
    ], [
      button('Open on GitHub', '⇧O', { tip: 'Open the pull request in the browser', slot: 'github' }),
      button('Close', 'Esc', { slot: 'close' })
    ]));
    // (Set 003: how many comments wait in your review, in the head that does not scroll, where the row has
    // room at every width; empty while none waits.)
    el.appendChild(row('flex:none;margin-top:14px;height:26px;gap:8px', [txt(r.repo + ' #' + r.n, { size: SIZE.small, color: T.dim }), gap(), M.pending ? pendingWords(M.pending, 'panel-pending') : null, stateChip('pr', r.state)]));
    el.appendChild(h('div', 'margin:4px 0 0;font-size:16px;font-weight:700;line-height:23px;white-space:normal', null, [r.title]));
    el.appendChild(row('flex:none;margin-top:5px;gap:10px;min-width:0', [txt(r.author, { size: SIZE.small, weight: 700 }), run(d.head + ' → ' + d.base, { size: SIZE.small, color: T.dim })]));
    const m = MERGE[d.merge[0]];
    // (Its words wrap, as the app's do, where the panel is narrow: the button keeps its place at the end.)
    el.appendChild(row(`flex:none;margin-top:10px;gap:9px;min-height:${SIZE.control}px`, [m[0](m[1], 13),
      h('span', `flex:1 1 0;min-width:0;white-space:normal;font-size:13.5px;line-height:20px;color:${m[1]}`, { 'data-slot': 'merge-words' }, [d.merge[1]]),
      mergeButton(r, d)], { 'data-slot': 'merge' }));
    el.appendChild(sep('margin:14px -16px 0'));
    return el;
  }
  function checksPart(d) {
    const el = col('flex:none');
    const k = d.checks;
    el.appendChild(section('Checks', k.total));
    const sum = row('flex:none;gap:16px;height:22px;flex-wrap:wrap');
    [['failed', G.fail, T.error], ['running', G.run, T.warning], ['passed', G.pass, T.success], ['skipped', G.skip, T.dim]].forEach(s => {
      if (k[s[0]]) sum.appendChild(row('flex:none;gap:6px', [s[1](s[2]), txt(k[s[0]] + ' ' + s[0], { size: 13.5, color: s[2] })]));
    });
    el.appendChild(sum);
    k.rows.forEach(c => {
      const open = c[0] === 'fail' && M.log;
      const focused = open && M.focus === 'check';
      el.appendChild(row(`flex:none;box-sizing:border-box;height:28px;margin:4px -8px 0;padding:0 8px;gap:9px;border-radius:6px;cursor:pointer;` +
        (focused ? `background:${BM.ink(T.accent, 0.22)};box-shadow:inset 0 0 0 1px ${BM.ink(T.accent, 0.75)}` : ''),
        [(c[0] === 'fail' ? G.fail : G.run)(), run(c[1], { size: 13.5 }), c[0] === 'fail' ? triangle(!open) : null]));
      if (open) {
        const log = col(`flex:none;box-sizing:border-box;margin-top:6px;padding:8px 10px;border-radius:6px;background:${line(0.05)};box-shadow:inset 0 0 0 1px ${line(0.1)};font-size:12px;line-height:17px`);
        c[2].forEach(l => log.appendChild(h('div', `white-space:pre;overflow:hidden;color:${l[1] === 'error' ? T.error : line(0.78)}`, null, [l[0] || ' '])));
        el.appendChild(log);
        el.appendChild(row('flex:none;margin-top:8px', [button('Open the log on GitHub', '⇧L', { small: true, faint: true, tip: 'The whole log of test (linux), in the browser' })]));
      }
    });
    return el;
  }
  const DID = { changes: ['Changes requested', T.error], approved: ['Approved', T.success], commented: ['Commented', T.dim] };
  function reviewPart(d) {
    const el = col('flex:none');
    const v = d.review;
    el.appendChild(section('Review'));
    el.lastChild.setAttribute('data-anchor', 'review');
    const dec = { changes: [G.fail, T.error], approved: [G.pass, T.success], required: [G.wait, T.warning] }[v.decision[0]];
    el.appendChild(row('flex:none;gap:9px;height:24px', [dec[0](dec[1]), txt(v.decision[1], { size: 13.5, color: dec[1] })]));
    v.by.forEach(b => el.appendChild(row('flex:none;gap:9px;height:24px;padding-left:21px', [txt(b[0], { size: 13.5, weight: 700 }), txt(DID[b[1]][0], { size: 13.5, color: DID[b[1]][1] })])));
    if (v.waiting) el.appendChild(row('flex:none;gap:9px;height:24px', [G.wait(), txt('Waiting for ' + v.waiting, { size: 13.5, color: T.dim })]));
    // The row that goes to the unresolved conversations is there in every pull request; where there is
    // none it is dim, and says so.
    const none = !v.open;
    el.appendChild(row(`flex:none;box-sizing:border-box;height:28px;margin:4px -8px 0;padding:0 8px;gap:9px;border-radius:6px;cursor:${none ? 'default' : 'pointer'};background:${line(0.05)}`,
      [h('span', `display:flex;align-items:center;gap:9px;flex:1 1 0;min-width:0;${none ? 'opacity:.45' : ''}`, null, [G.talk(T.fg), txt(none ? 'No unresolved conversations' : v.open + ' unresolved conversation' + (v.open > 1 ? 's' : ''), { size: 13.5 }), gap(), keys('⇧C', { faint: true })])],
      { title: none ? 'Nothing to go to' : 'Go to them in the conversation, key ⇧C', 'data-slot': 'unresolved' }));
    return el;
  }
  function diffBlocks(add, del) {
    const total = add + del;
    const filled = total >= 100 ? 5 : total >= 50 ? 4 : total >= 20 ? 3 : total >= 8 ? 2 : 1;
    const green = total ? Math.round(filled * add / total) : 0;
    return row('flex:none;gap:2px', [0, 1, 2, 3, 4].map(i => h('span', `flex:none;width:8px;height:8px;border-radius:2px;background:${i < green ? T.success : i < filled ? T.error : line(0.16)}`)));
  }
  function filesPart(d) {
    const el = col('flex:none');
    const add = d.files.reduce((s, f) => s + f[2], 0), del = d.files.reduce((s, f) => s + f[3], 0);
    el.appendChild(section('Files', d.files.length, row('flex:none;gap:8px', [txt('+' + add, { size: SIZE.small, color: T.success }), txt('−' + del, { size: SIZE.small, color: T.error })])));
    d.files.forEach(f => el.appendChild(row('flex:none;height:26px;gap:10px;cursor:pointer', [diffBlocks(f[2], f[3]),
      slot('+' + f[2], 48, { right: true, color: T.success }), slot('−' + f[3], 40, { right: true, color: T.error }),
      txt(f[1], { size: 13.5 }), run(f[0], { size: SIZE.small, color: T.dim })], { title: 'Open the diff, Enter' })));
    return el;
  }
  // The end of a panel, as the app has it (comment.lua): the field of a comment, and under it, at the
  // right, Comment, dim while the field is empty. Left of Comment is the one button that closes or reopens
  // what is open, as wide as its words, as GitHub's is: Comment does not move as they change, its own left
  // edge does (the user, 2026-11-26). `closeW` is its widest, which the 460 pt panel is measured with.
  const CLOSE_WORDS = [['Close issue', true], ['Close with comment', true], ['Reopen issue'], ['Close pull request'], ['Reopen pull request']];
  const closeW = () => Math.ceil(Math.max.apply(null, CLOSE_WORDS.map(c => buttonW(c[0], 'X', { chevron: c[1] }))));
  function closeSlot(kind, state, typed) {
    const issue = kind === 'issue';
    const shut = state === 'closed' || state === 'not_planned';
    if (!issue && state === 'merged') return null;
    const words = shut ? (issue ? 'Reopen issue' : 'Reopen pull request') : issue ? (typed ? 'Close with comment' : 'Close issue') : 'Close pull request';
    const menu = issue && !shut;
    const tipWords = shut ? 'Open it again' : issue ? (typed ? 'Send the comment, then close the issue' : 'Close the issue: as completed, or as not planned') : 'Close it without merging';
    const el = button(words, 'X', { chevron: menu, tip: tipWords, slot: 'close-slot' });
    if (menu && M.closeMenu) el.appendChild(hostMenu([['Close as completed'], ['Close as not planned']], { up: true, y: SIZE.control + 4, w: 230, slot: 'close-menu' }));
    return el;
  }
  function commentBox(kind, state, o) {
    o = o || {};
    const el = col('flex:none;gap:8px;margin-top:20px', null, { 'data-anchor': 'comment' });
    const area = row(`flex:none;align-items:flex-start;box-sizing:border-box;height:84px;padding:6px 8px 0 10px;gap:8px;border-radius:7px;cursor:text;background:${line(0.03)};box-shadow:inset 0 0 0 1px ${line(0.24)}`);
    area.appendChild(h('span', `flex:1 1 0;min-width:0;font-size:13.5px;line-height:21px;color:${o.text ? T.fg : T.dim};white-space:normal`, null, [o.text || 'Leave a comment']));
    if (!o.text) area.appendChild(keys('⇧M', { faint: true }));
    el.appendChild(area);
    el.appendChild(row('flex:none;gap:12px', [gap(), closeSlot(kind, state, !!o.text),
      button('Comment', '⌘Enter', { primary: true, dim: !o.text, tip: o.text ? 'Send the comment to GitHub' : 'Write a comment first', slot: 'comment-send' })], { 'data-slot': 'comment-row' }));
    return el;
  }
  function talkPart(talk, r) {
    const el = col('flex:none', null, { 'data-anchor': 'talk' });
    // (With nothing said there is no Conversation, as in the app: the field stands alone.)
    if (talk.items.length) el.appendChild(section('Conversation', talk.n));
    talk.items.forEach((c, i) => {
      if (c.resolved) { el.appendChild(row('flex:none;gap:9px;height:24px;margin-top:12px;cursor:pointer', [G.pass(T.dim), txt(c.resolved + ' resolved conversations', { size: 13, color: T.dim })], { title: 'Show them' })); return; }
      const head = row('flex:none;gap:8px', [txt(c.who, { size: SIZE.small, weight: 700 }), txt(c.at, { size: SIZE.tiny, color: T.dim }), c.did ? txt(DID[c.did][0], { size: SIZE.tiny, color: DID[c.did][1] }) : null]);
      if (c.path) {
        // (Set 003: it is pressed, Enter or the pointer, and the diff opens at its line.)
        const t = col(`flex:none;position:relative;margin-top:12px;padding-left:11px;box-shadow:inset 2px 0 0 ${line(0.2)}` + (M.threadTip ? `;padding-top:5px;padding-bottom:6px;border-radius:0 6px 6px 0;cursor:pointer;background:${line(0.06)}` : ''), null, { title: 'Open the diff at its line, Enter' });
        t.appendChild(txt(c.path, { size: SIZE.tiny, color: T.dim }));
        t.appendChild(row('flex:none;margin-top:5px', [head]));
        t.appendChild(para([c.text], 'margin-top:2px'));
        t.appendChild(txt(c.replies ? c.replies + (c.replies > 1 ? ' replies' : ' reply') : 'No replies', { size: SIZE.tiny, color: T.dim, style: ';margin-top:3px' }));
        if (M.threadTip) t.appendChild(tip(`Open ${c.path.split(':')[0].replace(/^.*\//, '')} at line ${c.path.split(':')[1]}, Enter`, { x: 11 }));
        el.appendChild(t);
        return;
      }
      el.appendChild(row('flex:none;margin-top:' + (i ? 12 : 0) + 'px', [head]));
      el.appendChild(para([c.text], 'margin-top:2px'));
    });
    el.appendChild(commentBox('pr', r.state));
    return el;
  }
  // The part under the fixed one scrolls; each moment says where it stands.
  function scroller(body, at) {
    const clip = col('flex:1 1 0;min-height:0;overflow:hidden;position:relative');
    const inner = col(`flex:none;padding:0 16px 24px`);
    body.forEach(b => inner.appendChild(b));
    clip.appendChild(inner);
    // (A moment that is about a part further down stands with that part at the top; `end`, scrolled to
    // its end.)
    // `@name`, with the section named at the top and its room above it.
    if (at && at[0] === '@') setTimeout(() => { const a = inner.querySelector(`[data-anchor="${at.slice(1)}"]`); if (a) inner.style.transform = `translateY(${-(a.offsetTop - 14)}px)`; }, 0);
    else if (at === 'end') setTimeout(() => { const over = inner.offsetHeight - clip.clientHeight; if (over > 0) inner.style.transform = `translateY(${-over}px)`; }, 0);
    else if (at) setTimeout(() => { const a = inner.querySelector(`[data-anchor="${at}"]`); if (a) inner.style.transform = `translateY(${-(a.offsetTop + 6)}px)`; }, 0);
    return clip;
  }
  function prPanel(id) {
    const r = findRow(id), d = DETAIL[id];
    const el = col('flex:1 1 0;min-width:0;min-height:0;position:relative');
    el.appendChild(prHead(r, d));
    const parts = [checksPart(d), reviewPart(d), filesPart(d), section('Description'), markdown(d.text), talkPart(d.talk, r)];
    el.appendChild(scroller(parts, M.scroll));
    return el;
  }

  // ── an issue, beside the list ──
  // An issue's state as the moment has it: one closed in it is closed as not planned.
  const issueState = (id, r) => closedOf(id) ? 'not_planned' : r.state;
  function issuePanel(id) {
    const r = findRow(id), d = ISSUE[id], state = issueState(id, r);
    const el = col('flex:1 1 0;min-width:0;min-height:0;position:relative');
    const top = col('flex:none;padding:13px 16px 0;position:relative;z-index:3');
    // The same places as a pull request's: Work on at the start, Open on GitHub and Close at the end
    // (an issue has nothing to review).
    top.appendChild(topLine([button('Work on', 'W', { primary: true, tip: 'Start an agent on it, in a pane beside this one', slot: 'work' })],
      [button('Open on GitHub', '⇧O', { tip: 'Open the issue in the browser', slot: 'github' }), button('Close', 'Esc', { tip: 'Close the panel', slot: 'close' })]));
    top.appendChild(row('flex:none;margin-top:14px;height:26px;gap:8px', [txt(r.repo + ' #' + r.n, { size: SIZE.small, color: T.dim }), gap(), stateChip('issue', state)]));
    top.appendChild(h('div', 'margin:4px 0 0;font-size:16px;font-weight:700;line-height:23px;white-space:normal', null, [r.title]));
    top.appendChild(row('flex:none;margin-top:5px;gap:10px', [txt(d.by, { size: SIZE.small, weight: 700 }), txt('opened it on ' + d.on, { size: SIZE.small, color: T.dim })]));
    // Its values, in the app's order. Assignees is there on every issue ("No one"), with the one
    // button that puts you on it or takes you off it at its end.
    const values = col('flex:none;margin-top:12px;gap:2px');
    const value = (name, kids) => values.appendChild(row('flex:none;height:24px;gap:10px', [slot(name, 96, { size: SIZE.small }), row('flex:1 1 0;min-width:0;gap:6px', kids)]));
    const tags = []; d.labels.forEach(l => { tags.push(dot(LABEL[l])); tags.push(txt(l, { size: 13.5, style: ';margin-right:6px' })); });
    if (tags.length) value('Labels', tags);
    const mine = (d.assignees || '').split(', ').includes(YOU);
    value('Assignees', [txt(d.assignees || 'No one', { size: 13.5, color: d.assignees ? T.fg : T.dim }), gap(),
      button(mine ? 'Unassign me' : 'Assign yourself', 'A', { small: true, tip: mine ? 'Take yourself off it: it leaves My issues' : 'Put yourself on it: it comes to My issues', slot: 'assign' })]);
    if (d.milestone) value('Milestone', [txt(d.milestone, { size: 13.5 })]);
    if (!M.groups) value('Status', [txt(d.status, { size: 13.5 })]);
    top.appendChild(values);
    top.appendChild(sep('margin:14px -16px 0'));
    el.appendChild(top);
    // Its sub-issues and pull requests, and under them Create sub-issue: where there are none, the part
    // stands with the button alone.
    const near = col('flex:none;margin-top:14px;gap:2px');
    d.near.forEach(n => near.appendChild(row('flex:none;height:26px;gap:10px;cursor:pointer', [slot(n[0], 96, { size: SIZE.small }), n[1] === 'pr' ? prShape(n[2], 13) : issueShape(n[2], 13), slot('#' + n[3], 40), run(n[4], { size: 13.5 })])));
    near.appendChild(row('flex:none;margin-top:' + (d.near.length ? 6 : 0) + 'px', [button('Create sub-issue', '⇧N', { small: true, tip: 'Write an issue under this one', slot: 'sub-issue' })]));
    const talk = col('flex:none');
    talk.appendChild(section('Comments', d.talk.length));
    d.talk.forEach((c, i) => { talk.appendChild(row('flex:none;gap:8px;margin-top:' + (i ? 12 : 0) + 'px', [txt(c[0], { size: SIZE.small, weight: 700 }), txt(c[1], { size: SIZE.tiny, color: T.dim })])); talk.appendChild(para([c[2]], 'margin-top:2px')); });
    talk.appendChild(commentBox('issue', state));
    const described = section('Description');
    described.setAttribute('data-anchor', 'description');
    el.appendChild(scroller([near, described, markdown(d.text), talk], M.scroll));
    return el;
  }

  // ── the forms: in the panel's place, Cancel where Close is ──
  function formTop(title, sub, slotName) {
    const el = col('flex:none;padding:13px 16px 0;position:relative;z-index:3');
    el.appendChild(topLine([row(`flex:none;height:${SIZE.control}px`, [txt(title, { size: 15, weight: 700 })])], [button('Cancel', 'Esc', { slot: 'close', tip: 'Back to the pull request' })]));
    el.appendChild(row('flex:none;margin-top:6px;min-width:0', [run(sub, { size: 13.5, color: line(0.85) })]));
    return el;
  }
  function formRow(label, control, o) {
    o = o || {};
    return row(`flex:none;gap:10px;margin-top:${o.top || 12}px;align-items:${o.top_align ? 'flex-start' : 'center'}`,
      [h('span', `flex:none;width:${o.w || 64}px;font-size:13px;color:${T.dim};white-space:pre;${o.top_align ? 'margin-top:6px' : ''}`, null, [label]), control], { 'data-slot': o.slot || null });
  }
  // Review: what `gh pr review` does, the decision and the words.
  function reviewForm(id) {
    const r = findRow(id);
    const el = col('flex:1 1 0;min-width:0;min-height:0;position:relative');
    el.appendChild(formTop(`Review ${r.repo} #${r.n}`, r.title));
    const body = col('flex:none;padding:0 16px');
    body.appendChild(sep('margin:14px -16px 4px'));
    // (Set 003: the comments waiting in your review, and Discard review; on your own pull request GitHub
    // takes a comment alone, so the other two are dim and say why.)
    const n = M.pending;
    if (n) body.appendChild(row('flex:none;gap:9px;height:28px;margin-top:12px', [G.talk(T.fg), txt(String(n), { size: 13.5, weight: 700, color: T.accent }), txt(`pending comment${n > 1 ? 's' : ''} in your review`, { size: 13.5 }), gap(),
      button('Discard review', '⌘⌫', { small: true, faint: true, tip: 'Delete the review and its comments: nobody has seen them (it asks first)', slot: 'discard' })], { 'data-slot': 'pending' }));
    const ownWhy = 'You opened it: GitHub takes a comment alone';
    const own = M.own ? { dim: { Approve: ownWhy, 'Request changes': ownWhy }, show: { Approve: { x: 0 } } } : {};
    body.appendChild(row('flex:none;margin-top:12px', [segmented(['Comment', 'Approve', 'Request changes'], M.verdict || 'Approve', own)]));
    const text = M.formText || 'Read it twice. The flush on close covers the last rows.';
    body.appendChild(h('div', `flex:none;box-sizing:border-box;min-height:120px;margin-top:12px;padding:8px 10px;border-radius:7px;font-size:13.5px;line-height:21px;white-space:normal;cursor:text;background:${line(0.03)};box-shadow:inset 0 0 0 1px ${BM.ink(T.accent, 0.8)}`, null, [text, caret()]));
    const submitTip = n ? `Sends the review and its ${n} comment${n > 1 ? 's' : ''}: one notification` : `Same as: gh pr review ${r.n} -R ${r.repo} --approve`;
    body.appendChild(row('flex:none;margin-top:16px', [button('Submit review', '⌘Enter', { primary: true, style: ';height:32px', tip: submitTip, showTip: !M.own, slot: 'submit' })]));
    el.appendChild(body);
    return el;
  }
  // Work on: the agent, where it works, and what it is asked to do, picked from the state.
  function workForm(id) {
    const r = findRow(id), d = DETAIL[id];
    const own = r.author === YOU;
    const el = col('flex:1 1 0;min-width:0;min-height:0;position:relative');
    el.appendChild(formTop(`Work on ${r.repo} #${r.n}`, r.title));
    const body = col('flex:none;padding:0 16px');
    body.appendChild(sep('margin:14px -16px 2px'));
    body.appendChild(formRow('Agent', segmented(['Claude', 'Codex', 'Cursor'], 'Claude')));
    // This folder is the folder ghpen runs in: dim for a pull request of another repository. New worktree
    // works for any: Claude finds the repository beside this folder, or clones it there.
    const here = r.repo === FOLDER.repo;
    body.appendChild(formRow('Folder', segmented(['This folder', 'New worktree'], 'New worktree', {
      dim: here ? null : { 'This folder': `This folder holds ${FOLDER.repo}` },
      tips: { 'New worktree': here ? 'Claude makes a worktree of this folder' : `Claude finds ${r.repo} beside this folder, or clones it there, and makes the worktree` },
      show: here || !M.showFolder ? null : { 'This folder': { up: true }, 'New worktree': { w: 300, right: true } } })));
    body.appendChild(formRow('Pane', segmented(['Split right', 'New tab'], 'New tab')));
    // The task, picked from the state; every task is in its menu in every state, one that does not apply
    // dim with why.
    const failing = d.checks.failed > 0, conflicts = d.merge[0] === 'conflict', changes = d.review.decision[0] === 'changes';
    const TASKS = [
      ['Fix the failing checks', failing ? null : 'No check failed'],
      ['Resolve the conflicts', conflicts ? null : 'No conflicts'],
      ['Address the review comments', changes ? null : 'No changes requested'],
      ['Review it', own ? 'You opened this pull request' : null],
      ['Continue the work', null]];
    const picked = failing ? 0 : conflicts ? 1 : changes ? 2 : !own ? 3 : 4;
    const task = valueButton(TASKS[picked][0], { tip: 'What Claude is asked to do', focus: M.taskMenu, slot: 'task', w: Math.ceil(Math.max.apply(null, TASKS.map(t => tw(t[0], 13.5))) + 10 + 9 + 9 + 9 + 4) });
    if (M.taskMenu) task.appendChild(choiceMenu(TASKS, picked, { x: -74, w: 410 }));
    body.appendChild(formRow('Task', task));
    const words = h('div', `flex:1 1 0;min-width:0;box-sizing:border-box;height:64px;padding:8px 10px;border-radius:7px;font-size:13.5px;line-height:21px;white-space:normal;cursor:text;color:${T.dim};background:${line(0.03)};box-shadow:inset 0 0 0 1px ${line(0.24)}`, null,
      ['More for the agent, such as: push when the checks pass']);
    body.appendChild(formRow('Prompt', words, { top_align: true }));
    body.appendChild(row('flex:none;margin-top:18px;padding-left:74px', [button('Start Claude', '⌘Enter', { primary: true, style: ';height:32px', tip: 'Start Claude in a new tab, on ' + r.repo + ' #' + r.n, slot: 'submit' })]));
    // (Under Start, so that the rows above keep their places whoever wrote the pull request.)
    if (d.outside) body.appendChild(row('flex:none;margin-top:12px;padding-left:74px;gap:8px;align-items:flex-start', [G.person(T.dim, 12), h('div', `flex:1 1 0;min-width:0;font-size:12.5px;line-height:17px;color:${T.dim};white-space:normal`, null, [`Written by someone outside ${r.repo.split('/')[0]} (first-time contributor)`])]));
    el.appendChild(body);
    return el;
  }

  // New issue: the repository, its template, the title, the words and whether it is yours; Create sends
  // it once. Opened from an issue's Create sub-issue it says its parent first, and the repository is the
  // parent's.
  const REPOS = ['acme/api', 'acme/web', 'acme/docs', 'acme/infra', 'acme/cli', 'bateri/ghpen'];
  const TEMPLATES = ['Blank issue', 'Bug report', 'Feature request'];
  const valueW = words => Math.ceil(Math.max.apply(null, words.map(w => tw(w, 13.5))) + 10 + 9 + 9 + 9 + 4);
  function checkbox(on) {
    return h('span', `flex:none;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:16px;height:16px;border-radius:4px;` +
      (on ? `background:${T.accent}` : `box-shadow:inset 0 0 0 1px ${line(0.4)}`), null, on ? [icon(12, [Object.assign({ d: 'M2.6 6.3l2.2 2.2 4.6-5' }, stroke(T.bg, 1.7))])] : []);
  }
  function newIssueForm(parentId) {
    const parent = parentId ? findRow(parentId) : null;
    const LW = 96;
    const el = col('flex:1 1 0;min-width:0;min-height:0;position:relative');
    const top = col('flex:none;padding:13px 16px 0;position:relative;z-index:3');
    top.appendChild(topLine([row(`flex:none;height:${SIZE.control}px`, [txt('New issue', { size: 15, weight: 700 })])],
      [button('Cancel', 'Esc', { slot: 'close', tip: 'Close the form; what you wrote is kept' })]));
    el.appendChild(top);
    const body = col('flex:none;padding:0 16px');
    body.appendChild(sep('margin:14px -16px 2px'));
    if (parent) body.appendChild(formRow('Parent', row('flex:1 1 0;min-width:0;gap:8px;height:28px', [issueShape(parent.state, 13), txt('#' + parent.n, { size: 13.5, color: T.dim }), run(parent.title, { size: 13.5 })]), { w: LW, slot: 'form-parent' }));
    // (The parent's repository is the sub-issue's: words where the menu would be, in the same place.)
    body.appendChild(formRow('Repository', parent ? row(`flex:none;height:${SIZE.control}px`, [txt(parent.repo, { size: 13.5 })], { title: 'A sub-issue is in its parent’s repository' })
      : valueButton('acme/api', { w: valueW(REPOS), tip: 'The repository of the folder ghpen runs in; any you have seen in the lists, or type owner/name', slot: 'form-repo' }), { w: LW }));
    body.appendChild(formRow('Template', valueButton(parent ? 'Blank issue' : 'Bug report', { w: valueW(TEMPLATES), tip: 'The repository’s issue templates: one fills the title and the words', slot: 'form-template' }), { w: LW }));
    const title = parent ? 'Set the limit headers in the edge rule' : 'Send Retry-After on 503 during a deploy';
    body.appendChild(formRow('Title', field({ text: title, focus: true, style: 'flex:1 1 0;min-width:0', slot: 'form-title' }), { w: LW }));
    const words = parent
      ? 'The CDN strips the `X-RateLimit-*` headers from a 304. Set them in the edge rule too (lena, on #224).'
      : '### What happens\nA deploy’s 503 has no `Retry-After`.\n\n### What should happen\nThe header, as on a 429.\n\n### Steps\n1. Start a deploy\n2. Call `GET /v1/usage` until a 503';
    body.appendChild(formRow('Description', h('div', `flex:1 1 0;min-width:0;box-sizing:border-box;height:${parent ? 120 : 220}px;overflow:hidden;padding:7px 10px;border-radius:7px;font-size:13px;line-height:20px;white-space:pre-wrap;cursor:text;color:${line(0.9)};background:${line(0.03)};box-shadow:inset 0 0 0 1px ${line(0.24)}`, null, [words]), { w: LW, top_align: true, slot: 'form-words' }));
    body.appendChild(row(`flex:none;margin-top:14px;padding-left:${LW + 10}px;gap:9px;cursor:pointer`, [checkbox(true), txt('Assign yourself', { size: 13.5 })], { title: 'My issues shows the issues assigned to you; ghpen remembers this choice', 'data-slot': 'form-assign' }));
    const repo = parent ? parent.repo : 'acme/api';
    body.appendChild(row(`flex:none;margin-top:18px;padding-left:${LW + 10}px`, [button('Create', '⌘Enter', { primary: true, style: ';height:32px', tip: 'Create the issue in ' + repo, slot: 'submit' })]));
    el.appendChild(body);
    return el;
  }

  // ── a file's diff, over the whole page ──
  function diffView(g, at) {
    const id = M.at, r = findRow(id), d = DETAIL[id];
    const f = d.files[at];
    const first = at === 0, last = at === d.files.length - 1;
    const el = col('flex:1 1 0;min-height:0');
    const top = col('flex:none;padding:13px 16px 0;position:relative;z-index:3');
    top.appendChild(topLine([
      button('Back', 'Esc', { tip: 'Back to the pull request', slot: 'back' }),
      row('flex:none;gap:0;margin-left:8px', [txt(f[0], { size: 13.5, color: T.dim }), txt(f[1], { size: 13.5, weight: 700 })]),
      row('flex:none;gap:8px;margin-left:10px', [txt('+' + f[2], { size: SIZE.small, color: T.success }), txt('−' + f[3], { size: SIZE.small, color: T.error })])
    ], [
      button('Previous file', 'P', { dim: first, tip: first ? 'This is the first file' : 'The file before', showTip: first, tipAt: { right: true }, slot: 'prev' }),
      button('Next file', 'N', { dim: last, tip: last ? 'This is the last file' : 'The file after', slot: 'next' }),
      button('Open on GitHub', '⇧O', { tip: 'Open this file’s diff in the browser', slot: 'github' })
    ]));
    top.appendChild(row('flex:none;margin-top:8px;gap:8px;min-width:0', [txt(r.repo + ' #' + r.n, { size: SIZE.tiny, color: T.dim }), run(r.title, { size: SIZE.tiny, color: T.dim })]));
    top.appendChild(sep('margin:10px -16px 0'));
    el.appendChild(top);
    if (f[2] + f[3] > 2000) {
      // A file too large: one sentence where the diff would be; Open on GitHub is in the top line.
      el.appendChild(row('flex:1 1 0;justify-content:center', [txt('This diff is too large to show here', { size: 14, color: T.dim })]));
      return el;
    }
    const bodyEl = col(`flex:1 1 0;min-height:0;overflow:hidden;font-size:13px;line-height:20px`);
    linesOf(id, at).forEach(l => {
      if (l[0] === '@') { bodyEl.appendChild(row(`flex:none;height:26px;margin-top:${bodyEl.childNodes.length ? 6 : 0}px;padding-left:${16 + 40 + 40 + 24}px;background:${line(0.05)};color:${T.dim};white-space:pre`, [l[1]])); return; }
      const add = l[0] === '+', del = l[0] === '-';
      bodyEl.appendChild(row(`flex:none;height:20px;white-space:pre;background:${add ? BM.ink(T.success, 0.12) : del ? BM.ink(T.error, 0.12) : 'transparent'}`, [
        slot(l[1] == null ? '' : String(l[1]), 40, { right: true, size: 12, color: line(0.4), style: ';margin-left:16px' }),
        slot(l[2] == null ? '' : String(l[2]), 40, { right: true, size: 12, color: line(0.4) }),
        h('span', `flex:none;width:24px;text-align:center;color:${add ? T.success : del ? T.error : T.dim}`, null, [add ? '+' : del ? '−' : ' ']),
        h('span', `flex:1 1 0;min-width:0;overflow:hidden;color:${line(0.9)}`, null, [l[3]])]));
    });
    el.appendChild(bodyEl);
    return el;
  }

  // ── review in the diff (set 003): the proposal ──
  // The diff over the whole page as today, with the files of the pull request in a column at its left,
  // the conversations under their lines, the field of a comment under the lines it is on, and one column
  // or two sides. The top line is the pull request's (Back, how many comments wait in your review (GitHub's
  // "pending"), the view, Open on GitHub); the line under it is the file's (its path, Viewed, Previous and Next file).
  // Review is the panel's alone (one button, one place): V goes to its form from here, on the line of keys. Below `beside` the file column is not there and P and N go between the files; two sides need
  // `SIDE_LEAST` for each, else one column, the choice dim with its reason.
  const FILE_COL = 248;
  // The least a side holds: its number, its mark and about 45 columns of code.
  const SIDE_LEAST = 400;
  const NUM = 40, SIGN = 20, BAR = 3, PLUS = 18;
  const HATCH = `repeating-linear-gradient(-45deg, ${line(0.1)} 0 1px, transparent 1px 7px)`;
  // (The words of the comments waiting have a place as wide as their longest, so that a count does not
  // move a neighbour; with none waiting the place is empty.)
  const pendingW = () => Math.ceil(tw('99 pending comments', SIZE.small));
  // (GitHub's word, as on each comment that waits: "Pending".)
  function pendingWords(n, slotName) {
    const words = n ? [txt(String(n), { size: SIZE.small, weight: 700, color: T.accent }), txt(` pending comment${n > 1 ? 's' : ''}`, { size: SIZE.small, color: line(0.85) })] : [];
    return row(`flex:none;width:${pendingW()}px;justify-content:flex-end`, words, { 'data-slot': slotName || 'pending', title: n ? 'They wait in your review until you submit it: Review, V' : null });
  }
  const canSplit = g => !g.narrow && (g.W - FILE_COL) / 2 >= SIDE_LEAST;
  const isNew = (id, at) => FILE_STATE[id] && FILE_STATE[id].status[at] === 'added';
  const threadsOf = (id, rv) => (THREADS[id + ':' + rv.file] || []).concat(rv.added ? [ADDED] : []);
  function chip(words, c) {
    return row(`flex:none;box-sizing:border-box;height:20px;padding:0 7px;border-radius:10px;background:${BM.ink(c, 0.13)};box-shadow:inset 0 0 0 1px ${BM.ink(c, 0.45)}`, [txt(words, { size: SIZE.tiny, color: c })]);
  }
  function rvTop(g, id) {
    const r = findRow(id), rv = M.rv, split = canSplit(g);
    const tips = { Unified: 'One column: what was taken away over what was added', Split: 'Two sides: the file before at the left, after at the right' };
    if (rv.tip === 'one-side') tips.Split = DETAIL[id].files[rv.file][1] + ' is new: it has one side';
    const dim = split ? null : { Split: 'The pane is too narrow for two sides' };
    const show = rv.tip ? { Split: { right: true } } : null;
    const seg = row('flex:none;position:relative', [segmented(['Unified', 'Split'], split && rv.mode === 'split' ? 'Split' : 'Unified', { dim, tips, show })], { 'data-slot': 'view' });
    const el = col('flex:none;padding:13px 16px 0;position:relative;z-index:4');
    const n = rv.pending;
    el.appendChild(topLine([
      button('Back', 'Esc', { tip: 'Back to the pull request', slot: 'back' }),
      row('flex:1 1 0;min-width:0;gap:8px;margin-left:8px', [txt(r.repo + ' #' + r.n, { size: SIZE.small, color: T.dim }), run(r.title, { size: SIZE.small })])
    ], [pendingWords(n), h('span', 'flex:none;width:6px'), seg,
      button('Open on GitHub', '⇧O', { tip: 'Open this file’s diff in the browser', slot: 'github' })]));
    el.appendChild(sep('margin:13px -16px 0'));
    return el;
  }
  // The files of the pull request, the open one lit: a press opens one. A tick says you marked it viewed
  // (Viewed in the file's line marks it: one button, one place; GitHub keeps it for you).
  function fileColumn(id, at) {
    const d = DETAIL[id], fs = FILE_STATE[id];
    const seen = fs.viewed.filter(Boolean).length;
    const el = col(`flex:none;box-sizing:border-box;width:${FILE_COL}px;padding:12px 10px 0 12px;box-shadow:inset -1px 0 0 ${line(0.16)}`, null, { 'data-slot': 'files' });
    el.appendChild(row('flex:none;gap:8px;height:22px;padding:0 6px', [caps('Files'), txt(String(d.files.length), { size: SIZE.tiny, color: T.dim }), gap(),
      txt(`${seen} / ${d.files.length} viewed`, { size: SIZE.tiny, color: T.dim })], { 'data-slot': 'viewed-count' }));
    d.files.forEach((f, i) => {
      const on = i === at;
      el.appendChild(row(`flex:none;box-sizing:border-box;height:30px;margin-top:${i ? 2 : 6}px;padding:0 6px;gap:8px;border-radius:6px;cursor:pointer;` + (on ? `background:${line(0.11)}` : ''), [
        h('span', 'flex:none;display:inline-flex;width:14px;justify-content:center', null, fs.viewed[i] ? [G.pass(T.success, 13)] : []),
        txt(f[1], { size: 13.5, weight: on ? 700 : 400, color: fs.viewed[i] && !on ? T.dim : T.fg }),
        run(f[0], { size: SIZE.tiny, color: T.dim }),
        fs.talk[i] ? row('flex:none;gap:3px', [G.talk(T.dim, 11), txt(String(fs.talk[i]), { size: SIZE.tiny, color: T.dim })]) : null,
        txt('+' + f[2], { size: SIZE.tiny, color: T.success }), f[3] ? txt('−' + f[3], { size: SIZE.tiny, color: T.error }) : null
      ], { title: `Open ${f[1]}` + (fs.viewed[i] ? ': you marked it viewed' : '') }));
    });
    return el;
  }
  // The file's line: where it is and what it is, then Viewed and the steps between the files.
  function fileHead(id, at) {
    const d = DETAIL[id], f = d.files[at], fs = FILE_STATE[id];
    const first = at === 0, last = at === d.files.length - 1;
    const tag = { added: ['New file', T.success], removed: ['Deleted', T.error] }[fs.status[at]];
    return row('flex:none;box-sizing:border-box;height:46px;padding:0 16px;gap:8px;position:relative;z-index:3', [
      row('flex:none;gap:0', [txt(f[0], { size: 13.5, color: T.dim }), txt(f[1], { size: 13.5, weight: 700 })]),
      txt('+' + f[2], { size: SIZE.small, color: T.success, style: ';margin-left:4px' }), txt('−' + f[3], { size: SIZE.small, color: T.error }),
      tag ? chip(tag[0], tag[1]) : null, gap(),
      button('Viewed', '⇧V', { lead: checkbox(fs.viewed[at]), tip: fs.viewed[at] ? 'Mark it not viewed' : 'Mark it viewed: it is ticked in the column, on GitHub too', slot: 'viewed' }),
      button('Previous file', 'P', { dim: first, tip: first ? 'This is the first file' : 'The file before', slot: 'prev' }),
      button('Next file', 'N', { dim: last, tip: last ? 'This is the last file' : 'The file after', slot: 'next' })
    ]);
  }
  // The place of +: the pointer over a line shows it (a gutter column's hover marker).
  function plusCell(on) {
    return h('span', `flex:none;display:inline-flex;align-items:center;justify-content:center;width:${PLUS}px;height:20px`, null,
      on ? [h('span', `display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:4px;background:${T.accent};color:${T.bg};font-size:14px;line-height:16px;font-weight:700`, null, ['+'])] : []);
  }
  // The words of a line; a line longer than the room fades where it is cut (the kit has no such fade yet).
  function codeText(words, width) {
    const long = width && tw(words, 13) > width;
    return h('span', `flex:1 1 0;min-width:0;overflow:hidden;color:${line(0.9)}` + (long ? `;-webkit-mask-image:${BM.FADE};mask-image:${BM.FADE}` : ''), null, [words]);
  }
  const markOf = (add, del) => h('span', `flex:none;width:${SIGN}px;text-align:center;color:${add ? T.success : del ? T.error : T.dim}`, null, [add ? '+' : del ? '−' : ' ']);
  const numOf = n => slot(n == null ? '' : String(n), NUM, { right: true, size: 12, color: line(0.4) });
  function groundOf(add, del, sel, lit) {
    const base = sel ? BM.ink(T.accent, 0.26) : add ? BM.ink(T.success, 0.12) : del ? BM.ink(T.error, 0.12) : 'transparent';
    return `background:${base}` + (lit && !sel ? `;box-shadow:inset 0 0 0 999px ${line(0.07)}` : '');
  }
  // A conversation under its line: what was said, yours that wait in your review marked Pending (and
  // yours to take out), then Reply and Resolve conversation. A resolved one is one line until it is shown.
  // ⇧C takes the keyboard to the next one (framed): there Enter replies (or shows a resolved one), ⇧R
  // resolves it, ⌫ takes your pending comment out, Esc goes back to the code.
  // The reply: while it is empty and the keyboard is not in it, a box of one line with its hint in the
  // middle (the page draws it: pressing it is Enter's Reply). Written in, it is the field of a comment
  // (6 / 10 inside, three lines' room, the words from its top). Reply and Resolve stand at its top in
  // both, so neither moves as it opens.
  function threadBox(t, focused, reply) {
    const frame = `flex:none;box-sizing:border-box;width:100%;max-width:760px;border-radius:8px;`;
    if (t.resolved) return row(frame + `height:30px;margin:5px 0;padding:0 6px 0 10px;gap:9px;cursor:pointer;background:${line(0.04)};box-shadow:inset 0 0 0 1px ${line(0.13)}`,
      [G.pass(T.dim), txt('Resolved', { size: SIZE.small, color: T.dim }), txt(t.who, { size: SIZE.small, weight: 700, color: line(0.7) }), run(t.text, { size: SIZE.small, color: T.dim }),
        button('Show', null, { small: true, faint: true, tip: 'Show the conversation' })], { title: 'A resolved conversation' });
    const box = col(frame + `margin:6px 0 8px;padding:10px 12px 12px;background:var(--bt-band);box-shadow:inset 0 0 0 ${focused ? '1.5px ' + BM.ink(T.accent, 0.85) : '1px ' + line(0.2)}`, null, { 'data-slot': 'thread' });
    if (t.from) box.appendChild(txt(`Lines ${t.from} to ${t.line}`, { size: SIZE.tiny, color: T.dim, style: ';margin-bottom:6px' }));
    t.items.forEach((c, i) => {
      const pending = c[3] === 'pending';
      box.appendChild(row(`flex:none;gap:8px;margin-top:${i ? 12 : 0}px`, [txt(c[0], { size: SIZE.small, weight: 700 }), txt(c[1], { size: SIZE.tiny, color: T.dim }),
        pending ? chip('Pending', T.warning) : null, gap(),
        pending ? button('Delete', '⌫', { small: true, faint: true, tip: 'Take it out of your review (it asks first)' }) : null]));
      box.appendChild(para([c[2]], 'margin-top:3px'));
    });
    // (A comment that is all yours and waiting is not a conversation on GitHub yet: nothing to answer.)
    if (!t.items.every(c => c[3] === 'pending')) {
      const open = reply != null;
      const area = open
        ? h('div', `flex:1 1 0;min-width:0;box-sizing:border-box;min-height:63px;padding:6px 10px;border-radius:7px;font-size:13.5px;line-height:21px;white-space:normal;cursor:text;background:${line(0.03)};box-shadow:inset 0 0 0 1px ${BM.ink(T.accent, 0.8)}`, null, [reply, caret()])
        : field({ hint: 'Reply', style: 'flex:1 1 0;min-width:0' });
      const r = row('flex:none;gap:10px;margin-top:12px', [area,
        button('Reply', '⌘Enter', { faint: !open || reply === '', tip: 'It waits in your review until you submit it' }),
        button('Resolve conversation', '⇧R', { tip: 'Resolves it now; your reply goes when you submit your review' })]);
      r.style.alignItems = 'flex-start';
      box.appendChild(r);
    }
    return box;
  }
  // The field of a comment, under the last line it is on.
  function fieldBox(f) {
    const box = col(`flex:none;box-sizing:border-box;width:100%;max-width:760px;margin:6px 0 8px;padding:10px 12px 12px;border-radius:8px;background:var(--bt-band);box-shadow:inset 0 0 0 1px ${line(0.2)}`, null, { 'data-slot': 'line-field' });
    box.appendChild(txt(f.from ? `Comment on lines ${f.from} to ${f.line}` : `Comment on line ${f.line}`, { size: SIZE.tiny, color: T.dim }));
    box.appendChild(h('div', `flex:none;box-sizing:border-box;min-height:63px;margin-top:6px;padding:6px 10px;border-radius:7px;font-size:13.5px;line-height:21px;white-space:normal;cursor:text;background:${line(0.03)};box-shadow:inset 0 0 0 1px ${BM.ink(T.accent, 0.8)}`, null, [f.text, caret()]));
    box.appendChild(row('flex:none;gap:10px;margin-top:10px', [gap(), button('Cancel', 'Esc', { tip: 'Put the words away' }),
      button('Add review comment', '⌘Enter', { primary: true, tip: 'It waits in your review until you submit it', showTip: true, tipAt: { right: true, up: true }, slot: 'add-comment' })]));
    return box;
  }
  // One column: both numbers (a new file has its own alone), the mark, the words; what is under a line
  // after it.
  function unifiedBody(id, rv, W) {
    const lines = linesOf(id, rv.file), threads = threadsOf(id, rv), one = isNew(id, rv.file);
    const indent = BAR + PLUS + (one ? NUM : 2 * NUM) + SIGN;
    const codeW = W - indent - 16;
    const el = col('flex:1 1 0;min-height:0;overflow:hidden;font-size:13px;line-height:20px');
    lines.slice(rv.skip || 0).forEach((l, i) => {
      if (l[0] === '@') { el.appendChild(row(`flex:none;height:26px;margin-top:${i ? 6 : 0}px;padding-left:${indent}px;background:${line(0.05)};color:${T.dim};white-space:pre`, [l[1]])); return; }
      const add = l[0] === '+', del = l[0] === '-', n = l[2];
      const sel = rv.sel && n != null && n >= rv.sel[0] && n <= rv.sel[1];
      const r = row(`flex:none;height:20px;white-space:pre;position:relative;` + groundOf(add, del, sel, rv.caret != null && n === rv.caret), [
        h('span', `flex:none;width:${BAR}px;height:20px;background:${add ? T.success : del ? T.error : 'transparent'}`),
        plusCell(rv.hover != null && n === rv.hover), one ? null : numOf(l[1]), numOf(l[2]), markOf(add, del), codeText(l[3], codeW)]);
      if (rv.hover != null && n === rv.hover) r.appendChild(tip(`Comment on line ${n}; select lines first for several`, { x: BAR + 2 }));
      el.appendChild(r);
      if (n == null) return;
      const zone = kid => el.appendChild(row(`flex:none;padding:0 16px 0 ${indent}px`, [kid]));
      threads.filter(t => t.line === n).forEach(t => zone(threadBox(t, rv.focus === n && !t.resolved, rv.focus === n ? rv.reply : null)));
      if (rv.field && rv.field.line === n) zone(fieldBox(rv.field));
    });
    return el;
  }
  // Two sides: the lines taken away at the left, those added at the right, a run of each in pairs; the
  // side that has fewer lines is hatched where it has none. What is under a line of one side stands under
  // it, the other side kept empty as tall.
  function splitBody(id, rv, W) {
    const lines = linesOf(id, rv.file), threads = threadsOf(id, rv);
    const half = Math.floor((W - 1) / 2), indent = BAR + PLUS + NUM + SIGN, codeW = half - indent - 8;
    const rows = [];
    for (let i = 0; i < lines.length;) {
      const l = lines[i];
      if (l[0] === '@') { rows.push({ head: l[1] }); i++; continue; }
      if (l[0] === ' ') { rows.push({ L: l, R: l }); i++; continue; }
      const dels = [], adds = [];
      while (i < lines.length && lines[i][0] === '-') dels.push(lines[i++]);
      while (i < lines.length && lines[i][0] === '+') adds.push(lines[i++]);
      for (let k = 0; k < Math.max(dels.length, adds.length); k++) rows.push({ L: dels[k] || null, R: adds[k] || null });
    }
    const side = (l, which) => {
      if (!l) return h('div', `flex:none;width:${half}px;height:20px;background:${HATCH}`);
      const add = which === 'R' && l[0] === '+', del = which === 'L' && l[0] === '-', n = which === 'L' ? l[1] : l[2];
      const sel = which === 'R' && rv.sel && n >= rv.sel[0] && n <= rv.sel[1];
      return row(`flex:none;box-sizing:border-box;width:${half}px;height:20px;white-space:pre;` + groundOf(add, del, sel, which === 'R' && n === rv.caret), [
        h('span', `flex:none;width:${BAR}px;height:20px;background:${add ? T.success : del ? T.error : 'transparent'}`),
        plusCell(false), numOf(n), markOf(add, del), codeText(l[3], codeW)]);
    };
    const rule = () => h('div', `flex:none;width:1px;background:${line(0.16)}`);
    const el = col('flex:1 1 0;min-height:0;overflow:hidden;font-size:13px;line-height:20px');
    rows.slice(rv.skip || 0).forEach((p, i) => {
      if (p.head) { el.appendChild(row(`flex:none;height:26px;margin-top:${i ? 6 : 0}px;padding-left:${indent}px;background:${line(0.05)};color:${T.dim};white-space:pre`, [p.head])); return; }
      el.appendChild(row('flex:none;align-items:stretch', [side(p.L, 'L'), rule(), side(p.R, 'R')]));
      const n = p.R && p.R[2];
      if (n == null) return;
      const zone = kid => el.appendChild(row('flex:none;align-items:stretch', [h('div', `flex:none;width:${half}px;background:${line(0.025)}`), rule(),
        row(`flex:none;box-sizing:border-box;width:${half}px;padding:0 12px 0 ${indent}px`, [kid])]));
      threads.filter(t => t.line === n).forEach(t => zone(threadBox(t)));
      if (rv.field && rv.field.line === n) zone(fieldBox(rv.field));
    });
    return el;
  }
  function rvView(g) {
    const id = M.at, rv = M.rv;
    const el = col('flex:1 1 0;min-height:0');
    el.appendChild(rvTop(g, id));
    const body = row('flex:1 1 0;min-height:0;align-items:stretch');
    const colW = g.narrow ? 0 : FILE_COL;
    if (colW) body.appendChild(fileColumn(id, rv.file));
    const right = col('flex:1 1 0;min-width:0;min-height:0');
    right.appendChild(fileHead(id, rv.file));
    right.appendChild(sep(''));
    const two = rv.mode === 'split' && canSplit(g) && !isNew(id, rv.file);
    right.appendChild(two ? splitBody(id, rv, g.W - colW) : unifiedBody(id, rv, g.W - colW));
    body.appendChild(right);
    el.appendChild(body);
    return el;
  }
  // The keys of the diff: a key a button shows (Esc, P, N, ⇧V, V, ⇧O) is not repeated.
  function rvFoot(g) {
    const rv = M.rv;
    if (rv.field || rv.reply != null) return [['Tab', 'to the buttons'], ['⌘R', 'refresh']];
    if (rv.focus) return [['Enter', 'reply'], ['⇧C', 'next conversation'], ['Esc', 'back to the code'], ['V', 'review'], ['⌘R', 'refresh']];
    const can = canSplit(g), two = can && rv.mode === 'split';
    return [[['↑', '↓'], 'line'], [['⇧↑', '⇧↓'], 'lines'], ['Enter', 'comment'], ['⇧C', 'next conversation'], can ? ['S', two ? 'one column' : 'two sides'] : null,
      ['V', 'review'], ['Space', 'page down'], ['⌘R', 'refresh']].filter(Boolean);
  }

  // ── the line of keys: the keys of where you are; a key a button on the page shows is not repeated ──
  const capW = c => Math.max(18, 10 + tw(c, 11.5));
  const footW = items => items.reduce((n, k) => n + 16 + capsOf(k[0]).reduce((m, c) => m + capW(c) + 3, -3) + 6 + tw(k[1], SIZE.tiny), 0);
  function foot(items, o) {
    o = o || {};
    const el = row(`flex:none;box-sizing:border-box;height:${SIZE.foot}px;padding:0 12px;gap:16px;overflow:hidden;background:var(--bt-band);box-shadow:inset 0 1px 0 ${line(0.12)}`, null, { 'data-slot': 'foot' });
    items.forEach(k => el.appendChild(row('flex:none;gap:6px', [keys(k[0]), txt(k[1], { size: SIZE.tiny, color: T.dim })])));
    el.appendChild(gap());
    if (!o.tight && !o.bare) el.appendChild(row('flex:none;gap:6px', [keys('⌘K'), txt('commands', { size: SIZE.tiny, color: T.dim })]));
    if (!o.bare) el.appendChild(row('flex:none;gap:6px', [keys('?'), txt('keys', { size: SIZE.tiny, color: T.dim })]));
    return el;
  }

  // ── the cards over the page: the keys (?), the other lists (More) ──
  function veil() { return h('div', `position:absolute;inset:0;z-index:40;background:${BM.ink(T.bg, 0.55)}`); }
  function keysCard(W, H) {
    // The app's card (help.lua, commands.lua): every command with its keys, in its groups; one line for a
    // set of keys that several commands share. The lines this set adds or changes are tinted here, to be
    // found: the app draws them as the others.
    const N = 'new';
    const SETS = [
      ['Move', [[['↓', 'J'], 'Next pull request'], [['↑', 'K'], 'Previous pull request'], [['Home'], 'First pull request'], [['End'], 'Last pull request'], [['←'], 'Close the group'], [['→'], 'Open the group']]],
      ['Pull request', [[['Enter', 'O'], 'Open'], [['⇧', 'O'], 'Open on GitHub'],
        [['X'], 'Close issue, close pull request, reopen', N], [['M'], 'Merge pull request', N], [['R'], 'Ready for review', N],
        [['A'], 'Assign yourself, unassign me', N], [['⇧', 'N'], 'Create sub-issue', N],
        [['⇧', 'L'], 'Open the log on GitHub'], [['⇧', '⌘', '↓'], 'Open a sub-issue or a pull request of the issue'], [['⇧', 'C'], 'Go to the unresolved conversations', N],
        [['D'], 'Show the diff, from the first file'], [['E'], 'Show the lines of a failed check, one after the other'], [['V'], 'Review the pull request'],
        [['⌘', 'Enter'], 'Send the review, start the agent, send the comment, search GitHub for the words, create the issue', N],
        [['W'], 'Work on it with an agent'], [['⇧', 'W'], 'Go to the agent'], [['⇧', 'M'], 'Leave a comment']]],
      ['Diff', [[['P'], 'Previous file'], [['N'], 'Next file']]],
      ['Inbox', [[['U'], 'Mark as read'], [['⇧', 'U'], 'Mark all as read', N], [['Y'], 'Done', N]]],
      ['Copy', [[['⇧', '⌘', 'I'], 'Copy the reference'], [['⇧', '⌘', 'B'], 'Copy the branch name'], [[], 'Copy the checkout command'], [['⇧', '⌘', 'L'], 'Copy the link']]],
      ['Everywhere', [[['C'], 'New issue', N], [['G'], 'Go to a list'], [['1'], 'Show my pull requests'], [['2'], 'Show the reviews'], [['3'], 'Show the inbox'], [['4'], 'Show my issues'],
        [['/'], 'Filter the list'], [['⌘', 'R'], 'Ask GitHub again'], [['⇧', '⌘', 'C'], 'Copy gh auth login'], [['⌘', 'K'], 'Find a command'], [['?'], 'Show the keys'],
        [[], 'Open cli.github.com'], [[], 'Sign in, in a new pane'], [['Esc'], 'Go back, close or cancel']]]
    ];
    const set = s => {
      const c = col('flex:none;gap:7px;margin-bottom:18px');
      c.appendChild(caps(s[0]));
      s[1].forEach(k => {
        const capsEl = row('flex:none;gap:3px;min-height:22px', k[0].length ? k[0].map(x => keycap(x)) : [txt('palette', { size: 11.5, color: T.dim })]);
        c.appendChild(row(`align-items:flex-start;gap:8px;min-height:22px;flex:none;` + (k[2] ? `margin:0 -6px;padding:0 6px;border-radius:5px;background:${BM.ink(T.accent, 0.16)}` : ''),
          [capsEl, h('span', `flex:1 1 0;min-width:0;font-size:13px;line-height:22px;color:${line(0.9)};white-space:normal`, null, [k[1]])]));
      });
      return c;
    };
    const width = Math.min(1040, W - 32), inner = width - 36, half = Math.floor((inner - 28) / 2);
    const card = col(`position:absolute;left:50%;top:28px;z-index:41;transform:translateX(-50%);box-sizing:border-box;width:${width}px;max-height:${H - 40}px;overflow:hidden;padding:16px 18px 0;border-radius:12px;background:var(--bt-band);box-shadow:inset 0 0 0 1px ${line(0.24)},0 18px 50px ${SHADOW(0.35)}`);
    card.appendChild(row('flex:none;gap:8px;margin-bottom:16px', [txt('Keys', { size: 15, weight: 700 }), gap(), button('Close', 'Esc')]));
    // The groups shared between two columns by how many lines they have, as help.lua does.
    const total = SETS.reduce((n, s) => n + s[1].length + 2, 0);
    const left = col(`flex:none;width:${half}px`), right = col(`flex:none;width:${inner - 28 - half}px`);
    let held = 0;
    SETS.forEach(s => { const count = s[1].length + 2; (held + count / 2 <= total / 2 ? left : right).appendChild(set(s)); held += count; });
    const clip = col('flex:0 1 auto;min-height:0;overflow:hidden;position:relative');
    const columns_ = row(`flex:none;align-items:flex-start;gap:28px;width:${inner}px`, [left, right]);
    clip.appendChild(columns_);
    // (The card scrolls where it is taller than the page; `keys-end` shows it scrolled to its end.)
    if (M.keysEnd) setTimeout(() => { const over = columns_.offsetHeight - clip.clientHeight; if (over > 0) columns_.style.transform = `translateY(${-over}px)`; }, 0);
    card.appendChild(clip);
    return card;
  }
  // The dialog of Merge pull request (the kit's `u:dialog`): its title, what it merges, and the methods
  // the repository allows in GitHub's words, the repository's own first choice the primary; Esc gives up.
  // The kit's dialog draws its actions on one line at its end, 420 wide unless the page says.
  function mergeDialog(W, H) {
    const r = findRow(M.at), d = DETAIL[M.at];
    const acts = [['Create a merge commit'], ['Squash and merge', null, true], ['Rebase and merge'], ['Cancel', 'Esc']];
    const need = Math.ceil(40 + acts.reduce((n, a) => n + buttonW(a[0], a[1], { primary: a[2] }), 0) + 8 * (acts.length - 1));
    const width = Math.min(Math.max(420, need), W - 32);
    const top = Math.max(Math.min(H * 0.18, 140), 16);
    const card = col(`position:absolute;left:50%;top:${top}px;z-index:41;transform:translateX(-50%);box-sizing:border-box;width:${width}px;padding:20px;gap:12px;border-radius:12px;background:var(--bt-band);box-shadow:inset 0 0 0 1px ${line(0.24)},0 18px 50px ${SHADOW(0.35)}`, null, { 'data-slot': 'dialog', 'data-need': need });
    card.appendChild(h('div', `font-size:14px;font-weight:700;line-height:20px;white-space:normal;color:${T.fg}`, null, [`Merge #${r.n} into ${d.base}?`]));
    card.appendChild(h('div', `font-size:13.5px;line-height:20px;white-space:pre-wrap;color:${T.dim}`, null, [`${r.title}\n${d.head} → ${d.base}`]));
    card.appendChild(row('flex:none;justify-content:flex-end;gap:8px;padding-top:4px', acts.map(a => button(a[0], a[1] || null, { primary: a[2], tip: a[1] ? 'Do not merge it' : a[0] + ' into ' + d.base }))));
    return card;
  }
  function moreCard() {
    // Under More, where it opens.
    const x = SIZE.pad + TABS.reduce((sum, t) => sum + Math.ceil(tabW(t)) + 2, 0);
    const card = col(`position:absolute;left:${x}px;top:46px;z-index:41;box-sizing:border-box;width:440px;overflow:hidden;border-radius:12px;background:var(--bt-band);box-shadow:inset 0 0 0 1px ${line(0.24)},0 18px 50px ${SHADOW(0.35)}`);
    card.appendChild(row('flex:none;padding:12px 12px 10px', [field({ hint: 'Go to a list, or type to search GitHub', focus: true, style: 'flex:1 1 0;min-width:0;height:32px' })]));
    card.appendChild(sep());
    const body = col('flex:none;padding:6px');
    const item = (name, sub, key, on) => body.appendChild(row(`flex:none;box-sizing:border-box;height:30px;padding:0 10px;gap:10px;border-radius:6px;` + (on ? `background:${BM.ink(T.accent, 0.32)};box-shadow:inset 0 0 0 1px ${BM.ink(T.accent, 0.7)}` : ''),
      [run(name, { size: 13.5 }), sub ? txt(sub, { size: SIZE.tiny, color: T.dim }) : null, key ? keycap(key) : null]));
    // (The four lists are on their tabs, and are not here again: the card has what the tabs do not.)
    body.appendChild(row('flex:none;height:26px;padding:6px 10px 0', [caps('The folder’s repository')]));
    item('Pull requests in ' + FOLDER.repo, 'Open, everyone’s', null, true);
    item('Issues in ' + FOLDER.repo, 'Open, everyone’s');
    card.appendChild(body);
    card.appendChild(row(`flex:none;height:32px;padding:0 12px;gap:8px;box-shadow:inset 0 1px 0 ${line(0.14)}`, [keys('Enter'), txt('open', { size: SIZE.tiny, color: T.dim }), h('span', 'width:6px'),
      keys('Esc'), txt('close', { size: SIZE.tiny, color: T.dim })]));
    return card;
  }
  function toast(t) {
    const pass = t[0] === 'pass';
    return row(`position:absolute;right:16px;bottom:${SIZE.foot + 14}px;z-index:35;box-sizing:border-box;height:36px;padding:0 14px 0 12px;gap:9px;border-radius:9px;background:var(--bt-band);box-shadow:inset 0 0 0 1px ${line(0.24)},0 10px 30px ${SHADOW(0.3)}`,
      // (A toast of one sentence, what a write did, is that sentence after its mark.)
      t[2] == null ? [(pass ? G.pass : G.fail)(pass ? T.success : T.error, 13), txt(t[1], { size: 13.5 })]
        : [(pass ? G.pass : G.fail)(pass ? T.success : T.error, 13), txt(t[1], { size: 13.5, weight: 700, color: pass ? T.success : T.error }), txt('·', { size: 13.5, color: T.dim }), txt(t[2], { size: 13.5 })], { 'data-slot': 'toast' });
  }

  // ── the screens before the lists: gh not there, or not signed in ──
  function connect(kind) {
    const card = col('box-sizing:border-box;width:500px;max-width:calc(100% - 32px);gap:12px');
    card.appendChild(svg(28, 28, '0 0 12 12', 'display:block', BM.faceParts(BM.ICONS.ghpen)));
    if (kind === 'no-gh') {
      card.appendChild(txt('Install GitHub CLI', { size: 16, weight: 700 }));
      card.appendChild(para(['ghpen asks GitHub through gh, as you are signed in to it.'], `color:${T.dim};font-size:13px`));
      card.appendChild(row('gap:8px;margin-top:4px', [button('Open cli.github.com', 'Enter', { primary: true, tip: 'Open the page of GitHub CLI in the browser' }), button('Check again', '⌘R', { tip: 'Look for gh again' })]));
    } else {
      card.appendChild(txt('Sign in to GitHub', { size: 16, weight: 700 }));
      card.appendChild(para(['gh is installed, and no account is signed in to it.'], `color:${T.dim};font-size:13px`));
      card.appendChild(row('gap:8px;margin-top:4px', [button('Sign in, in a new pane', 'Enter', { primary: true, tip: 'Run gh auth login in a pane beside this one' }), button('Check again', '⌘R', { tip: 'Ask gh again' })]));
      card.appendChild(row('gap:8px;margin-top:10px', [h('span', `flex:none;box-sizing:border-box;height:28px;display:inline-flex;align-items:center;padding:0 10px;border-radius:6px;background:${line(0.05)};box-shadow:inset 0 0 0 1px ${line(0.1)};font-size:13px;color:${T.dim};white-space:pre`, null, ['gh auth login']),
        button('Copy', '⌘⇧C', { tip: 'Copy the command' })]));
    }
    return row('flex:1 1 0;justify-content:center', [card]);
  }

  // ── the page ──
  function page(term, b) {
    const W = b.w, H = b.h - b.top;
    const root = col(`position:absolute;left:0;right:0;top:${b.top}px;bottom:0;overflow:hidden;background:${T.bg};font-family:${BM.MONO};font-size:14px;line-height:20px;color:${T.fg};cursor:default`, null, { 'data-ghpen': '1' });
    if (M.screen) {
      root.appendChild(connect(M.screen));
      root.appendChild(foot([['Tab', 'next']], { bare: true }));
      return measured(root);
    }
    const g = geometry(W);
    if (M.rv) {
      root.appendChild(rvView(g));
      const items = rvFoot(g);
      root.appendChild(foot(items, { tight: g.narrow || footW(items) > W - 24 - footW([['⌘K', 'commands'], ['?', 'keys']]) - 16 }));
      return measured(root);
    }
    if (M.diff != null) {
      root.appendChild(diffView(g, M.diff));
      const large = (() => { const f = DETAIL[M.at].files[M.diff]; return f[2] + f[3] > 2000; })();
      root.appendChild(foot(large ? [['⌘R', 'refresh']] : [[['↑', '↓'], 'scroll'], ['Space', 'page down'], ['⌘R', 'refresh']], { tight: g.narrow }));
      return measured(root);
    }
    const body = row('flex:1 1 0;min-height:0;align-items:stretch;position:relative');
    const covered = g.covered && M.panel;
    if (!covered) {
      const left = col(`flex:${M.panel ? 'none' : '1 1 0'};width:${M.panel ? g.list + 'px' : 'auto'};min-width:0;min-height:0;position:relative`);
      left.appendChild(head(g));
      left.appendChild(list(g));
      body.appendChild(left);
    }
    if (M.panel) {
      if (!covered) body.appendChild(h('div', `flex:none;width:${SIZE.edge}px;box-shadow:inset 1px 0 0 ${line(0.2)};cursor:col-resize`, { title: 'Drag to size the panel' }));
      const side = col(`flex:none;width:${covered ? W : g.side}px;min-height:0;position:relative`, null, { 'data-slot': 'side' });
      side.appendChild(M.panel === 'pr' ? prPanel(M.at) : M.panel === 'issue' ? issuePanel(M.at) : M.panel === 'review' ? reviewForm(M.at) : M.panel === 'new' ? newIssueForm(M.parent) : workForm(M.at));
      body.appendChild(side);
    }
    root.appendChild(body);
    // (Where the page's keys and ⌘K commands, ? keys do not all fit, ⌘K commands goes first, as on a
    // narrow page.)
    const items = footKeys(g, covered);
    root.appendChild(foot(items, { tight: g.narrow || footW(items) > W - 24 - footW([['⌘K', 'commands'], ['?', 'keys']]) - 16 }));
    if (M.toast) root.appendChild(toast(M.toast));
    if (M.keys) { root.appendChild(veil()); root.appendChild(keysCard(W, H)); }
    if (M.more) { root.appendChild(veil()); root.appendChild(moreCard()); }
    if (M.dialog === 'merge') { root.appendChild(veil()); root.appendChild(mergeDialog(W, H)); }
    return measured(root);
  }
  function footKeys(g, covered) {
    // (A card over the page says its own keys.)
    if (M.keys || M.more || M.dialog) return [];
    if (M.taskMenu) return [[['↑', '↓'], 'move'], ['Enter', 'choose'], ['Esc', 'close the menu']];
    if (FORMS.includes(M.panel)) return [['Tab', 'next field'], [['←', '→'], 'choose'], ['⌘R', 'refresh']];
    if (covered) return [[['↑', '↓'], 'scroll'], [['J', 'K'], 'next pull request'], ['⌘R', 'refresh']];
    if (M.focus === 'check') return [[['↑', '↓'], 'move'], ['Enter', 'hide the log'], ['Tab', 'back to the list'], ['Space', 'scroll'], ['⌘R', 'refresh']];
    // The Inbox's own: U for the row, Y for Done (Mark all as read has its button, so ⇧U is not here);
    // New issue's key where the head has no room for its button.
    const inbox = M.list === 'inbox' ? [['U', 'mark read'], ['Y', 'done']] : [];
    const fresh = holdsNew(g) ? [] : [['C', 'new issue']];
    // The list alone: Work on and Review are the open pull request's (as linearpen's Work on is the
    // issue's detail's), so their keys are not here.
    if (!M.panel) return [[['↑', '↓'], 'move'], ['Enter', 'open']].concat(inbox, M.agents ? [['⇧W', 'go to Claude']] : [], fresh, [['G', g.narrow ? 'lists' : 'more lists'], ['⌘R', 'refresh']]);
    const what = M.panel === 'issue' ? 'issue' : 'pull request';
    const k = [[['↑', '↓'], 'move'], ['Enter', 'open'], ['Tab', 'into the ' + what], ['Space', 'scroll']].concat(inbox);
    if (M.agents) k.push(['⇧W', 'go to Claude']);
    k.push(...fresh, ['G', 'more lists'], ['⌘R', 'refresh']);
    return k;
  }
  // With &measure=1: the places of the fixed slots, for comparing moments.
  function measured(root) {
    if (!MEASURE) return root;
    setTimeout(() => {
      const base = root.getBoundingClientRect();
      // (In the page's points: the stage may draw the window smaller than it is.)
      const k = root.offsetWidth / base.width;
      const out = {};
      root.querySelectorAll('[data-slot]').forEach(el => {
        const r = el.getBoundingClientRect(), name = el.getAttribute('data-slot');
        if (out[name]) return;
        out[name] = [Math.round((r.left - base.left) * k), Math.round((r.top - base.top) * k), Math.round(r.width * k), Math.round(r.height * k)];
      });
      let pre = document.getElementById('ghpen-measure');
      if (!pre) { pre = document.createElement('pre'); pre.id = 'ghpen-measure'; pre.style.display = 'none'; document.body.appendChild(pre); }
      out.thresholds = thresholds();
      // The widths the 460 pt panel is measured with (its room is 460 − 2 × 16).
      out.calc = { room: SIZE.side_least - 2 * SIZE.pad, close_slot: closeW(), comment: Math.ceil(buttonW('Comment', '⌘Enter', { primary: true })),
        merge: Math.ceil(buttonW('Merge pull request', 'M')), ready: Math.ceil(buttonW('Ready for review', 'R')), new_issue: newW(),
        words: MERGE_WORDS.map(w => [w, Math.ceil(tw(w, 13.5))]) };
      out.page = [root.offsetWidth, root.offsetHeight];
      pre.textContent = JSON.stringify(out);
    }, 200);
    return root;
  }
  BM.Page = { render: page };

  // ── the window round it: the pen in a tab, the folder's shell beside it, and the agent once started ──
  function data(now) {
    const dir = FOLDER.path;
    const gh = { id: 'gh', g: 'app', ic: 'ghpen', t: 'ghpen', dir, term: BM.term.view({ view: { program: 'ghpen', title: M.screen ? null : FOLDER.repo, face: BM.ICONS.ghpen } }) };
    const tabs = [{ id: 'sh', g: 'app', ic: 'prompt', t: 'acme-api', term: BM.term.shell({ path: BM.term.abs(dir), branch: 'main', blocks: [BM.term.block('git status -sb')] }) }, gh];
    if (M.agents) tabs.push({ id: 'agent', g: 'app', ic: 'claude', t: 'acme/api #231 Add per-key rate limits', agents: [{ st: 'working', at: now - 40 * 1000, dir, branch: 'ada/rate-limits' }] });
    return { groups: [{ id: 'app', name: 'acme-api' }], sel: 'gh', tabs };
  }
  // The pen in a wide pane: bateri's tabs along the top (its own default), so the page is 1264 wide and
  // the head has its tabs. 80 × 24 is the size the side panel gives.
  BM.variant = {
    title: 'ghpen',
    description: 'A pen for GitHub: your pull requests, reviews and inbox in the pane, through gh, and an agent started on the one you pick.',
    settings: { 'mock.w': 1280, 'mock.h': 800, 'mock.sidebar': false, 'appearance.tab_position': 'top' },
    data,
    aside: SHOT ? 0 : 300
  };

  // ── beside the window: the moments, to walk through them ──
  document.documentElement.style.background = '#3a3f47';
  const whenReady = fn => (document.body ? fn() : addEventListener('DOMContentLoaded', fn));
  const NARROW = JSON.stringify({ 'mock.w': 700, 'mock.h': 486 });
  // Most bateri windows have the column of tabs on: the page is 1072 wide, between the two.
  const MID = JSON.stringify({ 'mock.sidebar': true, 'appearance.tab_position': 'side' });
  const SIZES = { wide: null, mid: MID, narrow: NARROW };
  // Asked by the name of a picture, the window is made at that picture's size and in its theme.
  if (ASKED) {
    Object.assign(BM.variant.settings, JSON.parse(SIZES[M.size || 'wide'] || '{}'));
    if (ASKED.theme) BM.variant.theme = ASKED.theme;
  }
  if (!SHOT) whenReady(() => {
    // The moments of review in the diff first, then the writes and New issue, to be looked at first; then
    // the pen as it is.
    const NEW = [
      ['issue-close', 'Close issue: its menu'], ['issues-open', '#224 at its top: Unassign me, Create sub-issue'], ['issue-closed', 'Closed: Closed group, next issue'], ['issue-reopen', 'A closed issue: Reopen issue'],
      ['pr-ready', 'Ready to merge: Merge pull request'], ['pr-merge', 'Merge pull request: the dialog'], ['pr-draft', 'A draft: Ready for review'], ['inbox-done', 'Inbox: Done, Mark all as read'],
      ['new-issue', 'New issue'], ['new-sub-issue', 'Create sub-issue: the form'], ['keys', 'The keys (?): new lines tinted'], ['keys-end', 'The keys, scrolled to the end']
    ];
    const REVIEW = [
      ['rv-today', 'Today: the diff of src/audit/mod.rs'], ['rv-thread', 'A conversation under its line'], ['rv-reply', 'Writing a reply'], ['rv-comment', 'Comment on lines 45 to 47'],
      ['rv-split', 'Two sides, the comment added'], ['rv-new-file', 'A new file: one side'], ['rv-narrow', '80 × 24: one column, no file column'],
      ['rv-panel', 'The panel: what waits in your review'], ['rv-panel-talk', 'The panel: a conversation opens the diff'], ['rv-form', 'Review: 2 comments in it'], ['rv-own', 'Your own pull request: Comment alone']
    ];
    const LIST = REVIEW.concat(NEW, [
      ['prs', 'My pull requests: a failed check, its log'], ['reviews', 'Reviews: someone else’s pull request'], ['own', 'Your own pull request: Review dim'],
      ['review-form', 'Review: Approve'], ['diff', 'A file’s diff'], ['inbox', 'Inbox'], ['issues', 'My issues: an issue open'],
      ['work', 'Work on: fix the failing checks'], ['started', 'Claude started; checks passed on #88'], ['signed-out', 'Signed out of GitHub'], ['no-gh', 'GitHub CLI not installed'],
      ['narrow-prs', '80 × 24: the list'], ['narrow-pr', '80 × 24: a pull request'],
      ['more', 'More: the other lists'], ['work-outside', 'Work on: a first-time contributor'], ['diff-large', 'A diff too large to show'],
      ['work-task', 'Work on: the Task menu'], ['work-other', 'Work on: another repository (web #96)'],
      ['mid-prs', 'Tab column on: My pull requests'], ['mid-review-form', 'Tab column on: Review']
    ]);
    const KEEP = 'ghpen-aside-scroll';
    const panel = h('div', 'position:fixed;right:0;top:0;bottom:0;width:300px;box-sizing:border-box;padding:14px 14px 18px;overflow:auto;background:#1b1e24;border-left:1px solid #30343c;font:13px -apple-system,sans-serif;color:#9aa1ad;z-index:10');
    const sizeNow = () => { try { const o = JSON.parse(Q.get('settings') || '{}'); return o['mock.w'] === 700 ? 'narrow' : o['mock.sidebar'] ? 'mid' : 'wide'; } catch (e) { return 'wide'; } };
    const go = patch => { const u = new URLSearchParams(location.search); u.delete('moment'); for (const k in patch) patch[k] == null ? u.delete(k) : u.set(k, patch[k]); try { sessionStorage.setItem(KEEP, String(panel.scrollTop)); } catch (e) { /* no storage */ } location.search = u.toString(); };
    // A moment that needs the same window is drawn in it; another (a size, the agent's tab) loads the page.
    function show(name) {
      const next = MOMENTS[name];
      if (!next) return;
      const want = next.size || 'wide';
      if (want !== sizeNow()) return go({ gp: name, settings: SIZES[want] });
      if (!globalThis.mock || !!next.agents !== !!M.agents || !!next.screen !== !!M.screen) return go({ gp: name });
      STATE = name; M = Object.assign({}, next);
      const u = new URLSearchParams(location.search); u.delete('moment'); u.set('gp', name); history.replaceState(null, '', '?' + u.toString());
      redraw(); build();
    }
    const css = 'display:block;padding:5px 10px;border-radius:7px;font:13px -apple-system,sans-serif;color:#d8dbe2;cursor:pointer;text-decoration:none';
    const title = text => h('div', 'margin:14px 10px 5px;font-weight:600;color:#fff', null, [text]);
    const item = (label, on, press) => { const a = h('a', css + (on ? ';background:#343a46;color:#fff' : ''), null, [label]); a.addEventListener('click', press); return a; };
    const pair = items => { const el = h('div', 'display:flex;gap:6px;margin:0 6px 6px'); items.forEach(it => { const a = item(it[0], it[1], it[2]); a.style.cssText += ';flex:1 1 0;text-align:center;box-shadow:inset 0 0 0 1px #30343c'; el.appendChild(a); }); return el; };
    function build() {
      const at = panel.scrollTop;
      panel.textContent = '';
      const names = LIST.map(n => n[0]);
      const i = names.indexOf(STATE);
      panel.appendChild(h('div', 'margin:0 10px 8px;font-weight:600;color:#fff', null, ['ghpen · moments']));
      panel.appendChild(pair([['‹ Previous', false, () => show(names[(i - 1 + names.length) % names.length])], ['Next ›', false, () => show(names[(i + 1) % names.length])]]));
      LIST.forEach((n, k) => {
        if (k === 0) panel.appendChild(title('Review in the diff (set 003)'));
        if (k === REVIEW.length) panel.appendChild(title('Writes and New issue'));
        if (k === REVIEW.length + NEW.length) panel.appendChild(title('The pen as it is'));
        if (k === REVIEW.length + NEW.length + 13) panel.appendChild(title('More moments'));
        panel.appendChild(item(n[1], n[0] === STATE, () => show(n[0])));
      });
      panel.appendChild(title('Theme'));
      [['Dark (bateri)', { theme: null }], ['Light (bateri-light)', { theme: 'bateri-light' }]].forEach(t => panel.appendChild(item(t[0], (Q.get('theme') || null) === t[1].theme, () => go(t[1]))));
      panel.appendChild(title('Size'));
      [['Wide: tabs on top (page 1264)', 'wide'], ['Tab column on (page 1072)', 'mid'], ['80 × 24', 'narrow']].forEach(t => panel.appendChild(item(t[0], t[1] === sizeNow(), () => go({ settings: SIZES[t[1]] }))));
      panel.appendChild(h('div', 'margin:10px 10px 0;font-size:12px;line-height:17px;color:#8d94a1', null, ['A moment of the same window is drawn in place, so the places of the buttons can be compared by going back and forth. Tooltips are drawn open where a moment is about one.']));
      panel.scrollTop = at;
    }
    document.body.appendChild(panel);
    build();
    try { panel.scrollTop = +sessionStorage.getItem(KEEP) || 0; } catch (e) { /* no storage */ }
  });
})();
