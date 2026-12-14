// lspen, a file browser in the pane: one frame (the bar with the path, the filter, the views and the two switches; the
// places at the side; the preview; the line at the foot) and four views of a folder in it: a list (Finder's), columns,
// a tree (an IDE's project panel) and icons. What is drawn, at which width, is what lspen's page (src/view/) draws; the
// folder is textpen's sample project, and every name, time and size here is made up.
import { h, esc } from "../pencere/kit.js";
import { paint, FILES } from "../textpen/textpen.js";

// lspen's own icons (src/assets/icons: Tabler's outline icons on a 24 grid, MIT).
const PATHS = {
  "arrow-left": ["M15 6l-6 6l6 6"],
  "arrow-right": ["M9 6l6 6l-6 6"],
  "chevron-up": ["M6 15l6 -6l6 6"],
  "chevron-right": ["M9 6l6 6l-6 6"],
  "chevron-down": ["M6 9l6 6l6 -6"],
  list: ["M9 6l11 0", "M9 12l11 0", "M9 18l11 0", "M5 6l0 .01", "M5 12l0 .01", "M5 18l0 .01"],
  columns: [
    "M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z",
    "M9.5 4v16",
    "M14.5 4v16",
  ],
  "list-tree": ["M9 6h11", "M12 12h8", "M15 18h5", "M5 6v.01", "M8 12v.01", "M11 18v.01"],
  "layout-grid": ["M4 4h6v6h-6z", "M14 4h6v6h-6z", "M4 14h6v6h-6z", "M14 14h6v6h-6z"],
  "layout-sidebar-left": [
    "M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z",
    "M9 4v16",
  ],
  "layout-sidebar-right": [
    "M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z",
    "M14 4l0 16",
  ],
  home: [
    "M5 12l-2 0l9 -9l9 9l-2 0",
    "M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7",
    "M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v6",
  ],
  folder: ["M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2"],
  "git-branch": [
    "M5 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
    "M5 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
    "M15 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
    "M7 8l0 8",
    "M9 18h6a2 2 0 0 0 2 -2v-5",
    "M14 14l3 -3l3 3",
  ],
  file: [
    "M14 3v4a1 1 0 0 0 1 1h4",
    "M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2z",
  ],
  "file-text": [
    "M14 3v4a1 1 0 0 0 1 1h4",
    "M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2",
    "M9 9l1 0",
    "M9 13l6 0",
    "M9 17l6 0",
  ],
  "brand-typescript": [
    "M15 17.5c.32 .32 .754 .5 1.207 .5h.543c.69 0 1.25 -.56 1.25 -1.25v-.25a1.5 1.5 0 0 0 -1.5 -1.5a1.5 1.5 0 0 1 -1.5 -1.5v-.25c0 -.69 .56 -1.25 1.25 -1.25h.543c.453 0 .887 .18 1.207 .5",
    "M9 12h4",
    "M11 12v6",
    "M21 19v-14a2 2 0 0 0 -2 -2h-14a2 2 0 0 0 -2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2 -2",
  ],
  markdown: [
    "M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-10",
    "M7 15v-6l2 2l2 -2v6",
    "M14 13l2 2l2 -2m-2 2v-6",
  ],
  json: [
    "M20 16v-8l3 8v-8",
    "M15 8a2 2 0 0 1 2 2v4a2 2 0 1 1 -4 0v-4a2 2 0 0 1 2 -2",
    "M1 8h3v6.5a1.5 1.5 0 0 1 -3 0v-.5",
    "M7 15a1 1 0 0 0 1 1h1a1 1 0 0 0 1 -1v-2a1 1 0 0 0 -1 -1h-1a1 1 0 0 1 -1 -1v-2a1 1 0 0 1 1 -1h1a1 1 0 0 1 1 1",
  ],
  "brand-npm": [
    "M1 8h22v7h-12v2h-4v-2h-6l0 -7",
    "M7 8v7",
    "M14 8v7",
    "M17 11v4",
    "M4 11v4",
    "M11 11v1",
    "M20 11v4",
  ],
  lock: [
    "M5 13a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v6a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-6",
    "M11 16a1 1 0 1 0 2 0a1 1 0 0 0 -2 0",
    "M8 11v-4a4 4 0 1 1 8 0v4",
  ],
  "brand-docker": [
    "M22 12.54c-1.804 -.345 -2.701 -1.08 -3.523 -2.94c-.487 .696 -1.102 1.568 -.92 2.4c.028 .238 -.32 1 -.557 1h-14c0 5.208 3.164 7 6.196 7c4.124 .022 7.828 -1.376 9.854 -5c1.146 -.101 2.296 -1.505 2.95 -2.46",
    "M5 10h3v3h-3l0 -3",
    "M8 10h3v3h-3l0 -3",
    "M11 10h3v3h-3l0 -3",
    "M8 7h3v3h-3l0 -3",
    "M11 7h3v3h-3l0 -3",
    "M11 4h3v3h-3l0 -3",
    "M4.571 18c1.5 0 2.047 -.074 2.958 -.78",
    "M10 16l0 .01",
  ],
  "brand-git": [
    "M15 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0",
    "M11 8a1 1 0 1 0 2 0a1 1 0 1 0 -2 0",
    "M11 16a1 1 0 1 0 2 0a1 1 0 1 0 -2 0",
    "M12 15v-6",
    "M15 11l-2 -2",
    "M11 7l-1.9 -1.9",
    "M13.446 2.6l7.955 7.954a2.045 2.045 0 0 1 0 2.892l-7.955 7.955a2.045 2.045 0 0 1 -2.892 0l-7.955 -7.955a2.045 2.045 0 0 1 0 -2.892l7.955 -7.955a2.045 2.045 0 0 1 2.892 0",
  ],
  "file-settings": [
    "M10 14a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
    "M12 10.5v1.5",
    "M12 16v1.5",
    "M15.031 12.25l-1.299 .75",
    "M10.268 15l-1.3 .75",
    "M15 15.803l-1.285 -.773",
    "M10.285 12.97l-1.285 -.773",
    "M14 3v4a1 1 0 0 0 1 1h4",
    "M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2",
  ],
  photo: [
    "M15 8h.01",
    "M3 6a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3v-12",
    "M3 16l5 -5c.928 -.893 2.072 -.893 3 0l5 5",
    "M14 14l1 -1c.928 -.893 2.072 -.893 3 0l3 3",
  ],
  "file-type-pdf": [
    "M14 3v4a1 1 0 0 0 1 1h4",
    "M5 12v-7a2 2 0 0 1 2 -2h7l5 5v4",
    "M5 18h1.5a1.5 1.5 0 0 0 0 -3h-1.5v6",
    "M17 18h2",
    "M20 15h-3v6",
    "M11 15v6h1a2 2 0 0 0 2 -2v-2a2 2 0 0 0 -2 -2h-1",
  ],
  // The kit's own marks, for the line of the drags out.
  close: ["M18 6l-12 12", "M6 6l12 12"],
  check: ["M5 12l5 5l10 -10"],
  warning: [
    "M12 9v4",
    "M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 1.636 -2.87l-8.106 -13.536a1.914 1.914 0 0 0 -3.274 0z",
    "M12 16h.01",
  ],
};
const ti = (name, size = 16) =>
  `<svg class="fp-i" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${PATHS[name].map((d) => `<path d="${d}"/>`).join("")}</svg>`;

