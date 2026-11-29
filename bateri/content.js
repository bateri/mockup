// What a pane's terminal holds, made up from what the window knows of the pane: a shell's
// commands and the dock's folder row, or a program's screen. A pane may carry its own `term`
// (BM.term.shell / BM.term.program) — the mock's events change it — and gets a likely one otherwise.
//
// A term: { kind: 'shell' | 'program', path, branch, env, node, ports, remote, blocks, input,
//           busy (a command runs), raw (it reads the keyboard: { prompt, line, bar }), alt (it holds
//           the alternate screen: { screen }), sigil, screen }. A block: { cmd, out: [line], state: 'running' | 'success' |
//           'error', ms, started }. A line is a string or [[text, role, weight], …] (pane.js).
(function () {
  const BM = globalThis.BM;
  // Whose window this is: a shell's user, this computer's name, the home `~` stands for. Set from outside.
  const ID = { user: 'you', host: 'mac', home: '/Users/you' };
  const identify = o => Object.assign(ID, o);
  const identity = () => ID;
  const abs = dir => (dir || '~').replace(/^~/, ID.home);
  // The home as `~`, the way the summary card and the palette say it.
  const tilde = dir => (dir === ID.home || String(dir).startsWith(ID.home + '/') ? '~' + dir.slice(ID.home.length) : dir);

  // What commands print (`{ 'ls': { out, ms, state, raw, alt, ic } }`), filled from outside: a page's own demos.
  const RECIPES = {};
  function block(cmd, o) {
    const r = RECIPES[cmd] || { out: [], ms: 40 };
    return Object.assign({ cmd, out: r.out.slice(), state: r.state || 'success', ms: r.ms }, o || {});
  }

  function shell(o) {
    return Object.assign({ kind: 'shell', path: ID.home, branch: null, blocks: [], input: { text: '' } }, o || {});
  }
  function program(o) { return Object.assign({ kind: 'program', screen: [] }, o || {}); }
  // A program's own view over the pane: `page` names what bateri/page.js draws, `view` what the pane's
  // header says of it ({ place, program, title, face, tip }).
  function view(o) { return Object.assign({ kind: 'view', page: 'containers' }, o || {}); }

  // What an agent has done before the moment drawn, and what it says at the end: from outside.
  const AGENT = { steps: [], done: 'Done.' };

  // Claude Code's screen in the state its report says (OSC 7501): working, asking for a tool,
  // done, failed, idle. Its own words where it has them.
  function agentScreen(p, a) {
    const title = p.title || 'claude';
    const asked = (a.msg || 'approve Bash: cargo build --release').replace(/^approve (\w+): /, '');
    const tool = ((a.msg || '').match(/^approve (\w+):/) || [, 'Bash'])[1];
    const lines = [
      [['> ', 'dim'], [title, 'fg', 600]],
      [],
      ...AGENT.steps
    ];
    if (a.st === 'waiting') {
      lines.push(
        [['⏺ ', 'warning'], [tool, 'fg', 600], ['(' + asked + ')', 'dim']],
        [],
        [['╭', 'quiet'], ['─', 'rule']],
        [['│ ', 'quiet'], [tool + ' command', 'fg', 600]],
        [['│ ', 'quiet'], ['  ' + asked, 'fg']],
        [['│ ', 'quiet']],
        [['│ ', 'quiet'], ['Do you want to proceed?', 'fg']],
        [['│ ', 'quiet'], ['❯ 1. Yes', 'accent', 600]],
        [['│ ', 'quiet'], ['  2. Yes, and don’t ask again for ' + asked.split(' ')[0] + ' commands', 'dim']],
        [['│ ', 'quiet'], ['  3. No, and tell Claude what to do differently ', 'dim'], ['(esc)', 'quiet']],
        [['╰', 'quiet'], ['─', 'rule']]
      );
      return lines;
    }
    if (a.st === 'working') lines.push([['✻ ', 'cursor'], ['Pondering… ', 'cursor'], ['(' + Math.max(1, Math.round((Date.now() - (a.at || Date.now())) / 1000)) + 's · ↓ 2.4k tokens · esc to interrupt)', 'dim']], []);
    if (a.st === 'done') lines.push([['⏺ ', 'fg'], [AGENT.done, 'fg']], []);
    if (a.st === 'failed') lines.push([['⏺ ', 'error'], ['Bash', 'fg', 600], ['(cargo build)', 'dim']], [['  ⎿  ', 'dim'], ['Error: Exit code 101 · 2 errors', 'error']], []);
    lines.push([['─', 'rule']], [['❯ ', 'fg'], ['', 'caret']], [['─', 'rule']], [['  ⏵⏵ ', 'warning'], ['auto mode on', 'warning'], [' (shift+tab to cycle)', 'dim']]);
    return lines;
  }

  // A server's last load sample, what its card and Show All Tabs say of it: a pane's `remote.stats`, else a
  // likely one made from the host's name and kept on it. Levels are the CPU's last ones, 0–7 (STATS_HISTORY 8).
  function statsOf(remote) {
    if (remote.stats) return remote.stats;
    const seed = Array.from(remote.host || '').reduce((n, ch) => (n * 31 + ch.codePointAt(0)) % 9973, 7);
    const GIB = Math.pow(2, 30), cores = [2, 4, 8, 16][seed % 4], total = cores * 2 * GIB;
    return (remote.stats = {
      cores, cpu: 3 + seed % 40, memUsed: Math.round(total * (0.15 + (seed % 60) / 100)), memTotal: total, disk: 10 + seed % 70,
      uptime: 3600 * (5 + seed % 700), os: 'Ubuntu 24.04.1 LTS',
      levels: Array.from({ length: 8 }, (_, i) => (seed >> i) % 4)
    });
  }

  // A pane's terminal: its own when it has one, else made up from what the pane is, kept on it.
  function of(p, tab) {
    if (p.a) {
      const t = p.term && p.term.kind === 'program' ? p.term : (p.term = program({ path: abs(p.a.dir), branch: p.a.branch }));
      if (!t.fixed) t.screen = agentScreen(p, p.a);
      return t;
    }
    if (p.term) return p.term;
    const dir = abs(p.dir);
    if (p.host && p.host !== ID.host) {
      return (p.term = shell({ path: dir, remote: { host: p.host, user: ID.user, dir: '~', path: '/home/' + ID.user } }));
    }
    const said = guess.fn && guess.fn(p, dir);
    if (said && said.kind) return (p.term = said);
    return (p.term = shell(Object.assign({ path: dir }, said)));
  }
  // What a pane with no `term` of its own is taken to hold: a page's own idea (p, dir) => term or shell options.
  const guess = { fn: null };

  BM.term = { of, shell, program, view, block, agentScreen, statsOf, RECIPES, AGENT, guess, identify, identity, abs, tilde, get HOME() { return ID.home; } };
})();
