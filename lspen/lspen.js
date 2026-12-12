// lspen, a file browser in the pane: one frame (the path, the search, the views, the preview and the keys) and three
// views of a folder in it: a list (Finder's), columns, and a tree (an IDE's project panel). The folder is textpen's sample
// project, and every name, time and size here is made up.
import { h, kbd, esc } from "../pencere/kit.js";
import { paint, FILES } from "../textpen/textpen.js";

// Tabler's outline icons on a 24 grid, as textpen draws them.
const PATHS = {
  back: ["M15 6l-6 6l6 6"],
  forward: ["M9 6l6 6l-6 6"],
  search: ["M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0", "M21 21l-6 -6"],
  list: [
    "M9 6l11 0",
    "M9 12l11 0",
    "M9 18l11 0",
    "M5 6l0 .01",
    "M5 12l0 .01",
    "M5 18l0 .01",
  ],
  columns: [
    "M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z",
    "M9.5 4v16",
    "M14.5 4v16",
  ],
  tree: [
    "M9 6h11",
    "M12 12h8",
    "M15 18h5",
    "M5 6v.01",
    "M8 12v.01",
    "M11 18v.01",
  ],
  preview: [
    "M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z",
    "M14 4l0 16",
  ],
  home: [
    "M5 12l-2 0l9 -9l9 9l-2 0",
    "M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7",
    "M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v6",
  ],
  desktop: [
    "M3 5a1 1 0 0 1 1 -1h16a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-16a1 1 0 0 1 -1 -1z",
    "M7 20h10",
    "M9 16v4",
    "M15 16v4",
  ],
  download: [
    "M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2",
    "M7 11l5 5l5 -5",
    "M12 4l0 12",
  ],
  docs: [
    "M14 3v4a1 1 0 0 0 1 1h4",
    "M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2z",
    "M9 9l1 0",
    "M9 13l6 0",
    "M9 17l6 0",
  ],
  laptop: [
    "M3 19l18 0",
    "M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1z",
  ],
  branch: [
    "M5 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
    "M5 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
    "M15 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
    "M7 8l0 8",
    "M9 18h6a2 2 0 0 0 2 -2v-5",
    "M14 14l3 -3l3 3",
  ],
  clock: ["M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0", "M12 7v5l3 3"],
  folder: [
    "M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2",
  ],
  "folder-open": [
    "M5 19l2.757 -7.351a1 1 0 0 1 .936 -.649h12.307a1 1 0 0 1 .986 1.164l-.996 5.211a2 2 0 0 1 -1.964 1.625h-14.026a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2h4l3 3h7a2 2 0 0 1 2 2v2",
  ],
  file: [
    "M14 3v4a1 1 0 0 0 1 1h4",
    "M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2z",
  ],
  ts: [
    "M15 17.5c.32 .32 .754 .5 1.207 .5h.543c.69 0 1.25 -.56 1.25 -1.25v-.25a1.5 1.5 0 0 0 -1.5 -1.5a1.5 1.5 0 0 1 -1.5 -1.5v-.25c0 -.69 .56 -1.25 1.25 -1.25h.543c.453 0 .887 .18 1.207 .5",
    "M9 12h4",
    "M11 12v6",
    "M21 19v-14a2 2 0 0 0 -2 -2h-14a2 2 0 0 0 -2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2 -2",
  ],
  md: [
    "M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-10",
    "M7 15v-6l2 2l2 -2v6",
    "M14 13l2 2l2 -2m-2 2v-6",
  ],
  json: [
    "M7 4a2 2 0 0 0 -2 2v3a2 3 0 0 1 -2 3a2 3 0 0 1 2 3v3a2 2 0 0 0 2 2",
    "M17 4a2 2 0 0 1 2 2v3a2 3 0 0 0 2 3a2 3 0 0 0 -2 3v3a2 2 0 0 1 -2 2",
  ],
  yaml: [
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
  docker: [
    "M22 12.54c-1.804 -.345 -2.701 -1.08 -3.523 -2.94c-.487 .696 -1.102 1.568 -.92 2.4c.028 .238 -.32 1 -.557 1h-14c0 5.208 3.164 7 6.196 7c4.124 .022 7.828 -1.376 9.854 -5c1.146 -.101 2.296 -1.505 2.95 -2.46",
    "M5 10h3v3h-3l0 -3",
    "M8 10h3v3h-3l0 -3",
    "M11 10h3v3h-3l0 -3",
    "M8 7h3v3h-3l0 -3",
    "M11 7h3v3h-3l0 -3",
    "M11 4h3v3h-3l0 -3",
  ],
  key: [
    "M16.555 3.843l3.602 3.602a2.877 2.877 0 0 1 0 4.069l-2.643 2.643a2.877 2.877 0 0 1 -4.069 0l-.301 -.301l-6.558 6.558a2 2 0 0 1 -1.239 .578l-.175 .008h-1.172a1 1 0 0 1 -.993 -.883l-.007 -.117v-1.172a2 2 0 0 1 .467 -1.284l.119 -.13l.414 -.414h2v-2h2v-2l2.144 -2.144l-.301 -.301a2.877 2.877 0 0 1 0 -4.069l2.643 -2.643a2.877 2.877 0 0 1 4.069 0z",
    "M15 9h.01",
  ],
  git: [
    "M16 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0",
    "M11 8a1 1 0 1 0 2 0a1 1 0 1 0 -2 0",
    "M11 16a1 1 0 1 0 2 0a1 1 0 1 0 -2 0",
    "M12 15v-6",
    "M15 11l-2 -2",
    "M11 7l-1.9 -1.9",
    "M13.446 2.6l7.955 7.954a2.045 2.045 0 0 1 0 2.892l-7.955 7.955a2.045 2.045 0 0 1 -2.892 0l-7.955 -7.955a2.045 2.045 0 0 1 0 -2.892l7.955 -7.955a2.045 2.045 0 0 1 2.892 0z",
  ],
  py: [
    "M12 9h-7a2 2 0 0 0 -2 2v4a2 2 0 0 0 2 2h3",
    "M12 15h7a2 2 0 0 0 2 -2v-4a2 2 0 0 0 -2 -2h-3",
    "M8 9v-4a2 2 0 0 1 2 -2h4a2 2 0 0 1 2 2v5a2 2 0 0 1 -2 2h-4a2 2 0 0 0 -2 2v5a2 2 0 0 0 2 2h4a2 2 0 0 0 2 -2v-4",
  ],
  photo: [
    "M15 8h.01",
    "M3 6a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3v-12z",
    "M3 16l5 -5c.928 -.893 2.072 -.893 3 0l5 5",
    "M14 14l1 -1c.928 -.893 2.072 -.893 3 0l3 3",
  ],
  terminal: [
    "M8 9l3 3l-3 3",
    "M13 15l3 0",
    "M3 6a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2l0 -12",
  ],
  edit: [
    "M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4",
    "M13.5 6.5l4 4",
  ],
  pdf: [
    "M14 3v4a1 1 0 0 0 1 1h4",
    "M5 12v-7a2 2 0 0 1 2 -2h7l5 5v4",
    "M5 18h1.5a1.5 1.5 0 0 0 0 -3h-1.5v6",
    "M17 18h2",
    "M20 15h-3v6",
    "M11 15v6h1a2 2 0 0 0 2 -2v-2a2 2 0 0 0 -2 -2h-1",
  ],
  down: ["M6 9l6 6l6 -6"],
  close: ["M18 6l-12 12", "M6 6l12 12"],
  check: ["M5 12l5 5l10 -10"],
  warning: [
    "M12 9v4",
    "M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 1.636 -2.87l-8.106 -13.536a1.914 1.914 0 0 0 -3.274 0z",
    "M12 16h.01",
  ],
  icons: ["M4 4h6v6h-6z", "M14 4h6v6h-6z", "M4 14h6v6h-6z", "M14 14h6v6h-6z"],
  sidebar: [
    "M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z",
    "M9 4v16",
  ],
  help: [
    "M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0",
    "M12 16v.01",
    "M12 13a2 2 0 0 0 .914 -3.782a1.98 1.98 0 0 0 -2.414 .483",
  ],
};
const ti = (name, size = 15) =>
  `<svg class="fp-i" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${PATHS[name].map((d) => `<path d="${d}"/>`).join("")}</svg>`;

// A file's kind: its icon, the colour of the icon (textpen's), and the words of the Kind column.
const KINDS = {
  ts: ["ts", "info", "TypeScript"],
  md: ["md", "accent", "Markdown"],
  json: ["json", "warning", "JSON"],
  yaml: ["yaml", "error", "YAML"],
  docker: ["docker", "info", "Dockerfile"],
  env: ["key", "warning", "Environment"],
  git: ["git", "error", "Git"],
  py: ["py", "warning", "Python"],
  png: ["photo", "ansi5", "PNG image"],
  pdf: ["pdf", "error", "PDF document"],
  jpg: ["photo", "ansi5", "JPEG image"],
  svg: ["photo", "ansi5", "SVG image"],
  txt: ["file", "dim", "Plain text"],
};
const kindOf = (name) => {
  if (name === "Dockerfile") return "docker";
  if (name === ".env") return "env";
  if (name === ".gitignore") return "git";
  return name.split(".").pop();
};
const icon = (e, open = false, size = 15) =>
  e.dir
    ? `<i class="fp-g fp-g--accent">${ti(open ? "folder-open" : "folder", size)}</i>`
    : `<i class="fp-g fp-g--${(KINDS[kindOf(e.name)] || [])[1] || "dim"}">${ti((KINDS[kindOf(e.name)] || ["file"])[0], size)}</i>`;

// The project's root, as the list shows it: hidden names first as the system sorts them, folders before files. git is what
// git says of it (M changed, U new, an ignored name is drawn faint), dot a folder that has a change inside.
const ROOT = [
  { name: ".github", dir: true, hidden: true, at: "Nov 28", size: "2 items" },
  { name: "docs", dir: true, at: "Nov 30", size: "3 items" },
  {
    name: "node_modules",
    dir: true,
    ignored: true,
    at: "Today 09:12",
    size: "412 items",
  },
  { name: "notes", dir: true, at: "Nov 21", size: "6 items" },
  { name: "src", dir: true, dot: "m", at: "2 min ago", size: "4 items" },
  { name: "worker", dir: true, at: "Yesterday", size: "3 items" },
  { name: ".env", hidden: true, ignored: true, at: "Nov 12", size: "214 B" },
  { name: ".gitignore", hidden: true, at: "Nov 12", size: "48 B" },
  { name: "config.yaml", at: "Nov 28", size: "612 B" },
  { name: "Dockerfile", at: "Nov 20", size: "480 B" },
  { name: "package-lock.json", at: "Today 09:12", size: "88 KB" },
  { name: "package.json", git: "M", at: "2 min ago", size: "1.1 KB" },
  { name: "README.md", git: "M", at: "5 min ago", size: "2.4 KB" },
  { name: "tsconfig.json", at: "Nov 12", size: "402 B" },
];

// The same project as the tree shows it: [depth, entry, open].
const TREE = [
  [0, { name: ".github", dir: true, hidden: true }, false],
  [0, { name: "docs", dir: true }, false],
  [0, { name: "node_modules", dir: true, ignored: true }, false],
  [0, { name: "notes", dir: true }, false],
  [0, { name: "src", dir: true, dot: "m" }, true],
  [1, { name: "lib", dir: true, dot: "m" }, true],
  [2, { name: "format.ts", git: "M" }],
  [2, { name: "orders.ts" }],
  [1, { name: "routes", dir: true, dot: "u" }, true],
  [2, { name: "products.ts", git: "U" }],
  [2, { name: "refunds.ts" }],
  [1, { name: "server.ts", git: "M", path: "src/server.ts" }],
  [0, { name: "worker", dir: true }, false],
  [0, { name: ".env", hidden: true, ignored: true }],
  [0, { name: ".gitignore", hidden: true }],
  [0, { name: "config.yaml" }],
  [0, { name: "Dockerfile" }],
  [0, { name: "package-lock.json" }],
  [0, { name: "package.json", git: "M" }],
  [0, { name: "README.md", git: "M" }],
  [0, { name: "tsconfig.json" }],
];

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
const SERVER_MARKS = { 3: "m", 6: "a", 7: "a" };

const gitCls = (e) =>
  e.git === "M" || e.dot === "m"
    ? " fp-m"
    : e.git === "U" || e.dot === "u"
      ? " fp-u"
      : "";
const faint = (e) => (e.ignored ? " fp-ign" : e.hidden ? " fp-hid" : "");

// The bar over every view: back and forward, where the folder is (the machine first), the search, the views, the preview.
function bar(
  view,
  { narrow = false, path = ["code", "lantern"], side = true } = {},
) {
  // The four views, in the one order the bar, the commands (F1) and the help say them. No keys yet: a key is printed
  // once it has been pressed in a real pane.
  const views = [
    ["list", "List"],
    ["columns", "Columns"],
    ["tree", "Tree"],
    ["icons", "Icons"],
  ];
  const crumbs = path
    .map(
      (p, i) =>
        `<span class="fp-sep">/</span><span class="fp-seg${i === path.length - 1 ? " is-here" : ""}">${esc(p)}</span>`,
    )
    .join("");
  return `
    <div class="fp-bar">
      <span class="fp-ib" title="Back ⌘←">${ti("back")}</span><span class="fp-ib is-off" title="Forward ⌘→">${ti("forward")}</span>
      <span class="fp-ib${side ? " is-on" : ""}" title="Side ⌘B">${ti("sidebar")}</span>
      <div class="fp-path">
        <span class="fp-where" title="This Computer">${ti("laptop", 14)}${narrow ? "" : "<span>This Computer</span>"}</span>
        <span class="fp-seg">~</span>${crumbs}
      </div>
      ${narrow ? `<span class="fp-ib" title="Filter by name ⌘F">${ti("search")}</span>` : `<span class="fp-search">${ti("search", 14)}<span>Filter by name</span>${kbd("⌘", "F")}</span>`}
      ${
        // In a narrow pane the four are one button in the same place: the view it is in, and a menu of the four.
        narrow
          ? `<span class="fp-views fp-views--one" title="View: ${views.find(([k]) => k === view)[1]}">${ti(view)}${ti("down", 12)}</span>`
          : `<div class="fp-views">${views.map(([k, t]) => `<span class="${k === view ? "is-on" : ""}" title="${t}">${ti(k)}</span>`).join("")}</div>`
      }
      ${narrow ? "" : `<span class="fp-ib is-on" title="Preview ⇧⌘V">${ti("preview")}</span>`}
    </div>`;
}

// The places down the side of the list and the columns: where a person goes most, the projects (folders with git), and
// the computer the pen is on.
function side(over = null) {
  const place = (ic, name, on = false) =>
    `<span class="fp-pl${on ? " is-on" : ""}${over === name ? " fp-over" : ""}">${ti(ic, 15)}<span class="pn-cut">${name}</span></span>`;
  const project = (name, dot, on = false) =>
    `<span class="fp-pl${on ? " is-on" : ""}"><i class="fp-g fp-g--accent">${ti(on ? "folder-open" : "folder", 15)}</i><span class="pn-cut">${name}</span>${dot ? `<em class="fp-dot fp-${dot}"></em>` : ""}</span>`;
  return `
    <div class="fp-side">
      <div class="fp-h">Places</div>
      ${place("home", "you")}${place("desktop", "Desktop")}${place("download", "Downloads")}${place("docs", "Documents")}
      <div class="fp-h">Projects</div>
      ${project("lantern", "m", true)}${project("atlas-api", "")}${project("website", "u")}${project("dotfiles", "")}
      <div class="fp-h">Recent</div>
      ${place("clock", "lantern/src/routes")}${place("clock", "Downloads/invoices")}
      <span class="pn-sp"></span>
      <div class="fp-disk">
        <div class="fp-disk-t">${ti("laptop", 14)}<b>This Computer</b></div>
        <div class="fp-disk-bar"><i style="width:57%"></i></div>
        <div class="fp-disk-w">212 GB free of 494 GB</div>
      </div>
    </div>`;
}

// The list: Finder's columns and git's word on each name.
function list(entries, sel, drag = null) {
  const head = `<div class="fp-lh"><span class="fp-c-name">Name <i class="fp-sort">${ti("forward", 11)}</i></span><span class="fp-c-git"></span><span class="fp-c-at">Modified</span><span class="fp-c-size">Size</span><span class="fp-c-kind">Kind</span></div>`;
  const rows = entries
    .map((e) => {
      const kind = e.dir
        ? "Folder"
        : (KINDS[kindOf(e.name)] || [, , "File"])[2];
      const carried = drag && drag.names.includes(e.name);
      const over = drag && drag.over === e.name;
      return `<div class="fp-r${e.name === sel || carried ? " is-on" : ""}${carried ? " fp-carried" : ""}${over ? " fp-over" : ""}${faint(e)}${gitCls(e)}">
      <span class="fp-c-name">${icon(e)}<span class="pn-cut fp-n">${esc(e.name)}</span>${e.ignored ? `<em class="fp-tag">ignored</em>` : ""}</span>
      <span class="fp-c-git">${e.git ? `<b>${e.git}</b>` : e.dot ? `<em class="fp-dot"></em>` : ""}</span>
      <span class="fp-c-at">${e.at}</span><span class="fp-c-size">${e.size}</span><span class="fp-c-kind">${kind}</span>
    </div>`;
    })
    .join("");
  return `<div class="fp-list">${head}<div class="fp-rows">${rows}</div></div>`;
}

// The tree: textpen's rows (24 high, 16 a level, the guides), the project's name and git's word over it.
function tree(sel) {
  const rows = TREE.map(([d, e, open]) => {
    const on = (e.path || e.name) === sel;
    return `<span class="fp-t${on ? " is-on" : ""}${faint(e)}${gitCls(e)}" style="--d:${d}">${e.dir ? `<i class="fp-arr${open ? " is-open" : ""}">${ti("forward", 11)}</i>` : `<i class="fp-arr"></i>`}${icon(e, open)}<span class="pn-cut fp-n">${esc(e.name)}</span>${e.git ? `<b>${e.git}</b>` : e.dot ? `<em class="fp-dot"></em>` : ""}</span>`;
  }).join("");
  return `<div class="fp-tree"><div class="fp-trows">${rows}</div></div>`;
}

// The preview of the file the cursor is on: what it is, the one verb, and the file itself.
function previewHead(e, meta, last) {
  const parts = (xs) => xs.map((x) => `<span>${x}</span>`).join(`<i>·</i>`);
  return `
    <div class="fp-ph">
      <div class="fp-pt${gitCls(e)}">${icon(e, false, 18)}<b class="pn-cut fp-n">${esc(e.name)}</b><span class="pn-sp"></span><span class="fp-btn">${ti("edit", 14)}Open in textpen ${kbd("⌘", "E")}</span></div>
      <div class="fp-meta">${parts(meta)}</div>
      ${last ? `<div class="fp-last${gitCls(e)}">${ti("branch", 12)}${parts(last)}</div>` : ""}
    </div>`;
}

function readme() {
  return `
    <div class="fp-pv">
      ${previewHead({ name: "README.md", git: "M" }, ["2.4 KB", "modified 5 min ago", "-rw-r--r-- you"], ["<b>3 lines changed</b>", "last commit 2588a16, 2 hours ago"])}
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

function code(path = "src/server.ts", lines = null) {
  const file =
    path === "src/server.ts"
      ? { text: SERVER_TS, marks: SERVER_MARKS, git: "M" }
      : FILES[path];
  const text = file.text.replace(/\n$/, "").split("\n");
  const marks = file.marks || {};
  const body = text
    .map(
      (l, i) =>
        `<div class="fp-l"><span class="fp-ln">${i + 1}</span><span class="fp-mk${marks[i + 1] ? ` fp-mk--${marks[i + 1]}` : ""}"></span><span class="fp-tx">${paint(l, "ts") || " "}</span></div>`,
    )
    .join("");
  const name = path.split("/").pop();
  const changed = Object.keys(marks).length;
  return `
    <div class="fp-pv">
      ${previewHead({ name, git: file.git }, [path, `${(file.text.length / 1).toFixed(0)} B`, `${text.length} lines`, "modified 2 min ago"], changed ? [`<b>${changed} line${changed === 1 ? "" : "s"} changed</b>`, "last commit 2588a16, 2 hours ago"] : ["last commit 2588a16, 2 hours ago"])}
      <div class="fp-code">${body}</div>
    </div>`;
}

function keys({ narrow = false, items = "14 items" } = {}) {
  // The keys the page answers in this set; the field's ⌘F is in the field, the preview's ⌘E on its button.
  const hints = narrow
    ? `<span>${kbd("F1")}commands</span>`
    : `<span>${kbd("⌘", "J")}terminal here</span><span>${kbd("F1")}commands</span>`;
  return `
    <div class="pn-keys">
      <span class="fp-brk">${ti("branch", 13)}<span>main ↑1</span>${narrow ? "" : `<i>·</i><span class="fp-chg">4 changed</span>`}</span>
      ${hints}
      <span class="pn-sp"></span>
      ${narrow ? "" : `<span class="fp-count">${items}</span>`}
      <span class="fp-ib fp-ib--s" title="Keys ⌘?">${ti("help", 14)}</span>
    </div>`;
}

// The project's docs: a picture and a PDF, both made up.
const DOCS = [
  { name: "screenshots", dir: true, at: "Nov 30", size: "8 items" },
  { name: "api-guide.pdf", at: "Nov 30", size: "1.2 MB" },
  { name: "architecture.png", at: "Nov 30", size: "184 KB" },
  { name: "release-notes.md", at: "Nov 28", size: "3.1 KB" },
];

// A picture is drawn whole in the room it has (the kit's `fit("contain")`), on a ground that shows where it ends. One past
// what a view takes (8 MiB, 4096 points a side) is shown through a smaller copy the program makes (`image.thumbnail`).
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
      ${previewHead({ name: "architecture.png" }, ["1600 × 1000", "184 KB", "modified Nov 30"], ["last commit 7c1e0b2, Nov 30"])}
      <div class="fp-pic"><div class="fp-pic-in">${diagram()}</div></div>
    </div>`;
}

// A page of a PDF, as the kit draws one (\`image(name):page(n)\`): the page whole in the width, the others a step away.
function pdf() {
  const line = (w, cls = "") =>
    `<i class="fp-pl-l${cls}" style="width:${w}%"></i>`;
  return `
    <div class="fp-pv">
      ${previewHead({ name: "api-guide.pdf" }, ["14 pages", "1.2 MB", "modified Nov 30"], ["last commit 7c1e0b2, Nov 30"])}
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
      <div class="fp-pages"><span class="fp-ib">${ti("back")}</span><span>Page <b>2</b> of 14</span><span class="fp-ib">${ti("forward")}</span></div>
    </div>`;
}

// Columns: each folder of the path a column, the one the cursor is in last; a file chosen is in the preview.
function columns() {
  const col = (entries, open, cursor = false) =>
    `<div class="fp-col">${entries
      .map((e) => {
        const on = e.name === open;
        return `<div class="fp-cr${on ? (cursor ? " is-on" : " is-path") : ""}${faint(e)}${gitCls(e)}">${icon(e, on && e.dir)}<span class="pn-cut fp-n">${esc(e.name)}</span>${e.git ? `<b>${e.git}</b>` : e.dot ? `<em class="fp-dot"></em>` : ""}${e.dir ? `<i class="fp-more">${ti("forward", 11)}</i>` : ""}</div>`;
      })
      .join("")}</div>`;
  const src = [
    { name: "lib", dir: true, dot: "m" },
    { name: "routes", dir: true, dot: "u" },
    { name: "server.ts", git: "M" },
  ];
  const lib = [{ name: "format.ts", git: "M" }, { name: "orders.ts" }];
  return `<div class="fp-cols">${col(ROOT, "src")}${col(src, "lib")}${col(lib, "format.ts", true)}</div>`;
}

// Icons: a tile for each name, the picture of what it is where there is one (a picture, a page of a PDF), else its kind.
const SHOTS = [
  { name: "screenshots", dir: true, meta: "8 items" },
  { name: "api-guide.pdf", meta: "14 pages", thumb: "pdf" },
  { name: "architecture.png", meta: "1600 × 1000", thumb: "diagram" },
  { name: "checkout-flow.png", git: "U", meta: "1280 × 800", thumb: "flow" },
  { name: "cover.jpg", meta: "2400 × 1260", thumb: "cover" },
  { name: "logo.svg", meta: "2.1 KB", thumb: "logo" },
  { name: "release-notes.md", meta: "3.1 KB" },
  { name: "notes.txt", meta: "640 B" },
];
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
  const tiles = SHOTS.map((e) => {
    const thumb = THUMBS[e.thumb];
    const art = thumb
      ? `<div class="fp-thumb${e.thumb === "pdf" ? " fp-thumb--page" : ""}">${thumb()}</div>`
      : `<div class="fp-thumb fp-thumb--kind">${icon(e, false, 44)}</div>`;
    return `<div class="fp-tile${e.name === sel ? " is-on" : ""}${gitCls(e)}">${art}${e.git ? `<b class="fp-tg">${e.git}</b>` : ""}<span class="fp-tn fp-n">${esc(e.name)}</span><em class="fp-tm">${e.meta}</em></div>`;
  }).join("");
  return `<div class="fp-tiles">${tiles}</div>`;
}

