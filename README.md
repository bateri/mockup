# bateri mockup

bateri's two windows, the terminal and Settings, redrawn in a browser. It draws `main` at `ea67b02` (0.26.0 plus what is not released yet: an agent's last reply, followed programs). The measures are copied from bateri's code; a comment names the constant each one comes from. The themes are dumped from the app's own code (`bateri/themes.js`).

There is no build step. `index.html`, `stage.html` and `settings.html` open with a double click; a pen's page loads ES modules, so it is served (`make serve`).

Everything in it is made up: the people, machines, projects and agents' words in the sample windows are examples, and the repository holds no real session.

## What it draws

- The tab column, or the tabs in the title row; the hidden column's title row; Activity; the counts at the end of the list.
- A card on every tab, a header on every pane (a single and a zoomed pane too), the grid and command blocks, the dock.
- A program's own view: the program's name and `Quit ⌃C` in the header, the page below it.
- The floating pane: its card, the Float/Dock and Minimize buttons, capsules (`appearance.minimized_panes`), moving and resizing, finding free room, the edge arc and the corner magnet (`bateri/floating.js`, the algorithms of `floating.rs`).
- Pane zoom (Zoom Pane): the button left of Close in every pane's header and ⌥⌘.; fixed panes fill the splits' area, a floating pane fills the tab, the others are pushed out (`bateri/zoom.js`).
- The programs card for a new server (`bateri/apps-card.js`).
- The first connection to a server: the question in the dock after ssh's login (`Plain ssh` / `Set Up`), the setup's progress and its end (`bateri/server-setup.js`).
- Uploads: the card at the pane's lower right (what is going, how much has gone, Cancel ⌘.), the tab's fill (a program's own percentage fills it too: a tab's `work`), the end and the error; the dock's upload row is not drawn (`bateri/upload-card.js`).
- The Settings window: eleven pages, the theme gallery, Keyboard and Apps (`settings.html`).
- Show All Tabs, the tab card, the command palette, the search panel, selection, the scrollbar, the right-click menus.
- 28 themes.

## Open

- **`index.html`**: the playground. **Terminal** and **Settings** at the top are bateri's two windows. In Terminal, ⌘, or Settings… in the palette opens Settings; a setting changed in Settings goes to the terminal window, and one changed in the terminal's panel arrives in Settings when it opens. In Terminal the window is on the left and a panel on the right:
  - **Theme**: the 28 themes and changing their roles. The derived surfaces are recomputed by bateri's rules.
  - **Settings**: the keys of `settings.toml` that change the picture, and the mockup's own keys (`mock.*`).
  - **Events**: agent state, typing and running a command, ssh, splitting, zooming, search, Show All Tabs, the palette, a floating pane, the server card, the first connection to a server.
  - **Scenario**: timed flows.
  - **Variant**: opens a design trial next to the base design.
  - **Design kit**: opens and closes the kit in the active window (below).