// The page's sizes (src/view/lib/kit.lua SIZE), points: the bar, the line at the foot, a row of the list, the side, and
// the room the list keeps at the least (the preview goes first where it is short, then the side).
const SIZE = { bar: 44, status: 28, row: 28, side: 208, list: 380, previewLeast: 320 };

// What the page shows in a pane `w` wide (src/view/page.lua shown, preview_width): the side and the preview where the
// person kept them on and the room holds them, the preview 40% of what the side leaves (320 to 520), and the view the rest.
function fit(w, { side = true, preview = true } = {}) {
  const previewOn = preview && w >= SIZE.list + SIZE.previewLeast + (side ? SIZE.side : 0);
  const sideOn = side && w >= SIZE.list + SIZE.side;
  const pv = previewOn
    ? Math.max(SIZE.previewLeast, Math.min(Math.floor((w - (sideOn ? SIZE.side : 0)) * 0.4), 520))
    : 0;
  return { w, sideOn, previewOn, pv, room: w - (sideOn ? SIZE.side : 0) - pv };
}

// A file's kind (src/view/lib/kinds.lua): its icon and the role it is drawn in, by its name and else by its extension.
const BY_NAME = {
  dockerfile: ["brand-docker", "info"],
  ".gitignore": ["brand-git", "error"],
  "package.json": ["brand-npm", "error"],
  "package-lock.json": ["lock", "dim"],
};
const BY_EXT = {
  ts: ["brand-typescript", "info"],
  json: ["json", "warning"],
  md: ["markdown", "accent"],
  yaml: ["file-settings", "error"],
  yml: ["file-settings", "error"],
  png: ["photo", "accent"],
  jpg: ["photo", "accent"],
  svg: ["photo", "warning"],
  pdf: ["file-type-pdf", "error"],
  txt: ["file-text", "dim"],
};
const ext = (name) => (/^.+\.([^.]+)$/.exec(name) || [, ""])[1].toLowerCase();
const kindOf = (e) => {
  if (e.dir) return ["folder", "accent"];
  const name = e.name.toLowerCase();
  if (name.startsWith(".env")) return ["file-settings", "warning"];
  return BY_NAME[name] || BY_EXT[ext(name)] || ["file", "dim"];
};
// The words of the Kind column: "Folder", "Markdown", "PNG image", and "Document" for a name with no extension.
const WORDS = { ts: "TypeScript", json: "JSON", md: "Markdown", yaml: "YAML", png: "PNG image", jpg: "JPEG image", svg: "SVG image", pdf: "PDF document", txt: "Plain text" };
const kindWords = (e) => (e.dir ? "Folder" : WORDS[ext(e.name)] || (ext(e.name) ? `${ext(e.name).toUpperCase()} file` : "Document"));
// The icon of a name in the colour of its kind; an ignored name's is quiet.
const icon = (e, size = 16) => {
  const [name, tone] = kindOf(e);
  return `<i class="fp-g fp-g--${e.ignored ? "quiet" : tone}">${ti(name, size)}</i>`;
};
// What git says of a name in a colour (kinds.GIT_COLOR): a change the warning's, a name git does not know the success's.
const TONE = { M: "warning", U: "success" };

// The project's root, as the list shows it, the hidden names shown: folders first, then the names in the order of their
// letters. `git` is git's letter of a name, `inside` the strongest letter of what changed in a folder (a dot), `ignored`
// a name git ignores. A folder has no size of its own.
const ROOT = [
  { name: ".github", dir: true, hidden: true, at: "Nov 28" },
  { name: "docs", dir: true, inside: "U", at: "Nov 30" },
  { name: "node_modules", dir: true, ignored: true, at: "Today 09:12" },
  { name: "notes", dir: true, at: "Nov 21" },
  { name: "src", dir: true, inside: "M", at: "2 min ago" },
  { name: "worker", dir: true, at: "Yesterday" },
  { name: ".env", hidden: true, ignored: true, at: "Nov 12", size: "214 B" },
  { name: ".gitignore", hidden: true, at: "Nov 12", size: "48 B" },
  { name: "config.yaml", at: "Nov 28", size: "612 B" },
  { name: "Dockerfile", at: "Nov 20", size: "480 B" },
  { name: "package-lock.json", at: "Today 09:12", size: "88 KB" },
  { name: "package.json", git: "M", at: "2 min ago", size: "1.1 KB" },
  { name: "README.md", git: "M", at: "5 min ago", size: "2.4 KB" },
  { name: "tsconfig.json", at: "Nov 12", size: "402 B" },
];

// What git says of the folder at the foot of the page: the branch, how far it is ahead of its upstream, and how many names
// changed in the folder that is open and under it (`git status -- .`): in the project, format.ts, server.ts, products.ts,
// package.json, README.md and a new screenshot of the docs; one in docs, one in src/lib.
const GIT = { branch: "main", ahead: 1, behind: 0 };

const HOME = "/Users/you";
const LANTERN = `${HOME}/code/lantern`;

// A size in bytes as the page says it (src/view/lib/format.lua size).
const size = (bytes) =>
  bytes < 1000 ? `${bytes} B` : bytes < 10000 ? `${(bytes / 1000).toFixed(1)} KB` : `${Math.round(bytes / 1000)} KB`;

const SERVER_TS = `import { createServer } from "node:http";

const PORT = Number(process.env.PORT ?? 3000);

/** Answers with JSON. */
// Every price is in cents.
// Nothing here rounds.
function send(res, status: number, body: unknown) {
  res.end(JSON.stringify(body));
}

const server = createServer(async (req, res) => {
  if (req.method === "GET") {
    return send(res, 200, []);
  }
  send(res, 404, { error: \`no route for \${req.method}\` });
});

server.listen(PORT);`;
const TEXTS = { "src/server.ts": SERVER_TS, "src/lib/format.ts": FILES["src/lib/format.ts"].text };
const bytes = (path) => size((TEXTS[path] || (FILES[path] || {}).text || "").length);

// The same project as the tree shows it: [depth, entry, open]. A file says its size, git's letter is a badge, and a folder
// says nothing of what changed in it.
const TREE = [
  [0, { name: ".github", dir: true }, false],
  [0, { name: "docs", dir: true }, false],
  [0, { name: "node_modules", dir: true }, false],
  [0, { name: "notes", dir: true }, false],
  [0, { name: "src", dir: true }, true],
  [1, { name: "lib", dir: true }, true],
  [2, { name: "format.ts", git: "M", size: bytes("src/lib/format.ts") }],
  [2, { name: "orders.ts", size: bytes("src/lib/orders.ts") }],
  [1, { name: "routes", dir: true }, true],
  [2, { name: "products.ts", git: "U", size: bytes("src/routes/products.ts") }],
  [2, { name: "refunds.ts", size: bytes("src/routes/refunds.ts") }],
  [1, { name: "server.ts", git: "M", size: bytes("src/server.ts"), path: "src/server.ts" }],
  [0, { name: "worker", dir: true }, false],
  ...ROOT.filter((e) => !e.dir).map((e) => [0, { name: e.name, git: e.git, size: e.size }]),
];