// What the drags out of the view come to, as the one line above the line of keys (it is never more than one, and the
// drags that go at once share it): while they go, one bar and one Stop; after them, what became of them. What went
// whole is "Sent" in the success tone with a check, and goes by itself after a few seconds; what is amiss (left out,
// failed, stopped) is in the warning or error tone with a mark, stays until the next drag out takes its place, and has
// the cross for whoever wants it gone. The bar is the accent's, the tone is a word of the theme's.
function strip({ tone, head, lines = [], bar = null, stop = false }) {
  const progress = bar === null ? "" : `<div class="fp-bar" role="progress"><i style="width:${bar}%"></i></div>`;
  const list = lines.map((l) => `<span class="fp-out-l">${esc(l)}</span>`).join("");
  const mark = tone === "ok" ? ti("check", 14) : tone === "info" ? "" : ti("warning", 14);
  const lead = mark === "" ? "" : `<span class="fp-out-i">${mark}</span>`;
  const action = stop
    ? `<span class="fp-btn">Stop</span>`
    : `<span class="fp-ib fp-ib--s" title="Close">${ti("close", 14)}</span>`;
  return `<div class="fp-out fp-out--${tone}">${lead}<div class="fp-out-w"><span class="fp-out-h">${esc(head)}</span>${progress}${list}</div>${action}</div>`;
}