- **`settings.html`**: the Settings window on its own, with scenarios and font specimens in the real fonts (`bateri/settings/README.md`).
- **A pen** (`linearpen`, `ghpen`, `browserpen`): `stage.html?pen=linearpen&moment=issue`, a pen of this folder in the window; `&bare=1&w=1280&h=800` the pen alone (ghpen's moments also answer `&gp=<name>`, the name they had in the design sets). A pen's page loads modules, so it is served, not opened from disk: `make serve`, then `http://127.0.0.1:8080/stage.html?pen=…`.
- **`stage.html`**: one window filling the page; other pages use it in an iframe. The URL sets it up:
  `stage.html?data=demo&theme=nord&pad=0&settings={"appearance.tab_position":"top"}&variant=bateri/example-taller-rows`.

The window zooms everywhere, in `index.html`'s iframes too: a pinch, or ⌘+ and ⌘−; ⌘0 resets. Only the window grows; the page and the panel beside it stay. While zoomed, a two-finger scroll moves the window.

Clicking the window makes bateri's keys work:

- Palette and tabs: ⇧⌘P palette, ⌘P tabs, ⇧⌘\ Show All Tabs.
- Column: ⌃⌘S column, ⇧⌘A Activity.
- Splits: ⌘D/⇧⌘D split, ⌘[ and ⌘] pick a split, ⌃⌘= equalize.
- Zoom: ⌥⌘. zooms the pane that has the keyboard (fixed or floating) and again to undo; the button in the pane's header does the same.
- Floating pane: ⌥⌘↩ float or dock, ⌥⌘M minimize, ⌥⇧⌘↩ all of them, ⌃⌥⌘ arrows move, ⌃⌘ arrows resize. It moves by its header and resizes by its edges.
- Server card: ⌘Enter sets up. The first connection's question: Enter on Set Up, Esc on Plain ssh; Esc stops a setup.
- Settings: ⌘, .
- Search: ⌘F find, ⌘G/⇧⌘G next/previous, ⌘E search for the selection.
- Leaving a program's view: ⌃C.
- Holding ⌘ shows the numbers.

The browser often takes ⌘T and ⌘1–9 for itself; the panel has buttons for them.

With the mouse and keyboard:

- Typing goes to the dock. ⏎ runs, ⌫ deletes with the delete effect.
- Dragging in the grid selects, the wheel scrolls.
- Dragging between splits resizes them.
- A pane is moved by its name (icon and title; a capsule and four arrows show on hover) or by its tab. Anywhere in a floating pane's header moves the card.
- A right click on a tab, a group header or the column's empty space opens a menu.

## Design kit

**Settings** are what a person changes in `settings.toml`. The **design kit** is bateri's own measures, colour rules and icons: not offered to the user, tried by the designer, and the result goes into the code. Which is which: the three looks of the running line are the user's choice and live in Settings; the measures of those looks are in the kit.

- Open it with `stage.html?kit=1` (`?tune=1` too) or `index.html` → **Design kit**. With the kit open and no `data` given, `stage.html` draws the busier `real` window.
- Sections: the tab row, the selected tab (dark and light apart), the top icons, the remote icon, the card shadow, the running line, the theme. At the top sit a 5x magnifier of the selected tab and the window's zoom; the "… go" buttons take the window to the place.
- **Default** is `bateri/`'s value. A slider changes the window live; the choice is remembered in this browser (`localStorage`, `bateri.kit`). When the kit closes the window goes back to the defaults; opening it brings the remembered choice back.
- **Copy the choice** gives `Label: value unit` lines. A settled value goes into `bateri/`, and the kit shows it as the default.
- A measure can be given in the URL, with the kit closed too: `stage.html?radius=10&height=32`. The name is the row's `url` field in `bateri/kit.js`. An unknown key is ignored. With the kit open, the remembered choice wins over the URL.
- A new trial adds its own section with `BM.variant.kit` (`bateri/variants/README.md`).

## How exact is it?

Compared with screenshots of the real app at the same size (1000 × 620, 2x, the `bateri` theme). The app was built from `1ea47e4`, opened with its own identity and home directory, and its menus were driven by process id. Those screenshots show a real session, and so do the mockup's pictures of the measured pairs below (they were shot with a real path in the status bar): none of them is in this repository, they sit in the ignored `private/compare/`. `compare/bateri/` holds the mockup's pictures that need no real data (`card`, `containers`, `dock-alt`, `dock-raw`, `menu`, `palette`), and `themes-sweep.png` shows the 28 themes (`tools/sweep.html`). A new pair is shot with the made-up identity; see `tools/shot.sh`.

| pair | mean difference (0–255) | what is left to the eye |
|---|---|---|
| `list` | 0.64 | the angle of the running line (it depends on time), the text's raster |
| `activity` | 0.84 | the time is 1 s ahead; a letter cut by the three dots |
| `split` | 0.56 | the running line's angle; `ls` columns are sample data |
| `hidden` | 0.50 | the text's raster |
| `top` | 0.55 | the running line's angle |
| `find` | 0.65 | the edge of the system control (the colour is measured, the drawing is approximate) |
| `containers` | 3.50 | the page is a sample view: the small charts' data, a few texts shifted by half a point |
| `palette` | 2.80 | the same small differences of the page behind it |
| `overview` | 3.45 | the previews' content is sample data; the text cursor does not show in the shot |

The difference at the corners comes from the mockup's picture being shot on a grey ground; it is not part of the measurement.

- **Bit for bit the same** (pixels sampled): the ground, the pane, the dock, the band, the dock's edge light, the cursor. The card's top light and the eye's ground are ±1.
- **Themes**: the derived colours of the 28 themes are bit for bit those of the app. The test: `BM.theme.selfTest()` in the console returns an empty list.
- **Taken from the code and not compared with the real thing** (hover could not be shot): the tab card, the right-click menus, the hovered state of the pane tools, moving, the concave corners of a selection (the mockup rounds the outer corners and does not draw the inner one).
- **The dock's arrival and the split slide**: `arrival.rs` and `split_view::slide` were carried over number for number, the ripple's formula from `cell_bg.wgsl`. The ripple and the split slide were compared by eye with the app's frame-by-frame shots; `type` and `dust` were not, and `dust`'s dust generator is simplified (count, region and landing are the same).
- **Approximate** (the app draws on the GPU, the mockup tells the same with CSS; frames not compared): the typing and delete effects.
- **Differences that will stay**: the text's raster (CoreText draws a little heavier); the blur curve of shadows (NSShadow and CSS differ); the app opens with JetBrains Mono (since 0.25.0) while the terminal window here uses Menlo (the author's own setting); only Settings loads the eight bundled fonts.
- **Seen in the real thing and left out on purpose**: a program that says `done` and does not exit shows as "Idle" in Activity because the shell's command goes on; the mockup draws the state as the program says it ("Finished").

