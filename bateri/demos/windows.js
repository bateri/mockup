// Sample windows, handed to BM.create by name (`data: 'demo'`). `real` is a busy everyday window (shells, agents, a
// server), `demo` a window for the landing page. Every name in them is made up. A tab: { id, g (group), ic (its program's mark), t (title),
// panes (count), agents: [{ st, at, dir, branch, msg, reply, title }], edgeAt, host (the server its first pane
// stands on) }.
(function () {
  const BM = globalThis.BM;
  const MIN = 60 * 1000;
  const HOUR = 60 * MIN;
  const BT = '~/code/bateri';
  // What Claude Code 2.1.312 sends while a tool waits for permission: `approve <tool>: <input>`.
  const ASK = 'approve Bash: cargo build --release';
  function realTabs(now) {
    return {
      groups: [
        { id: 'bateri', name: 'bateri' },
        { id: 'orbit', name: 'orbit' },
        { id: 'ledger', name: 'ledger' }
      ],
      // The picture opens on a shell tab split in two, where the pane headers say the name.
      sel: 'b1',
      tabs: [
        { id: 'b1', g: 'bateri', ic: 'prompt', panes: 2, t: 'you@mac:~/code/bateri' },
        { id: 'textpen', g: 'bateri', ic: 'claude', t: 'textpen', edgeAt: 220, agents: [{ st: 'working', at: now - 4 * MIN, dir: '~/code/textpen', branch: 'main' }] },
        { id: 'rasp', g: 'bateri', ic: 'prompt', panes: 2, paneHost: 'rasp', t: 'you@rasp:~' },
        // A program on a server: its tile is the program's, so a dot on the tile's corner says where it runs.
        { id: 'srv', g: 'bateri', ic: 'claude', t: 'Fix the deploy script', host: 'rasp' },
        { id: 'menu', g: 'bateri', ic: 'claude', t: 'Left menu design', edgeAt: 220, agents: [{ st: 'working', at: now - 1 * MIN, dir: BT, branch: 'main' }] },
        { id: 'dlog', g: 'bateri', ic: 'claude', t: 'fix-docker-log-wrap-scroll', agents: [{ st: 'done', seen: true, at: now - 38 * MIN, dir: '~/code/dockerpen', branch: 'fix/docker-log-wrap' }] },
        { id: 'dpen', g: 'bateri', ic: 'dockerpen', panes: 2, t: 'npx dockerpen' },
        { id: 'b7', g: 'bateri', ic: 'textpen', t: 'you@mac:~/code/textpen' },
        { id: 'b8', g: 'bateri', ic: 'prompt', t: 'you@mac:~/code' },
        { id: 'wf', g: 'bateri', ic: 'claude', t: 'Simplify the .tasks layout', agents: [{ st: 'idle', at: now - 2 * HOUR, dir: '~/code', branch: null }] },
        { id: 'e1', g: 'orbit', ic: 'prompt', t: 'you@mac:~/code/orbit' },
        { id: 'e2', g: 'orbit', ic: 'claude', t: 'Linux build of orbit-linux-port.zip', agents: [{ st: 'done', seen: true, at: now - 3 * HOUR, dir: '~/code/orbit', branch: 'linux-port' }] },
        { id: 'e3', g: 'orbit', ic: 'claude', t: 'Notification warning repeats', agents: [{ st: 'idle', at: now - 5 * HOUR, dir: '~/code/orbit', branch: 'main' }] },
        { id: 'k1', g: 'ledger', ic: 'claude', t: 'Production email sending', agents: [{ st: 'idle', at: now - 26 * HOUR, dir: '~/code/ledger', branch: 'main' }] },
        { id: 'k2', g: 'ledger', ic: 'claude', t: 'Prod message send error', agents: [{ st: 'idle', at: now - 27 * HOUR, dir: '~/code/ledger', branch: 'main' }] }
      ]
    };
  }
  function addPair(tabs, now) {
    const t = tabs.find(x => x.id === 'textpen');
    if (!t || t.agents.length > 1) return t;
    t.agents[0].title = 'textpen';
    t.agents.push({ title: 'textpen tests', st: 'waiting', at: now - 2 * MIN, dir: '~/code/textpen', branch: 'main', msg: 'approve Bash: cargo test -p textpen' });
    return t;
  }
  function dropPair(tabs) {
    const t = tabs.find(x => x.id === 'textpen');
    if (t && t.agents.length > 1) { t.agents = t.agents.slice(0, 1); t.panes = 1; t.focus = 0; }
  }

  // What an agent said when its turn ended (`reply`), shown under its row where Settings > Agents asks for it.
  const REPLIES = {
    api: 'Added a per-key limiter and 12 tests. The Redis fallback is still missing.',
    docs: 'The migration guide is done and covers the three breaking changes.'
  };

  // A window to show bateri with: three projects, agents at work, a server.
  function demoTabs(now) {
    const P = '~/code';
    const data = {
      groups: [{ id: 'app', name: 'acme-app' }, { id: 'infra', name: 'infra' }],
      sel: 'api',
      tabs: [
        { id: 'web', g: 'app', ic: 'prompt', t: 'npm run dev', term: BM.term.shell({ path: BM.term.abs(P + '/acme-app/web'), branch: 'feat/checkout', node: { version: '22.11.0' }, ports: [5173], blocks: [BM.term.block('npm run dev', { started: now - 95 * 1000 })], busy: true }) },
        { id: 'api', g: 'app', ic: 'claude', t: 'Add rate limiting to the API', edgeAt: 120, agents: [{ st: 'working', at: now - 3 * MIN, dir: P + '/acme-app/api', branch: 'feat/rate-limit' }] },
        { id: 'tests', g: 'app', ic: 'claude', t: 'Fix flaky checkout test', agents: [{ st: 'waiting', at: now - 2 * MIN, dir: P + '/acme-app/web', branch: 'fix/checkout-test', msg: 'approve Bash: npm test -- checkout' }] },
        { id: 'repo', g: 'app', ic: 'prompt', t: 'acme-app', panes: 2, term: BM.term.shell({ path: BM.term.abs(P + '/acme-app'), branch: 'main', blocks: [BM.term.block('git log --oneline'), BM.term.block('git status -sb'), BM.term.block('cargo build')] }) },
        { id: 'docs', g: 'app', ic: 'claude', t: 'Write the migration guide', agents: [{ st: 'done', at: now - 12 * MIN, dir: P + '/acme-app', branch: 'docs/migration' }] },
        { id: 'prod', g: 'infra', ic: 'server', t: 'deploy@prod-eu-1:/srv/acme', host: 'prod-eu-1', term: BM.term.shell({ remote: { host: 'prod-eu-1', user: 'deploy', path: '/srv/acme', mark: 'production', stats: { cores: 8, cpu: 23, memUsed: 3.1 * 1073741824, memTotal: 7.8 * 1073741824, disk: 54, uptime: 12 * 86400, os: 'Ubuntu 24.04.1 LTS', levels: [1, 2, 1, 3, 2, 1, 2, 1] } }, blocks: [BM.term.block('docker ps', { out: [[['CONTAINER ID   IMAGE              STATUS', 'dim']], [['3f2a9c1b7e44   acme/api:2.14.0    Up 3 days', 'fg']], [['9b1e0d6a2c18   acme/web:2.14.0    Up 3 days', 'fg']]], ms: 310 })] }) },
        { id: 'docker', g: 'infra', ic: 'dockerpen', t: 'dockerpen', term: BM.term.view({ view: { program: 'dockerpen', title: 'Docker', face: BM.ICONS.dockerpen } }) },
        { id: 'logs', g: 'infra', ic: 'monitor', t: 'kubectl logs -f api', agents: [] }
      ]
    };
    for (const t of data.tabs) if (REPLIES[t.id] && t.agents && t.agents[0]) t.agents[0].reply = REPLIES[t.id];
    return data;
  }

  // The person these windows belong to: what a shell's prompt and a tab's title say (bateri/content.js has the same made-up defaults).
  BM.term.identify({ user: 'you', host: 'mac', home: '/Users/you' });
  BM.demos = Object.assign(BM.demos || {}, { real: realTabs, demo: demoTabs });
})();