// An icon button of the kit (`u:icon_button`, compact: 22 a side): its tip is its label and its key; `on` is a switch that
// is on (the accent), `off` one that cannot be pressed now (faint).
const ib = (name, tip, { on = false, off = false } = {}) =>
  `<span class="fp-ib${on ? " is-on" : ""}${off ? " is-off" : ""}" title="${esc(tip)}">${ti(name, 13)}</span>`;

// The bar over every view (src/view/parts/bar.lua): back, forward and the enclosing folder; the path from the root as
// far as its room holds it, the last part bold; the filter; the four views in their one order (one button in a pane under
// 640); the switches of the side and the preview, on where they are shown.
function bar(view, { here = LANTERN, layout }) {
  const narrow = layout.w < 640;
  const filterW = narrow ? 150 : 190;
  const parts = [{ name: "Root", len: 1 }, ...here.split("/").filter(Boolean).map((p) => ({ name: p, len: p.length }))];
  // As many of the last parts as the room holds: about 7 points a letter, and the padding and the arrow.
  const room = Math.max(layout.w - (narrow ? 0 : 150) - 3 * 30 - filterW - 2 * 30 - 120, 80);
  let first = parts.length - 1;
  for (let i = parts.length - 1, used = 0; i >= 0; i--) {
    const take = parts[i].len * 7 + 26;
    if (used + take > room && i < parts.length - 1) break;
    used += take;
    first = i;
  }
  const path = parts
    .slice(first)
    .map((p, i, all) => `<span class="fp-seg${i === all.length - 1 ? " is-here" : ""}">${esc(p.name)}</span>`)
    .join(`<i class="fp-sep">${ti("chevron-right", 12)}</i>`);
  const VIEWS = [
    ["list", "List", "list"],
    ["columns", "Columns", "columns"],
    ["tree", "Tree", "list-tree"],
    ["icons", "Icons", "layout-grid"],
  ];
  const current = VIEWS.find(([k]) => k === view);
  const views = narrow
    ? ib(current[2], `View: ${current[1]}`)
    : VIEWS.map(([k, t, i]) => ib(i, `${t} view`, { on: k === view })).join("");
  return `
    <div class="fp-tb">
      ${ib("arrow-left", "Back ⌘←")}${ib("arrow-right", "Forward ⌘→", { off: true })}${ib("chevron-up", "Enclosing folder ⌘↑")}
      <div class="fp-path">${path}</div>
      <div class="fp-field" style="width:${filterW}px"><span>${narrow ? "Filter this folder" : "Filter this folder ⌘F"}</span></div>
      <div class="fp-views">${views}</div>
      ${ib("layout-sidebar-left", "Places ⌘B", { on: layout.sideOn })}${ib("layout-sidebar-right", "Preview ⇧⌘V", { on: layout.previewOn })}
    </div>`;
}

// The machines the page runs on, as its side says them (src/program/places.luau): the user and the home, the usual folders
// of the home that are there, the projects (the git repositories the person was in lately) and the disk, the share of it
// used and the words. A server's page also says the user and the host first at its foot.
const MAC = {
  user: "you",
  home: HOME,
  places: ["Desktop", "Documents", "Downloads", "Pictures"],
  projects: ["lantern", "atlas-api", "website", "dotfiles"].map((p) => [p, `${HOME}/code/${p}`]),
  disk: [57, "212 GB free of 494 GB"],
};
const PROD = { host: "prod-eu-1", user: "deploy", home: "/home/deploy", places: [], projects: [], disk: [58, "418 GB free of 984 GB"] };
const RASP = { host: "rasp", user: "you", home: "/home/you", places: ["Downloads"], projects: [], disk: [55, "1.6 TB free of 3.6 TB"] };

// The side (src/view/parts/side.lua): the home folder and the usual folders in it, the projects and the room the disk has
// (a section with nothing in it is not drawn). The folder that is open is marked where it is one of them; `over` is the
// one what is dragged is over.
function side({ here = LANTERN, over = null, machine = MAC } = {}) {
  const place = (ic, name, path) => {
    const on = path === here;
    return `<span class="fp-pl${on ? " is-on" : ""}${over === name ? " fp-over" : ""}">${ti(ic, 16)}<span class="pn-cut">${esc(name)}</span></span>`;
  };
  const projects = machine.projects.length
    ? `<div class="fp-h">PROJECTS</div>
        ${machine.projects.map(([p, path]) => place("git-branch", p, path)).join("")}`
    : "";
  return `
    <div class="fp-side">
      <div class="fp-places">
        <div class="fp-h">PLACES</div>
        ${place("home", machine.user, machine.home)}${machine.places.map((p) => place("folder", p, `${machine.home}/${p}`)).join("")}
        ${projects}
      </div>
      <div class="fp-disk">
        <div class="fp-disk-bar"><i style="width:${machine.disk[0]}%"></i></div>
        <div class="fp-disk-w">${machine.disk[1]}</div>
      </div>
    </div>`;
}

// git's letter of a name, or the dot of a folder that has a change inside.
const gitCell = (e) =>
  `<span class="fp-c-git">${e.git ? `<b class="fp-t-${TONE[e.git]}">${e.git}</b>` : e.inside ? `<em class="fp-dot fp-t-${TONE[e.inside]}"></em>` : ""}</span>`;

// A row of the list or of a column (src/view/parts/list.lua row_of): the kind's icon, the name (a hidden one dim, an
// ignored one quiet with the word after it), git's letter, and the columns the room has (a column has none, and a
// folder in it says it goes on with an arrow).
function row(e, cols, { compact = false, cls = "" } = {}) {
  const cells = cols
    .map(([k]) => `<span class="fp-c-${k}">${k === "at" ? e.at : k === "size" ? (e.dir ? "" : e.size) : kindWords(e)}</span>`)
    .join("");
  return `<div class="fp-r${cls}${e.ignored ? " fp-ign" : e.hidden ? " fp-hid" : ""}">${icon(e)}<span class="pn-cut fp-n">${esc(e.name)}</span>${e.ignored ? `<span class="fp-tag">ignored</span>` : ""}${gitCell(e)}${compact && e.dir ? `<i class="fp-more">${ti("chevron-right", 12)}</i>` : ""}${cells}</div>`;
}

// The list: a head whose names sort (by name, up, here) and the columns after the name that its room has: Modified from
// 380 points, Size from 520, Kind from 660.
function list(entries, { cursor = null, room, drag = null, marks = [] } = {}) {
  const cols = [
    ["at", "Modified", 380],
    ["size", "Size", 520],
    ["kind", "Kind", 660],
  ].filter(([, , need]) => room >= need);
  const head = `<div class="fp-lh"><span class="fp-c-ic"></span><span class="fp-c-name is-sort">Name${ti("chevron-up", 12)}</span><span class="fp-c-git"></span>${cols.map(([k, t]) => `<span class="fp-c-${k}">${t}</span>`).join("")}</div>`;
  const rows = entries
    .map((e) => {
      const carried = drag && drag.names.includes(e.name);
      const cls = `${e.name === cursor ? " is-on" : carried || marks.includes(e.name) ? " is-marked" : ""}${carried ? " fp-carried" : ""}${drag && drag.over === e.name ? " fp-over" : ""}`;
      return row(e, cols, { cls });
    })
    .join("");
  return `<div class="fp-list">${head}<div class="fp-rows">${rows}</div></div>`;
}