**The dock's states** (shot in the real app; the rule is `Cursor::band_rows`):

| state | dock |
|---|---|
| the prompt, while an ordinary command runs (`ls`, `cargo build`) | in place; the running command's cursor is in the output, and stays in the dock for its first moment (never leaves it for a short command) |
| `ssh` | the bottom row only: the server |
| a recognised program (`python3`, `node`) | the bottom row only: the program's info and its exit key |
| an unrecognised program reading the keyboard (Claude Code) | none |
| a full-screen program (`less`, `vim`, `htop`) | none; it comes back on exit |

`sleep 5`, `python3`, `node`, `less README.md`, `vim` and `htop` can be typed into the dock. An unknown command says `command not found`.

**How the content flows** (`bateri/motion.js`, the numbers of `motion.rs`):

| moment | what happens |
|---|---|
| Enter | the dock's text goes at once; the command line and its output flow up from under the dock's edge, the cursor returns to the line start on a separate arc |
| the command runs long (`sleep 5`) | after 0.29 s the cursor's line opens: the content flows one more line, the cursor glides from the dock into the output |
| the command ends | the cursor's line closes; if the grid is empty the content drops one line at once, if it is full history glides in from above; the cursor glides to the dock |
| a long output (`seq 1 80`) | starts at most one screen below, the last screen glides |
| the dock's height changes (`python3`, a wrapped line) | the plate glides, the grid's foot goes with it |
| wheel, window size, `clear`, return from full screen | no motion, in place at once |

`motion.cursor_motion`: `spring` (default), `ease` (0.18 s), `snap` (no motion). `motion.reduce_motion`: the content is instant, the cursor appears over 0.09 s. Measured on `flow-enter` (4 lines): 250 ms in the app, 267 ms in the mockup; the frames in between follow the same curve. The two do not line up frame for frame (the app 48, the mockup 60 frames/s).

- The glide of the dock's height and `ease`, `snap`, `reduce_motion` come from the code and were not shot frame by frame in the real app.
- The 0.29 s was measured from one recording; the constant in the code is 0.15 s. The likely cause, from the code: the time is only filled in the content frame, and the clock that wakes it is set once the glide ends (not tried). The mockup uses the measured value.
- Programs' screens (Claude Code) do not flow: the mockup's screen is a sample picture.
- Where a flowing line passes under the cursor the app draws the letter dark above the cursor; the mockup does not.
- In the first frame of a long output the app shows the top of the screen empty for one frame; the mockup does not carry that.

**What the mockup does not draw:**

- The Motion live sample in Settings is not in the app yet: it shows only in its own scenario. Not every setting changes the terminal window; those that do not live only in Settings.
- The server card that opens on the server's name in the dock (load bars, background terminals) and Show All Tabs' background terminals, a different computer's group. Show All Tabs does draw the selected server's load block (CPU, Memory, Disk, Up, the operating system).
- The dock's popovers: port, environment, upload progress.
- The server shell's full dock after setup (the input row and the server row) and its arrival: when the setup ends the mockup draws the server's row alone. The sheets of Shell ▸ Set Up bateri on “host” and Remove bateri from “host”, the dim note in a pane with no dock.
- Several windows: Move to New Window and moving out of the window open no window.
- Inside a floating pane: no split is drawn in the card; the motion of a new card and of minimizing is in the mockup, in the app a card appears and goes in one frame.
- System pages: the close question, the password, Undo Move (⌘Z), the macOS menu bar, the web view.

