// What the demo commands print: BM.term.RECIPES, read by the dock's `run` and by BM.term.block.
(function () {
  Object.assign(globalThis.BM.term.RECIPES, {
    'git status -sb': { out: [[['## ', 'fg'], ['main', 'green'], ['...', 'fg'], ['origin/main', 'red']], [[' M ', 'red'], ['crates/bt-shell-macos/src/tab_side.rs', 'fg']], [[' M ', 'red'], ['crates/bt-shell-common/src/tabs.rs', 'fg']], [['?? ', 'red'], ['notes.md', 'fg']]], ms: 120 },
    'cargo build': { out: [[['   Compiling ', 'green', 600], ['bt-shell-common v0.24.0', 'fg']], [['   Compiling ', 'green', 600], ['bt-shell-macos v0.24.0', 'fg']], [['    Finished ', 'green', 600], ['`dev` profile [unoptimized + debuginfo] target(s) in 3.41s', 'fg']]], ms: 3410 },
    'cargo test -p bt-core': { out: [[['running 1284 tests', 'fg']], [['test result: ', 'fg'], ['FAILED', 'red', 600], ['. 1282 passed; 2 failed; 0 ignored', 'fg']], [['error', 'red', 600], [': test failed, to rerun pass `-p bt-core --lib`', 'fg']]], ms: 12840, state: 'error' },
    'ls': { out: [[['Cargo.lock  Cargo.toml  CHANGELOG.md  ', 'fg'], ['crates', 'blue', 600], ['  ', 'fg'], ['docs', 'blue', 600], ['  LICENSE  Makefile  README.md  ', 'fg'], ['tools', 'blue', 600]]], ms: 20 },
    'npm run dev': { out: [[['> bateri-landing@1.4.0 dev', 'dim']], [['> astro dev', 'dim']], [], [[' astro ', 'bright_white', 600], [' v5.14.1 ', 'green'], ['ready in 412 ms', 'dim']], [['┃ Local    ', 'fg'], ['http://localhost:4321/', 'cyan']]], state: 'running' },
    'git log --oneline': { out: [
      'Close the host holes of the pencere kit', 'Take the pencere whose kinds are 0.1', 'Take the pencere whose Lua pages say wheel', 'Hold a frame\u2019s nodes once on a large screen',
      'Centre a page\u2019s one-line field on its capitals', 'Take the pencere whose grid chooses rows', 'Keep lists put when the pointer chooses a row', 'Hide a page\u2019s field that its popover covers',
      'Put a grid\u2019s heads over their cells', 'Offer programs the Lua view at 2.1 alone', 'Open a fallen view again', 'Carry a program\u2019s files over the main connection',
      'Offer programs a private folder on this Mac', 'Ask about a terminal\u2019s input once per eighth of a window', 'Take kablo 0.5.1', 'Hold typed input to a window the server confirms',
      'Keep a view\u2019s pictures at the size they are drawn', 'Copy a file the person gave from its path', 'Say what the side column changed in the changelog', 'Take kablo 0.5.0',
      'Say the header, not the strip', 'Draw the sidebar button bare from the first layout', 'Give every pane its header', 'Slide the focus frame from card to card',
      'Badge an agent\u2019s tile in Activity', 'Stand an agent\u2019s tile level with its name', 'Move panes with no key held', 'List what waits at the column\u2019s end',
      'Hide the side column', 'Draw a flat ground for every tab', 'Name what a blocked program asks', 'Give the column its head of buttons',
      'Fade a title that does not fit', 'Show the group of the tab on screen', 'Count agents with the Command key', 'Read the program\u2019s title and question'
    ].map((text, i) => [[(0x1ea47e4 + i * 7919).toString(16).slice(0, 7) + ' ', 'yellow'], [text, 'fg']]), ms: 40 },
    // Programs that read the keyboard, with the guide bar a recognized one gets (program.rs)
    'python3': { ic: 'repl', raw: { prompt: '>>> ', bar: { title: 'Python 3.12.7', path: '/usr/local/bin/python3', hint: '⌃D exit' } }, out: ['Python 3.12.7 (main, Oct  1 2026, 09:12:44)', '[Clang 21.0.0] on darwin', 'Type "help", "copyright", "credits" or "license" for more information.'] },
    'node': { ic: 'repl', raw: { prompt: '> ', bar: { title: 'Node v22.13.0', path: '/usr/local/bin/node', hint: '⌃D exit' } }, out: ['Welcome to Node.js v22.13.0.', 'Type ".help" for more information.'] },
    // Full-screen programs: the alternate screen, q to leave
    'less README.md': { ic: 'pager', alt: { screen: [[['# bateri', 'fg', 600]], '', 'A terminal for macOS, drawn by the GPU.', '', 'Press q to leave; the dock comes back.'], foot: [[[':', 'fg'], ['', 'caret']]] } },
    'vim': { ic: 'editor', alt: { screen: [[['', 'caret']]], fill: [['~', 'blue']], foot: [[['Press q to leave; the dock comes back.', 'dim']]] } },
    'htop': { ic: 'monitor', alt: { screen: [[['  CPU[', 'cyan'], ['|||||', 'green'], ['                 3.0%]', 'fg']], [['  Mem[', 'cyan'], ['||||||||', 'yellow'], ['       473M/3.69G]', 'fg']], '', [['    PID USER      PRI  NI  CPU% MEM%   TIME+  Command', 'green']], [['   1844 root       20   0   2.0  1.1 17:13.20  dockerd', 'fg']], [['   1839 root       20   0   1.3  1.1 13:46.02  containerd', 'fg']]], foot: [[['Press q to leave; the dock comes back.', 'dim'], ['', 'caret']]] } },
    'make gate': { out: [[['gate: fast layer (make check) + heavy tests of bt-shell-common::tabs', 'dim']], [['check  ', 'fg'], ['ok', 'green'], ['  23s', 'dim']], [['heavy  ', 'fg'], ['ok', 'green'], ['  41s', 'dim']]], ms: 64200 }
  });

  // What the demo agents have done before the moment drawn.
  Object.assign(globalThis.BM.term.AGENT, {
    steps: [
      [['⏺ ', 'success'], ['Read', 'fg', 600], ['(crates/bt-shell-macos/src/tab_side.rs)', 'dim']],
      [['  ⎿  ', 'dim'], ['Read 642 lines', 'dim']],
      [['⏺ ', 'success'], ['Update', 'fg', 600], ['(crates/bt-shell-common/src/tabs.rs)', 'dim']],
      [['  ⎿  ', 'dim'], ['Updated with 14 additions and 3 removals', 'dim']],
      []
    ],
    done: 'Done. The column now counts what waits for you at its end.'
  });

  // A pane the sample windows give no terminal of its own.
  globalThis.BM.term.guess.fn = (p, dir) => {
    const { term: T } = globalThis.BM;
    if (p.cmd === 'npx dockerpen') return T.view({ view: { program: 'dockerpen', title: 'Docker' } });
    const inRepo = /\/code\/(bateri|textpen|pencere)/.test(dir);
    return { branch: inRepo ? 'main' : null, blocks: inRepo ? [T.block('git status -sb'), T.block('cargo build')] : [T.block('ls')] };
  };
})();