// The tree (the kit's `u:tree`, compact: rows 22 high, a level 12 in with its guide, the arrow, the icon in the colour of
// its kind and the name in its own); a file says its size, and git's letter is a badge in its tone.
function tree(sel) {
  const rows = TREE.map(([d, e, open]) => {
    const on = (e.path || e.name) === sel;
    const guides = Array.from({ length: d }, () => `<i class="fp-lv"></i>`).join("");
    const arrow = e.dir ? ti(open ? "chevron-down" : "chevron-right", 12) : "";
    return `<span class="fp-t${on ? " is-on" : ""}">${guides}<i class="fp-arr">${arrow}</i>${icon(e, 12)}<span class="pn-cut fp-n">${esc(e.name)}</span>${e.size ? `<span class="fp-hint">${e.size}</span>` : ""}${e.git ? `<b class="fp-badge fp-t-${TONE[e.git]}">${e.git}</b>` : ""}</span>`;
  }).join("");
  return `<div class="fp-tree"><div class="fp-trows">${rows}</div></div>`;
}

// The preview's head (src/view/parts/preview.lua head, meta): the icon and the name, and under them the size, the pages
// of a PDF or the size of a picture, when it changed, and its mode and owner.
function previewHead(e, meta) {
  const parts = [...(e.dir ? [] : [e.size]), ...meta, `Modified ${e.at}`, ...(e.dir ? [] : ["0644 you"])];
  return `
    <div class="fp-ph">
      <div class="fp-pt">${icon({ name: e.name, dir: e.dir }, 18)}<b class="pn-cut">${esc(e.name)}</b></div>
      <div class="fp-meta pn-cut">${parts.join("  ·  ")}</div>
    </div>`;
}

function readme() {
  return `
    <div class="fp-pv">
      ${previewHead({ name: "README.md", size: "2.4 KB", at: "5 min ago" }, [])}
      <div class="fp-md">
        <h1>lantern</h1>
        <p>A small shop API: products, orders and refunds, in TypeScript on Node.</p>
        <h2>Run it</h2>
        <pre>npm install
npm run dev</pre>
        <p>The server listens on <code>PORT</code>, 3000 unless it is set. Every price is in cents, and nothing rounds until a receipt is printed.</p>
        <h2>Layout</h2>
        <ul><li><code>src/routes/</code> what each address answers</li><li><code>src/lib/</code> prices, orders and the money in between</li><li><code>worker/</code> the mailer that sends receipts</li></ul>
      </div>
    </div>`;
}

// A folder the cursor is on: what it is, and no more until it is opened.
function folderPreview(e) {
  return `
    <div class="fp-pv">
      ${previewHead({ name: e.name, dir: true, at: e.at }, [])}
      <div class="fp-words"><span>Folder</span><em>Open it to see what is in it</em></div>
    </div>`;
}

// Text and code in an editor that cannot be written in, coloured by its language: the numbers of the lines and the lines.
function code(path) {
  const text = TEXTS[path].replace(/\n$/, "").split("\n");
  const body = text
    .map((l, i) => `<div class="fp-l"><span class="fp-ln">${i + 1}</span><span class="fp-tx">${paint(l, "ts") || " "}</span></div>`)
    .join("");
  return `
    <div class="fp-pv">
      ${previewHead({ name: path.split("/").pop(), size: bytes(path), at: "2 min ago" }, [])}
      <div class="fp-code">${body}</div>
    </div>`;
}

// The line at the foot (src/view/parts/status.lua): on a server the user and the host in the info's colour; how many names
// the folder has, how many are marked, what git says of it (in the warning's colour where something changed; nothing in a
// folder git does not know); and the keys a person starts with. Under 520 points only the count and the commands' key
// are left.
function status({ w, items, marked = 0, changed, git = GIT, remote = null }) {
  const narrow = w < 520;
  const line = git
    ? [git.branch, git.ahead ? `↑${git.ahead}` : "", git.behind ? `↓${git.behind}` : "", changed ? `${changed} changed` : ""]
        .filter(Boolean)
        .join("  ")
    : "";
  const hints = narrow
    ? [["F1", "Commands"]]
    : [
        ["Enter", "Open"],
        ["F1", "Commands"],
        ["⌘?", "Keys"],
      ];
  return `
    <div class="pn-keys fp-st">
      ${remote ? `<span class="fp-t-info">${esc(remote)}</span>` : ""}<span>${items}</span>
      ${marked ? `<span class="fp-t-info">${marked} marked</span>` : ""}
      ${narrow || !git ? "" : `<span class="${changed ? "fp-t-warning" : ""}">${line}</span>`}
      <span class="pn-sp"></span>
      ${hints.map(([k, t]) => `<span>${k}  ${t}</span>`).join("")}
    </div>`;
}

// The project's docs: pictures, a PDF and notes, all made up. A picture or a PDF has a small picture of itself in the tiles.
const DOCS = [
  { name: "screenshots", dir: true, at: "Nov 30" },
  { name: "api-guide.pdf", at: "Nov 30", size: "1.2 MB", thumb: "pdf" },
  { name: "architecture.png", at: "Nov 30", size: "184 KB", thumb: "diagram" },
  { name: "checkout-flow.png", git: "U", at: "Today 11:40", size: "96 KB", thumb: "flow" },
  { name: "cover.jpg", at: "Nov 28", size: "412 KB", thumb: "cover" },
  { name: "logo.svg", at: "Nov 21", size: "2.1 KB", thumb: "logo" },
  { name: "notes.txt", at: "Nov 21", size: "640 B" },
  { name: "release-notes.md", at: "Nov 28", size: "3.1 KB" },
];
const byName = (list, name) => list.find((e) => e.name === name);

// A picture is drawn whole in the room it has (the kit's `fit("contain")`), on the preview's own ground.
function diagram() {
  const box = (x, y, w, label, sub) =>
    `<g><rect x="${x}" y="${y}" width="${w}" height="64" rx="10" fill="#f4f6fa" stroke="#9aa7bd" stroke-width="2"/><text x="${x + w / 2}" y="${y + 30}" text-anchor="middle" font-size="19" font-weight="600" fill="#1f2937">${label}</text><text x="${x + w / 2}" y="${y + 50}" text-anchor="middle" font-size="13" fill="#5b6576">${sub}</text></g>`;
  const arrow = (x1, y1, x2, y2) =>
    `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="#6b7a92" stroke-width="2" marker-end="url(#a)"/>`;
  const svg = `<svg viewBox="0 0 800 500" xmlns="http://www.w3.org/2000/svg" font-family="Inter, system-ui, sans-serif">
    <defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#6b7a92"/></marker></defs>
    <rect width="800" height="500" fill="#ffffff"/>
    <text x="40" y="52" font-size="24" font-weight="700" fill="#111827">lantern</text>
    <text x="40" y="78" font-size="14" fill="#6b7280">how a request goes</text>
    ${box(60, 140, 170, "web", "the shop's pages")}${box(315, 140, 170, "api", "src/server.ts")}${box(570, 140, 170, "db", "orders, prices")}
    ${box(315, 330, 170, "worker", "receipts by mail")}
    ${arrow(230, 172, 312, 172)}${arrow(485, 172, 567, 172)}${arrow(400, 204, 400, 326)}
    <rect x="40" y="440" width="720" height="1" fill="#e5e7eb"/><text x="40" y="472" font-size="12" fill="#9ca3af">every price in cents</text>
  </svg>`;
  return svg;
}