## Layout

```
index.html, stage.html, settings.html   the pages: the playground, one window, the Settings window
bateri/         bateri's window (everything shares `globalThis.BM`)
  themes.js       GENERATED by tools/dump-themes.sh: 28 themes + derived colours, from the app's own code
  theme.js        theme → CSS variables; a port of the colour rules, bit for bit (toward, step, dim_toward)
  dom.js          h()/svg(), colour names (T, P), text measuring
  tokens.js       BM.K: the window's measures (tabs.rs, tab_bar.rs…), effect names
  icons.js        the programs' marks
  content.js      a pane's content: shell blocks, Claude Code's screen, a view's definition
  search.js       the search panel and the paint of what it found (search_bar.rs)
  dockfx.js       the dock's arrival (dock_arrival)
  motion.js       the content's flow, the glide of the dock's height and the cursor (motion.rs)
  pane.js         grid, blocks, dock, context row, cursor, selection, scrollbar, effects
  window.js       the window: column / top tabs, tiles, cards, pane headers, split handles
  move.js         moving panes and tabs
  menus.js        right-click menus (tab_bar::tab_menu, group_menu, Tab Details)
  card.js         the card that shows over a tab (tabs.rs, tab_bar.rs)
  floating.js     floating panes and capsules
  zoom.js         pane zoom: the header's button, ⌥⌘., the zoom of two layers, the push
  apps-card.js    the card for programs missing on a new server
  server-setup.js the first connection's dock row: question, setup, end (dock.rs, footer.rs)
  upload-card.js  the upload card and the tab's fill (upload_card.rs, transfer_fill.rs)
  overview.js     Show All Tabs (overview.rs)
  palette.js      the command palette
  mock.js         BM.create: settings, events, keys, scenario, the postMessage bridge
  view.js         the window's zoom: pinch, ⌘+ ⌘− ⌘0, fitting (stage.html)
  kit.js          the design kit: section table, sliders, magnifier, remembering, copying the choice (stage.html)
  settings/       the Settings window (bateri/settings/README.md)
  demos/          examples the library shows; the library does not know them
    windows.js      sample windows: demo, real (a busy everyday window), and the identity
    recipes.js      what commands print, the words of an agent's screen
    scenes.js       floating pane and server card scenes
    containers-page.js  a program's view: the container list
  variants/       design trials of the window, each one file (bateri/variants/README.md)
pencere/        what the pens share: kit.js (element builder, icons, key caps), marks.js (the pens' tab marks),
                  pens.css (what they share: the tokens and the base of a pen's page), stage-pen.js (puts a pen's module in the stage)
<pen>/          a pen's own folder: <pen>.js is its drawing (an ES module, `export function <pen>(stage, moment)`
                  and `export const MOMENTS`, named like the pictures in the pen's docs/; the element of textpen also answers
                  `show(state)`, which a page that plays the pen drives it by, and so do ghpen's and browserpen's); <pen>.css is its own
                  looks (the module does not import it: a page links pencere/pens.css and then the <pen>.css of only the
                  pens it shows); its trials are in <pen>/variants/ (ghpen's moments that no picture is named for, and the
                  names its moments had, are in variants/moments.js: only the stage loads that, so a site does not carry it)
compare/bateri/ the mockup's side of the comparison with the app
tools/          the checks, the moments, the theme dump, screenshots, the theme sweep
```

The load order is the one in `stage.html`. Each file adds itself to `globalThis.BM`, so they work as plain `<script>`s and as `import '…/bateri/x.js'` in Vite or Astro.

## API

`bateri/` is the engine: it holds no sample window, no person's name and no command output; all of it is given from outside. `data` is `{ tabs, groups, sel }`, a function of `now` that returns it, or a name in `BM.demos`. `BM.term.identify({ user, host, home })` sets the identity, `BM.term.RECIPES` the commands' output, `BM.term.AGENT` the words of an agent's screen, `BM.term.guess.fn` builds a pane that was given no terminal of its own. `m.pause()` and `m.resume()` stop the clock while it is out of sight.