// What goes with the pointer while names are dragged in the view: the carry's own card (bateri's: 30 high, 12 in, the
// end of a long line faded, 14 from the pointer), the names it carries on it, and a plus where alt makes it a copy.
// It is the same card the system's drag shows when the pointer leaves the view.
function dragCard({ x, y, names, copy }) {
  const many = names.length > 1;
  const first = { name: names[0] };
  const words = many ? `${names.length} items` : names[0];
  const stack = many
    ? `<span class="fp-dc-stack">${icon(first, false, 15)}</span>`
    : icon(first, false, 15);
  const hand = `<svg class="fp-hand" viewBox="0 0 24 24" width="22" height="22"><path d="M8 13v-6a1.5 1.5 0 0 1 3 0v5M11 11.5v-6a1.5 1.5 0 0 1 3 0v6M14 11.5v-4a1.5 1.5 0 0 1 3 0v6.5a6 6 0 0 1 -6 6h-1.2a6 6 0 0 1 -4.9 -2.6l-2.6 -3.9a1.6 1.6 0 0 1 2.5 -2l1.2 1.4v-3.4a1.5 1.5 0 0 1 3 0" fill="var(--bt-bg)" stroke="var(--bt-fg)" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  return `<div class="fp-drag" style="left:${x}px;top:${y}px">${hand}<div class="fp-dc">${stack}<span class="fp-dc-w">${esc(words)}</span>${copy ? `<b class="fp-dc-plus">+</b>` : ""}</div></div>`;
}

export const MOMENTS = {
  // Finder's way: the places, the folder as a list with git's word on each name, the preview of the file chosen.
  list: { size: [1280, 800] },
  // An IDE's way: the project as a tree, and the file chosen beside it.
  tree: { size: [1280, 800] },
  // The tree alone in a narrow pane, beside an editor or a shell.
  narrow: { size: [340, 800] },
  // A picture chosen in the list: drawn whole beside it.
  image: { size: [1280, 800] },
  // A PDF chosen in the list: its pages, one at a time.
  pdf: { size: [1280, 800] },
  // Columns: the path as columns, the file chosen in the preview.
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
};

export function lspen(stage, moment) {
  let body;
  if (moment === "narrow")
    body = `${bar("tree", { narrow: true, side: false })}<div class="fp-in fp-in--narrow">${tree("src/server.ts")}</div>${keys({ narrow: true })}`;
  else if (moment === "tree")
    body = `${bar("tree", { side: false })}<div class="fp-in fp-in--tree">${tree("src/server.ts")}${code()}</div>${keys({ items: "src · 4 items" })}`;
  else if (moment === "drag" || moment === "drag-copy") {
    const copy = moment === "drag-copy";
    const drag = {
      names: ["package.json", "README.md"],
      over: copy ? null : "docs",
    };
    body = `${bar("list")}<div class="fp-in fp-in--list">${side(copy ? "Documents" : null)}${list(ROOT, null, drag)}${readme()}</div>${keys()}${dragCard(copy ? { x: 104, y: 146, names: drag.names, copy } : { x: 330, y: 182, names: drag.names, copy })}`;
  } else if (moment === "drag-out") {
    body = `${bar("list")}<div class="fp-in fp-in--list">${side()}${list(ROOT, null)}${readme()}</div>${strip({ tone: "info", head: "Sending 3 items", bar: 62, stop: true })}${keys({ items: "14 items" })}`;
  } else if (moment === "drag-out-sent") {
    body = `${bar("list")}<div class="fp-in fp-in--list">${side()}${list(ROOT, null)}${readme()}</div>${strip({ tone: "ok", head: "Sent docs" })}${keys()}`;
  } else if (moment === "drag-out-done") {
    body = `${bar("list")}<div class="fp-in fp-in--list">${side()}${list(ROOT, null)}${readme()}</div>${strip({ tone: "warn", head: "Sent docs \u2014 2 left out", lines: ["docs/notes/draft.key could not be read", "docs/build.sock is not a file or a folder"] })}${keys()}`;
  } else if (moment === "columns")
    body = `${bar("columns", { path: ["code", "lantern", "src", "lib"] })}<div class="fp-in fp-in--list">${side()}${columns()}${code("src/lib/format.ts")}</div>${keys({ items: "2 items" })}`;
  else if (moment === "icons")
    body = `${bar("icons", { path: ["code", "lantern", "docs"] })}<div class="fp-in fp-in--list">${side()}${icons("architecture.png")}${picture()}</div>${keys({ items: "8 items" })}`;
  else if (moment === "image" || moment === "pdf")
    body = `${bar("list", { path: ["code", "lantern", "docs"] })}<div class="fp-in fp-in--list">${side()}${list(DOCS, moment === "image" ? "architecture.png" : "api-guide.pdf")}${moment === "image" ? picture() : pdf()}</div>${keys({ items: "4 items" })}`;
  else
    body = `${bar("list")}<div class="fp-in fp-in--list">${side()}${list(ROOT, "README.md")}${readme()}</div>${keys()}`;
  return h(`<div class="pn pn--find">${body}</div>`);
}