function picture() {
  return `
    <div class="fp-pv">
      ${previewHead(byName(DOCS, "architecture.png"), ["1600 × 1000"])}
      <div class="fp-pic">${diagram()}</div>
    </div>`;
}

// A page of a PDF, as the kit draws one (`image(name):page(n)`): the page whole in its room, the way to the others under it.
function pdf() {
  const line = (w) => `<i class="fp-pl-l" style="width:${w}%"></i>`;
  return `
    <div class="fp-pv">
      ${previewHead(byName(DOCS, "api-guide.pdf"), ["14 pages"])}
      <div class="fp-pdf">
        <div class="fp-sheet">
          <div class="fp-sheet-k">2  Orders</div>
          <div class="fp-sheet-p">An order holds what was bought and what was paid, in cents. It is made once and only its status changes after.</div>
          <div class="fp-sheet-h">2.1  Making an order</div>
          <div class="fp-sheet-c">POST /orders
{ "items": [{ "id": "lamp-04", "count": 2 }] }</div>
          <div class="fp-sheet-p">The answer is the order with its id and total. A product that is gone makes no order, and says which.</div>
          <div class="fp-sheet-h">2.2  Refunds</div>
          <div class="fp-sheet-p">A refund is of a paid order, whole or in part, and never more than was paid.</div>
          ${line(92)}${line(86)}${line(64)}
          <div class="fp-sheet-n">2</div>
        </div>
      </div>
      <div class="fp-pages">${ib("arrow-left", "Previous page ⇧⌘↑")}<span>Page 2 of 14</span>${ib("arrow-right", "Next page ⇧⌘↓")}</div>
    </div>`;
}

// Columns (src/view/parts/columns.lua): the folders on the way to the open one, 230 points each, as many as the room
// holds with the open folder last (it takes the rest, and the keyboard). A column before it is read with no word of git's
// and has its cursor on the folder the way goes through.
function columns(room) {
  const src = [{ name: "lib", dir: true }, { name: "routes", dir: true }, { name: "server.ts" }];
  const lib = [{ name: "format.ts", git: "M" }, { name: "orders.ts" }];
  const way = [
    [ROOT.map(({ name, dir, hidden }) => ({ name, dir, hidden })), "src"],
    [src, "lib"],
  ];
  const fits = Math.max(Math.floor(room / 230), 1) - 1;
  const before = fits > 0 ? way.slice(-fits) : [];
  const col = (entries, cursor, open) =>
    `<div class="fp-col${open ? " is-open" : ""}"><div class="fp-rows">${entries.map((e) => row(e, [], { compact: true, cls: e.name === cursor ? " is-on" : "" })).join("")}</div></div>`;
  return `<div class="fp-cols">${before.map(([e, c]) => col(e, c, false)).join("")}${col(lib, "format.ts", true)}</div>`;
}

// Icons (src/view/parts/tiles.lua): a tile 104 points square for each name, the kind's icon or a small picture of the
// file (a picture, a page of a PDF) over the name and git's letter.
const THUMBS = {
  diagram,
  pdf: () =>
    `<svg viewBox="0 0 80 104"><rect width="80" height="104" fill="#fff"/><rect x="9" y="10" width="34" height="6" rx="1" fill="#1f2937"/>${[24, 31, 38, 52, 59, 66, 80, 87].map((y, i) => `<rect x="9" y="${y}" width="${[62, 58, 40, 62, 55, 30, 60, 44][i]}" height="3" rx="1" fill="#cbd5e1"/>`).join("")}<rect x="9" y="44" width="62" height="5" rx="1" fill="#eef2f7"/></svg>`,
  flow: () =>
    `<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#f3f4f6"/><rect width="160" height="14" fill="#111827"/><rect x="8" y="22" width="70" height="70" rx="4" fill="#fff"/><rect x="84" y="22" width="68" height="32" rx="4" fill="#fff"/><rect x="84" y="60" width="68" height="32" rx="4" fill="#fff"/><rect x="14" y="30" width="40" height="5" rx="2" fill="#9ca3af"/><rect x="14" y="76" width="58" height="10" rx="3" fill="#2563eb"/></svg>`,
  cover: () =>
    `<svg viewBox="0 0 160 84"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6c38b"/><stop offset="1" stop-color="#f2e2c4"/></linearGradient></defs><rect width="160" height="84" fill="url(#sky)"/><circle cx="118" cy="30" r="12" fill="#fff4dc"/><path d="M0 62 Q40 40 80 58 T160 50 V84 H0Z" fill="#7c8f6a"/><path d="M0 72 Q50 56 100 70 T160 66 V84 H0Z" fill="#4f6146"/></svg>`,
  logo: () =>
    `<svg viewBox="0 0 80 80"><rect width="80" height="80" rx="18" fill="#1d2433"/><rect x="34" y="14" width="12" height="6" rx="2" fill="#d9b063"/><rect x="26" y="22" width="28" height="38" rx="8" fill="none" stroke="#d9b063" stroke-width="4"/><circle cx="40" cy="41" r="7" fill="#f3d48a"/><rect x="30" y="62" width="20" height="5" rx="2" fill="#d9b063"/></svg>`,
};
function icons(sel) {
  const tiles = DOCS.map((e) => {
    const art = e.thumb ? `<div class="fp-thumb">${THUMBS[e.thumb]()}</div>` : `<div class="fp-thumb">${icon(e, 36)}</div>`;
    const git = e.git ? `<b class="fp-t-${TONE[e.git]}">${e.git}</b>` : "";
    return `<div class="fp-tile${e.name === sel ? " is-on" : ""}">${art}<span class="fp-tn"><span class="pn-cut">${esc(e.name)}</span>${git}</span></div>`;
  }).join("");
  return `<div class="fp-tiles">${tiles}</div>`;
}

// What the drags out of the view come to, as the one line above the line of keys (it is never more than one, and the
// drags that go at once share it): while they go, one bar and one Stop; after them, what became of them. What went
// whole is "Sent" in the success tone with a check, and goes by itself after a few seconds; what is amiss (left out,
// failed, stopped) is in the warning or error tone with a mark, stays until the next drag out takes its place, and has
// the cross for whoever wants it gone. The bar is the accent's, the tone is a word of the theme's.
function strip({ tone, head, lines = [], bar = null, stop = false }) {
  const progress = bar === null ? "" : `<div class="fp-out-bar" role="progressbar"><i style="width:${bar}%"></i></div>`;
  const list = lines.map((l) => `<span class="fp-out-l">${esc(l)}</span>`).join("");
  const mark = tone === "ok" ? ti("check", 14) : tone === "info" ? "" : ti("warning", 14);
  const lead = mark === "" ? "" : `<span class="fp-out-i">${mark}</span>`;
  const action = stop
    ? `<span class="fp-out-btn">Stop</span>`
    : `<span class="fp-ib" title="Close">${ti("close", 13)}</span>`;
  return `<div class="fp-out fp-out--${tone}">${lead}<div class="fp-out-w"><span class="fp-out-h">${esc(head)}</span>${progress}${list}</div>${action}</div>`;
}