```js
const m = BM.create(hostElement, { data: 'demo', theme: 'bateri', settings: { 'font.size': 13 } });

m.set({ 'appearance.tab_position': 'top', 'appearance.split_style': 'lines' });
m.emit({ type: 'agent', tab: 'tests', state: 'waiting', msg: 'approve Bash: npm test' });
m.emit({ type: 'palette', page: 'themes' });
m.emit({ type: 'command', name: 'showAllTabs' });
m.find('checkout');
m.play([{ type: 'type', text: 'cargo build' }, { wait: 300 }, { type: 'run', exit: 1, ms: 2000 }], { loop: false });
m.on('change', state => …);   // 'settings', 'theme', 'palette', 'event', '*'
```

**Settings** are given with the keys and values of `settings.toml`:

- `appearance.theme`: a theme name or `system`.
- `appearance.tab_position`, `appearance.split_style`, `appearance.dim_unfocused_splits`, `appearance.tab_details`, `appearance.focus_frame`.
- `appearance.tab_running`: the running tab's line. `tail` (default), `tail_ring`, `breathe`. It stops under Reduce Motion.
- `appearance.tab_icons`, `appearance.tab_icon_colors`, `appearance.content_edge`, `appearance.minimized_panes` (`strip`, `top_right`).
- `font.family`, `font.size`, `font.line_height`.
- `terminal.cursor`, `terminal.cursor_radius`, `terminal.cursor_glow`, `terminal.cursor_blink`, `terminal.cursor_unfocused`, `terminal.scrollbar`.
- `motion.reduce_motion`, `motion.keypress`, `motion.erase`, `motion.dock_arrival`, `motion.cursor_motion`.
- `shell.ports`, `shell.python_env`, `shell.node_version`.

The `mock.*` keys are not app settings; they are the mockup's own:

- `mock.w`, `mock.h`;
- `mock.sidebar`, `mock.activity`, `mock.focused`;
- `mock.appearance` (the system's appearance when `theme = "system"`).

The defaults are one person's own settings (Menlo 14, line 1.2, cursor radius 0.05, glow 0, column, brand-coloured icons, `pop` / `shatter`). Two differ:

- `terminal.cursor_blink` defaults to `off`, so that a blinking cursor does not vanish from a picture.
- `motion.dock_arrival` is `ripple`: not in that person's file, the app's own default.

The app's own defaults are in `BM.APP_DEFAULTS`.

**Events** (`emit`):

| type | what it does |
|---|---|
| `agent` | A tab's agent state. Fields: `tab`, `state` (`working` / `waiting` / `done` / `failed` / `idle`), `msg`. |
| `type` | Types into the dock letter by letter. Fields: `text`, `tab`, `speed`. |
| `run` | Runs the dock's line or `cmd`: a block opens, output flows, it ends with `exit`. Fields: `cmd`, `out`, `exit`, `ms`. |
| `ssh` | Moves the pane to a remote session: the dock drops to the context row. Fields: `host`, `mark` (`production` / `staging` / `development`). |
| `exit` | Leaves the remote session. |
| `select`, `newTab`, `closeTab`, `split` | Tabs and splits. `split` takes `dir`. |
| `palette` | Opens the palette. Field: `page` (`root` / `tabs` / `themes` / `settings`). |
| `closePalette` | Closes the palette. |
| `appsCard` | The card for programs missing on a server. Field: `scene` (`ask`, `many`, `none`, `installing`, `failed`, `done`, `gone`). |
| `serverSetup` | The first connection to a server. Fields: `scene` (`login`, `ask`, `putting`, `done`, `plain`), `host`, `mark`, `tab`. `putting` goes on by itself: it fills, the end row stays, the server's shell arrives. |
| `command` | A menu command. Field: `name`. For example `floatPane`, `newFloatingPane`, `minimizeFloatingPane`, `toggleFloatingPanes`, `floatingScene`, `floatingClear`, `openSettings`, `toggleSidebar`, `toggleActivity`, `showAllTabs`, `find`, `findNext`, `zoomSplit`, `equalize`, `renameTab`, `newGroup`, `goWaiting`, `nextSplit`, `prevSplit`, `clear`, `pageUp`, `pageDown`. |
| `cmd` | As if ⌘ were held. Field: `on`. |
| `ports` | Ports listening in the dock. Field: `ports`. |
| `theme` | Changes the theme. |
| `set` | Changes a setting. Field: `patch`. |
| `theme-roles` | Changes the theme's roles. Field: `roles`. |

`play` plays each step in order. It does not go to the next step until typing and running have finished. `stop()` cuts the play short.

A server's load is in `remote.stats`: `{ cores, cpu, memUsed, memTotal, disk, uptime, os, levels }`. When it is not given a plausible sample is made from the server's name (`BM.term.statsOf`). The gauge at the right of the server's bar is drawn from it, as bateri's `[remote] stats` setting says (`alerts` is the default and draws nothing until a threshold is crossed; `sparkline` `cpu ▂▃▅▇▅▃▂▁ 23%  mem 61%`; `numbers`; `off`). In a narrow row the chart goes first, then everything but the worst value (`bateri/pane.js` `gauge`).

To turn a pane into a program's view give it `BM.term.view({ view: { program, title, place, face } })` (the `docker` tab in `bateri/demos/windows.js`).

## On another page

Two ways to put it on a page.

**An iframe** (the most isolated way; it works with a variant too):

```html
<iframe src="/mockup/stage.html?data=demo&pad=0" title="bateri"></iframe>
<script>
  frame.contentWindow.postMessage({ bateriMock: { play: [...], loop: true } }, '*');
  frame.contentWindow.postMessage({ bateriMock: { set: { 'appearance.theme': 'nord' } } }, '*');
  frame.contentWindow.postMessage({ bateriMock: { type: 'agent', tab: 'api', state: 'done' } }, '*');
  frame.contentWindow.postMessage({ bateriMock: { kit: true } }, '*');   // the design kit
</script>
```

The window sends its state back as `{ bateriMockState, from }`; the `kit` field says whether the kit is open.

**Directly**: load the `bateri/` files in order, then call `BM.create(el, { keys: false })`. Without `keys: false` the window listens to the page's keys.

## Checks

- `make check`: every `.js` parses; no personal data; no Turkish (a letter or a function word); every page of `tools/moments.txt` opens in headless Chrome with no uncaught error, console error, failed load or "no variant" warning.
- `make hooks`: installs the pre-push hook, which runs the same scans over every commit about to be pushed. Names of people, machines and private projects do not live in this repository, not even as a list of what to look for: the hook reads them from `maket-denylist` in the git common directory (one regular expression per line) and refuses to push without it.
- `make compare PEN=<pen> SHOTS=<the pen's pictures folder>`: draws each moment of the pen at the size of its picture and puts the two side by side in `target/compare/<pen>.html` (served; not committed), listing the pictures that have no moment and the moments that have no picture. `PNG=1` also shoots each pair as `<name>-original.png`, `<name>-new.png` and `<name>-pair.png` into `target/compare/<pen>/`. The address of a moment is the pen's own (`BM.pen.url`). `SCALE=1` is for pictures drawn at one pixel to a css pixel (the default 2 is a picture twice the pane's size, which every pen's current pictures are). `TAG=v2` writes into `target/compare/<pen>-v2/` and gives every file the suffix (`issue-pair-v2.png`), so a browser that kept an earlier run's pictures shows the new ones. `PALETTE=pen` draws the moments in the colours the pictures were drawn in (`compare/palettes.js`: the shot driver's dark and light palettes as themes; `stage.html?pen=…&theme=pen-dark`), which the sites and the windows never load. `SOURCE="<pen> <commit>, <date>"`, `KEPT="<differences left on purpose>"` and `LABELS="<label>|<label>"` head the page with the commit the pictures were made from and what is left. A pen's moment may wear the data its picture was shot with (toppen's `overview` carries the pen's fixture rows and figures), so that a count against the picture measures the drawing and not the sample data; what a site shows without a moment is the pen module's own sample data.
- `tools/moments.txt` lists every page and moment: each demo, each Settings page and scenario, every trial's every moment. `make moments OUT=<dir>` shoots them all (`tools/moments.sh`); two runs on the same files give the same bytes except where a picture draws by the clock.

## Refreshing the themes

When bateri's themes or colour rules change, run:

```sh
tools/dump-themes.sh ../bateri            # or a worktree; the second argument is the cargo target directory
```

The script copies an example program (`tools/dump_themes.rs`) into the checkout and runs it, then deletes it. The result is `bateri/themes.js`. Today's dump is from `1ea47e4`. Settings' fonts are refreshed the same way (`bateri/settings/README.md`).

## Trials

A design change is tried without copying the base: it is one file under `<project>/variants/` (see `bateri/variants/README.md`). It opens beside the base design for comparison.

## License

The mockup is under the Apache License 2.0 (`LICENSE`). The fonts embedded for the Settings window keep their own licenses, one file per family in `bateri/settings/licenses/` (`bateri/settings/README.md`).