// What goes with the pointer while names are dragged in the view: the carry's own card (bateri's: 30 high, 12 in, the
// end of a long line faded, 14 from the pointer), the names it carries on it, and a plus where alt makes it a copy.
// It is the same card the system's drag shows when the pointer leaves the view.
function dragCard({ x, y, names, copy }) {
  const many = names.length > 1;
  const first = { name: names[0] };
  const words = many ? `${names.length} items` : names[0];
  const stack = many ? `<span class="fp-dc-stack">${icon(first, 15)}</span>` : icon(first, 15);
  const hand = `<svg class="fp-hand" viewBox="0 0 24 24" width="22" height="22"><path d="M8 13v-6a1.5 1.5 0 0 1 3 0v5M11 11.5v-6a1.5 1.5 0 0 1 3 0v6M14 11.5v-4a1.5 1.5 0 0 1 3 0v6.5a6 6 0 0 1 -6 6h-1.2a6 6 0 0 1 -4.9 -2.6l-2.6 -3.9a1.6 1.6 0 0 1 2.5 -2l1.2 1.4v-3.4a1.5 1.5 0 0 1 3 0" fill="var(--bt-bg)" stroke="var(--bt-fg)" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  return `<div class="fp-drag" style="left:${x}px;top:${y}px">${hand}<div class="fp-dc">${stack}<span class="fp-dc-w">${esc(words)}</span>${copy ? `<b class="fp-dc-plus">+</b>` : ""}</div></div>`;
}

// ── Names that go from one pane to another ──
// Two panes of one window, side by side: names dragged from one lspen to another (moved on one machine, copied between
// two), a file let go on a terminal, and files and folders from Finder. Whatever comes of it is said in the pane that
// takes them, on the line of the drags out, and nowhere else.

// The pointer of the system's drag once it has left the view: the arrow, and the plus of a copy on it, over the carry's card
// (the card the view's own drag shows, 14 from the pointer). Only what takes a copy, or another machine, shows the plus.
const ARROW = `<svg class="fp-arrow" viewBox="0 0 20 24" width="20" height="24" aria-hidden="true"><path d="M2 1.5v17.4l4.3-4.2 2.9 6.8 2.8-1.2-2.9-6.6h6z" fill="#000" stroke="#fff" stroke-width="1.3" stroke-linejoin="round"/></svg>`;
const PLUS = `<svg class="fp-arrow-plus" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="#2fb84f" stroke="#fff" stroke-width="1.2"/><path d="M8 4.4v7.2M4.4 8h7.2" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/></svg>`;
function systemDrag({ x, y, first, count, copy }) {
  const many = count > 1;
  const stack = many ? `<span class="fp-dc-stack">${icon(first, 15)}</span>` : icon(first, 15);
  return `<div class="fp-drag" style="left:${x}px;top:${y}px"><div class="fp-dc">${stack}<span class="fp-dc-w">${esc(many ? `${count} items` : first.name)}</span></div>${ARROW}${copy ? PLUS : ""}</div>`;
}

// A question of the page (the kit's dialog, layers.luau): a scrim over the whole page and a card 420 wide (at most the page
// less 16 each side) a fifth of the page down (at most 140), the title, the words and the answers at its end. The keyboard
// starts on the first answer, the primary one, with the ring; Enter answers it, and never the dangerous one.
function question({ w, h: height, title, words, answers }) {
  const width = Math.min(420, Math.max(w - 32, 120));
  const top = Math.max(Math.min(height * 0.18, 140), 16);
  const buttons = answers
    .map(([words, tone], i) => `<span class="fp-btn${tone ? ` fp-btn--${tone}` : ""}${i === 0 ? " is-focus" : ""}">${esc(words)}</span>`)
    .join("");
  return `<div class="fp-scrim"></div><div class="fp-ask" role="alertdialog" style="left:${(w - width) / 2}px;top:${top}px;width:${width}px"><div class="fp-ask-t">${esc(title)}</div><div class="fp-ask-m">${esc(words)}</div><div class="fp-ask-row">${buttons}</div></div>`;
}

// The folders of these moments. On this computer: the downloads, three screenshots to go into the project's docs.
const DOWNLOADS = [
  { name: "invoices", dir: true, at: "Dec 2" },
  { name: "checkout-1.png", at: "Today 10:02", size: "212 KB" },
  { name: "checkout-2.png", at: "Today 10:03", size: "198 KB" },
  { name: "checkout-3.png", at: "Today 10:04", size: "236 KB" },
  { name: "inter-4.1.zip", at: "Nov 30", size: "4.8 MB" },
  { name: "lantern-q4.pdf", at: "Dec 1", size: "1.3 MB" },
  { name: "notes-call.txt", at: "Yesterday", size: "1.9 KB" },
];
const SHOTS = ["checkout-1.png", "checkout-2.png", "checkout-3.png"];
const without = (entries, names) => entries.filter((e) => !names.includes(e.name));
// On prod-eu-1: where the shop runs (no git there), its logs and what it serves.
const SRV = "/srv/lantern";
const SERVED = [
  { name: "backups", dir: true, at: "Dec 1" },
  { name: "logs", dir: true, at: "Today 11:58" },
  { name: "public", dir: true, at: "Nov 30" },
  { name: "releases", dir: true, at: "Today 09:40" },
  { name: "shared", dir: true, at: "Nov 12" },
  { name: ".env", hidden: true, at: "Nov 12", size: "320 B" },
  { name: "Caddyfile", at: "Nov 20", size: "318 B" },
  { name: "compose.yaml", at: "Nov 28", size: "1.4 KB" },
];
const LOGS = [
  { name: "access.log", at: "Today 11:58", size: "18 MB" },
  { name: "access.log.1.gz", at: "Yesterday", size: "4.1 MB" },
  { name: "error.log", at: "Today 11:57", size: "412 KB" },
  { name: "error.log.1.gz", at: "Yesterday", size: "96 KB" },
  { name: "worker.log", at: "Today 11:40", size: "2.3 MB" },
];
const PUBLIC = [
  { name: "docs", dir: true, at: "Today 12:06" },
  { name: "fonts", dir: true, at: "Nov 20" },
  { name: "favicon.svg", at: "Nov 20", size: "1.2 KB" },
  { name: "index.html", at: "Nov 30", size: "6.4 KB" },
  { name: "robots.txt", at: "Nov 12", size: "68 B" },
];
// On rasp: the shop's database, dumped every night.
const BACKUPS = [
  { name: "lantern-db-1208.dump", at: "Dec 8", size: "238 GB" },
  { name: "lantern-db.dump", at: "Today 04:00", size: "240 GB" },
  { name: "photos-2025.tar", at: "Nov 3", size: "96 GB" },
];

// The parts of a pane of these moments: the machine, the folder and its names, where the cursor is, what is marked and
// what is carried; what the drag is over, the pointer, the line of the drags and a question.
const MOVE = { machine: MAC, here: `${HOME}/Downloads`, entries: DOWNLOADS, git: null, cursor: "checkout-3.png" };
const INTO = { machine: MAC, here: `${LANTERN}/docs`, entries: DOCS, changed: 1, cursor: "architecture.png" };
const COPY = { machine: MAC, here: LANTERN, entries: ROOT, cursor: "docs" };
const ONTO = { machine: PROD, here: SRV, entries: SERVED, git: null, cursor: "Caddyfile" };
// Where the pointer is over the folder of the first row (screenshots) and of the third (public).
const AT_ROW = (row) => ({ x: 300, y: 89 + row * SIZE.row });
const LEFT_OUT = ["docs/notes/draft.key could not be read on this computer", "docs/build.sock could not be read on this computer"];
const CARRY = {
  "carry-over-move": {
    from: { ...MOVE, drag: { names: SHOTS }, marked: 3 },
    to: { ...INTO, drag: { names: [], over: "screenshots" }, pointer: { ...AT_ROW(0), first: { name: SHOTS[0] }, count: 3 } },
  },
  "carry-moving": {
    from: { ...MOVE, entries: without(DOWNLOADS, SHOTS.slice(0, 1)), marks: SHOTS.slice(1), marked: 2 },
    to: { ...INTO, strip: { tone: "info", head: "Moving 3 items", bar: 33, stop: true } },
  },
  "carry-asked": {
    from: { ...MOVE, marks: SHOTS, marked: 3 },
    to: { ...INTO, ask: { title: "A name is taken", words: "checkout-2.png is there already.", answers: [["Keep both", "primary"], ["Replace", "danger"], ["Skip"]] } },
  },
  "carry-moved": {
    from: { ...MOVE, entries: without(DOWNLOADS, SHOTS), cursor: "inter-4.1.zip" },
    to: { ...INTO, strip: { tone: "ok", head: "Moved 3 items" } },
  },
  "carry-over-copy": {
    from: { ...COPY, drag: { names: ["docs"] } },
    to: { ...ONTO, drag: { names: [], over: "public" }, pointer: { ...AT_ROW(2), first: { name: "docs", dir: true }, count: 1, copy: true } },
  },
  "carry-copying": { from: COPY, to: { ...ONTO, strip: { tone: "info", head: "Copying docs", bar: 46, stop: true } } },
  "carry-copied-left-out": { from: COPY, to: { ...ONTO, strip: { tone: "warn", head: "Copied docs — 2 left out", lines: LEFT_OUT } } },
  "carry-stopped": {
    from: COPY,
    to: { ...ONTO, strip: { tone: "warn", head: "Stopped", lines: ["docs was not whole, so nothing of it was left in public."] } },
  },
  // The pane the names came from is closed: the one that took them has the tab.
  "carry-source-closed": {
    to: {
      ...ONTO,
      cursor: "public",
      preview: folderPreview(byName(SERVED, "public")),
      strip: { tone: "bad", head: "docs did not come: its pane closed", lines: ["Nothing of it was left in public."] },
    },
  },
  // Between two servers a file waits whole on this computer on its way, so this computer's free room less 1 GiB is the
  // most that can go (212 GB free, as its side says in the other moments). Neither pane is this computer's, so the line
  // says both numbers.
  "carry-too-big": {
    from: { machine: RASP, here: "/home/you/dumps", entries: BACKUPS, git: null, cursor: "lantern-db.dump" },
    to: {
      ...ONTO,
      strip: {
        tone: "bad",
        head: "lantern-db.dump, 240 GB, is too big to go between computers now",
        lines: [
          "Between two computers a file waits whole on this computer.",
          "At most 211 GB can go: this computer's 212 GB free less 1 GiB.",
          "Nothing of it was left in backups.",
        ],
      },
    },
  },
  // A file of the server let go on a shell of this computer: it is copied into the shell's folder, and bateri's own line
  // over the terminal says where it went (the terminal's pane is the window's, not the page's).
  "carry-to-terminal": { from: { ...ONTO, here: `${SRV}/logs`, entries: LOGS, cursor: "error.log" } },
  // Files from Finder let go on the page: the same line, its bar and its Stop, where the foot had "Adding 2 of 4".
  "finder-in-strip": {
    to: { ...COPY, cursor: "README.md", preview: readme(), strip: { tone: "info", head: "Copying 4 items", bar: 58, stop: true } },
  },
  // A folder from Finder let go on a page on a server: it goes up whole, and shows in the list once it is all there.
  "folder-in-server": {
    to: {
      ...ONTO,
      here: `${SRV}/public`,
      entries: PUBLIC,
      cursor: "docs",
      preview: folderPreview(byName(PUBLIC, "docs")),
      strip: { tone: "info", head: "Copying assets", bar: 38, stop: true },
    },
  },
};

// A pane of these moments, `w` by `h`: the page of 0.1.0 at that size, with what goes on in it.
function carryPane(o, w, height) {
  const layout = fit(w);
  const drag = o.drag ? { names: o.drag.names, over: o.drag.over } : null;
  return (
    page({
      view: "list",
      layout,
      here: o.here,
      machine: o.machine,
      git: o.git === undefined ? GIT : o.git,
      body: list(o.entries, { cursor: o.cursor, room: layout.room, drag, marks: o.marks || [] }),
      preview: o.preview || "",
      strip: o.strip ? strip(o.strip) : "",
      items: `${o.entries.length} items`,
      marked: o.marked || 0,
      changed: o.changed === undefined ? 6 : o.changed,
    }) +
    (o.ask ? question({ w, h: height, ...o.ask }) : "") +
    (o.pointer ? systemDrag(o.pointer) : "")
  );
}

// The window of these moments (stage-pen.js): its tab split in two side by side, or the one pane that is left, in a window
// that is drawn at its own size in a shot (&pad=16).
const PAIR = { size: [1232, 732], dir: "~/code/lantern" };
const TERMINAL = {
  shell: {
    path: LANTERN,
    branch: "main",
    blocks: [
      {
        cmd: "git status -sb",
        out: [
          [["## ", "fg"], ["main", "green"], ["...", "fg"], ["origin/main", "red"], [" [ahead 1]", "fg"]],
          [[" M ", "red"], ["README.md", "fg"]],
          [[" M ", "red"], ["package.json", "fg"]],
        ],
        state: "success",
        ms: 40,
      },
    ],
    upload: { items: [["error.log", 0.4]], total: 0.4, done: 0.4, stage: "done", said: true, to: "./" },
  },
};
const PANES = {
  "carry-to-terminal": [{ part: "from", place: "prod-eu-1" }, TERMINAL],
  "carry-source-closed": [{ part: "to", place: "prod-eu-1" }],
  "finder-in-strip": [{ part: "to" }],
  "folder-in-server": [{ part: "to", place: "prod-eu-1" }],
};
const panesOf = (name) => {
  if (PANES[name]) return PANES[name];
  const server = CARRY[name].from.machine.host;
  return [{ part: "from", place: server }, { part: "to", place: CARRY[name].to.machine.host }];
};
// The keyboard: in the pane the drag began in while it goes, in the pane that took it after.
const carryMoment = (name) => ({
  ...PAIR,
  panes: panesOf(name),
  focus: panesOf(name).length > 1 && !name.startsWith("carry-over") ? 1 : 0,
});

export const MOMENTS = {
  // Finder's way: the places, the folder as a list with git's word on each name, the preview of the file chosen.
  list: { size: [1280, 800] },
  // An IDE's way: the project as a tree, and the file chosen beside it (the side switched off).
  tree: { size: [1280, 800] },
  // The tree alone in a narrow pane, beside an editor or a shell: no room for the side or the preview.
  narrow: { size: [340, 800] },
  // A picture chosen in the list: drawn whole beside it.
  image: { size: [1280, 800] },
  // A PDF chosen in the list: its pages, one at a time.
  pdf: { size: [1280, 800] },
  // Columns: the way to the open folder as columns, the file chosen in the preview.
  columns: { size: [1280, 800] },
  // Icons: a tile for each name, a picture where there is one.
  icons: { size: [1280, 800] },
  // Two names marked and dragged onto a folder of the list: they are faint where they were, the card goes with the
  // pointer, the folder that takes them is marked.
  drag: { size: [1280, 800] },
  // The same with alt held, onto a place of the side: a copy, the plus on the card.
  "drag-copy": { size: [1280, 800] },
  // Two drags let go on Finder, the second begun while the first is written: one line at the foot of the pane, one
  // bar and one Stop for both.
  "drag-out": { size: [1280, 800] },
  // What it came to when it went whole: "Sent" in the success tone, which goes by itself after a few seconds.
  "drag-out-sent": { size: [1280, 800] },
  // What it came to when a folder had a file in it that could not be read: sent, with what was left out, in the warning
  // tone. It stays, with no need to close it, until the next drag out takes its place.
  "drag-out-done": { size: [1280, 800] },
  // Three screenshots dragged from the downloads onto the project's docs in the pane beside: the folder that takes them
  // is marked as for a drop from Finder, the pointer has no plus (a move, on one machine).
  "carry-over-move": carryMoment("carry-over-move"),
  // A folder dragged from this computer onto prod-eu-1 beside it: the plus of a copy (between two machines always).
  "carry-over-copy": carryMoment("carry-over-copy"),
  // Let go: the line in the pane that takes them, its bar and Stop; what went is gone from the pane it came from.
  "carry-moving": carryMoment("carry-moving"),
  // A name is taken where they go: the question first, Keep both with the keyboard.
  "carry-asked": carryMoment("carry-asked"),
  // Moved whole: in the success tone, gone by itself after a few seconds.
  "carry-moved": carryMoment("carry-moved"),
  // The copy to prod-eu-1 going.
  "carry-copying": carryMoment("carry-copying"),
  // Copied, and what could not be read where it came from is named; it stays.
  "carry-copied-left-out": carryMoment("carry-copied-left-out"),
  // Stopped: what was not whole is not left.
  "carry-stopped": carryMoment("carry-stopped"),
  // The pane the folder came from was closed while it went.
  "carry-source-closed": carryMoment("carry-source-closed"),
  // A file larger than can wait on this computer, between two servers.
  "carry-too-big": carryMoment("carry-too-big"),
  // A log of prod-eu-1 let go on a shell of this computer: copied into the shell's folder, nothing typed.
  "carry-to-terminal": carryMoment("carry-to-terminal"),
  // Files from Finder: the same line as names from a pane.
  "finder-in-strip": carryMoment("finder-in-strip"),
  // A folder from Finder let go on the page on prod-eu-1.
  "folder-in-server": carryMoment("folder-in-server"),
};

// The page: the bar, the side, the view and the preview as the room has them, the line of the drags out, the line at the foot.
function page({ view, layout, here = LANTERN, body, preview = "", over = null, strip: line = "", items, marked = 0, changed = 6, machine = MAC, git = GIT }) {
  const middle = `${layout.sideOn ? side({ here, over, machine }) : ""}<div class="fp-view">${body}</div>${layout.previewOn ? `<div class="fp-prev" style="width:${layout.pv}px">${preview}</div>` : ""}`;
  const remote = machine.host ? `${machine.user}@${machine.host}` : null;
  return `${bar(view, { here, layout })}<div class="fp-in">${middle}</div>${line}${status({ w: layout.w, items, marked, changed, git, remote })}`;
}

export function lspen(stage, moment, pane = {}) {
  const [w] = (MOMENTS[moment] || MOMENTS.list).size;
  const all = fit(w);
  let body;
  if (CARRY[moment]) {
    // A pane of a moment of several: its own part at its own size (alone on a page, the part that takes the names).
    const [mw, mh] = MOMENTS[moment].size;
    const part = CARRY[moment][pane.part || "to"] || CARRY[moment].from;
    body = carryPane(part, pane.w || mw, pane.h || mh);
  } else if (moment === "narrow" || moment === "tree") {
    // The side is switched off: the tree, and the file beside it where there is room.
    const layout = fit(w, { side: false });
    body = page({ view: "tree", layout, body: tree("src/server.ts"), preview: code("src/server.ts"), items: "14 items" });
  } else if (moment === "drag" || moment === "drag-copy") {
    const copy = moment === "drag-copy";
    const drag = { names: ["package.json", "README.md"], over: copy ? null : "docs" };
    body =
      page({
        view: "list",
        layout: all,
        body: list(ROOT, { cursor: "README.md", room: all.room, drag }),
        preview: readme(),
        over: copy ? "Documents" : null,
        items: "14 items",
        marked: 2,
      }) + dragCard(copy ? { x: 104, y: 143, names: drag.names, copy } : { x: 330, y: 118, names: drag.names, copy });
  } else if (moment.startsWith("drag-out")) {
    // The folder that was dragged out is the one the cursor is on: the preview says what it is.
    const line = {
      "drag-out": { tone: "info", head: "Sending 3 items", bar: 62, stop: true },
      "drag-out-sent": { tone: "ok", head: "Sent docs" },
      "drag-out-done": {
        tone: "warn",
        head: "Sent docs — 2 left out",
        lines: ["docs/notes/draft.key could not be read", "docs/build.sock is not a file or a folder"],
      },
    }[moment];
    body = page({
      view: "list",
      layout: all,
      body: list(ROOT, { cursor: "docs", room: all.room }),
      preview: folderPreview(byName(ROOT, "docs")),
      strip: strip(line),
      items: "14 items",
    });
  } else if (moment === "columns")
    body = page({
      view: "columns",
      layout: all,
      here: `${LANTERN}/src/lib`,
      body: columns(all.room),
      preview: code("src/lib/format.ts"),
      items: "2 items",
      changed: 1,
    });
  else if (moment === "icons")
    body = page({ view: "icons", layout: all, here: `${LANTERN}/docs`, body: icons("architecture.png"), preview: picture(), items: "8 items", changed: 1 });
  else if (moment === "image" || moment === "pdf")
    body = page({
      view: "list",
      layout: all,
      here: `${LANTERN}/docs`,
      body: list(DOCS, { cursor: moment === "image" ? "architecture.png" : "api-guide.pdf", room: all.room }),
      preview: moment === "image" ? picture() : pdf(),
      items: "8 items",
      changed: 1,
    });
  else body = page({ view: "list", layout: all, body: list(ROOT, { cursor: "README.md", room: all.room }), preview: readme(), items: "14 items" });
  return h(`<div class="pn pn--find">${body}</div>`);
}
