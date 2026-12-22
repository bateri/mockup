// The marks the pens carry on a tab and in a pane's title. dockerpen's and textpen's the mockup
// knows (bateri/icons.js); toppen's four bars, pickpen's three lines, linearpen's ring, ghpen's pull request, browserpen's window, lspen's folder and sqlpen's drum are
// here, at the measures of tools/icon.mjs in their repos (from the 24 box to the 12 one, where it was not drawn in it). Their colours are in the site's
// stylesheet (--pp-toppen, --pp-pickpen, --pp-linearpen, --pp-ghpen, --pp-browserpen, --pp-lspen, --pp-sqlpen: one for a dark ground, one for a light).
// bateri's own scripts set up BM; a page that already has them (the stage) is not given them twice.
if (!globalThis.BM?.ICONS) {
  await import("../bateri/dom.js");
  await import("../bateri/icons.js");
}

const BM = globalThis.BM;
BM.ICONS.toppen = { rects: [[0.54, 6.78, 1.92, 4.2, 0.96, 0.4], [3.54, 3.48, 1.92, 7.5, 0.96, 0.7], [6.54, 7.98, 1.92, 3, 0.96, 0.4], [9.54, 1.38, 1.92, 9.6, 0.96, 1]].map(([x, y, w, hh, r, a]) => [x, y, w, hh, r, `color-mix(in srgb, var(--pp-toppen) ${a * 100}%, transparent)`]) };
BM.ICONS.pickpen = { lines: ["M3.5 1.75h5", "M2.25 4h7.5a1.25 1.25 0 0 1 1.25 1.25v1.5a1.25 1.25 0 0 1-1.25 1.25h-7.5a1.25 1.25 0 0 1-1.25-1.25v-1.5a1.25 1.25 0 0 1 1.25-1.25z", "M3.5 6h5", "M3.5 10.25h5"].map((d) => [d, 1, "var(--pp-pickpen)", 1]) };
// linearpen's mark: an issue's circle with a tick in it, done (linearpen/tools/icon.mjs: the ring
// at 0.65, the tick whole, both 1.35 wide, already in the 12-unit box).
BM.ICONS.linearpen = { lines: [["M6 1.7A4.3 4.3 0 1 0 6 10.3A4.3 4.3 0 1 0 6 1.7Z", 1.35, "var(--pp-linearpen, var(--bt-ansi5))", 0.65], ["M4 6.2l1.4 1.4 2.7-3", 1.35, "var(--pp-linearpen, var(--bt-ansi5))", 1]] };

// ghpen's mark: a pull request, two commits on a line and the branch that comes back to it (ghpen/tools/icon.mjs: three rings of
// radius 1.25 at (3.4, 2.4), (3.4, 9.6) and (8.6, 9.6), the line between the first two, the branch with its corner and its arrow,
// all strokes 1.3 wide and whole, already in the 12-unit box). Its colour is --pp-ghpen where a site sets it (#3fb950 on a dark
// ground, #1a7f37 on a light one, the icon's own), else the theme's green.
const GH = "var(--pp-ghpen, var(--bt-ansi2))";
BM.ICONS.ghpen = { lines: [
  ["M3.4 1.15A1.25 1.25 0 1 0 3.4 3.65A1.25 1.25 0 1 0 3.4 1.15Z", 1.3, GH, 1],
  ["M3.4 8.35A1.25 1.25 0 1 0 3.4 10.85A1.25 1.25 0 1 0 3.4 8.35Z", 1.3, GH, 1],
  ["M8.6 8.35A1.25 1.25 0 1 0 8.6 10.85A1.25 1.25 0 1 0 8.6 8.35Z", 1.3, GH, 1],
  ["M3.4 3.65V8.35", 1.3, GH, 1],
  ["M8.6 8.35V5.2Q8.6 3.6 7 3.6H5.8", 1.3, GH, 1],
  ["M6.9 2.5 5.8 3.6 6.9 4.7", 1.3, GH, 1],
] };

// browserpen's mark: a window, the strip of tabs above and the page under it (browserpen/tools/icon.mjs: two rounded rectangles in
// the 24-unit box, the strip whole and the page at 0.55, here in the 12-unit box). Its colour is --pp-browserpen where a site sets it
// (#6ed0a8 on a dark ground, #0f7a5a on a light one, the icon's own), else the theme's green.
const BP = "var(--pp-browserpen, var(--bt-ansi2))";
BM.ICONS.browserpen = { rects: [[1.45, 2.15, 9.1, 1.8, 0.9, 1], [1.45, 4.75, 9.1, 5.4, 1.2, 0.55]].map(([x, y, w, hh, r, a]) => [x, y, w, hh, r, `color-mix(in srgb, ${BP} ${a * 100}%, transparent)`]) };

// lspen's mark: a folder, and the way into it (lspen/tools/icon.mjs: the folder and the chevron both whole, both 2.7 wide in the
// 24-unit box, here halved into the 12-unit one). Its colour is --pp-lspen where a site sets it (#f48f7f on a dark ground,
// #9e352b on a light one, the icon's own), else the theme's red.
const LS = "var(--pp-lspen, var(--bt-ansi1))";
BM.ICONS.lspen = { lines: [
  ["M1.7 3.6a1.1 1.1 0 0 1 1.1-1.1h1.9l1.1 1.15h3.4a1.1 1.1 0 0 1 1.1 1.1v4.05a1.1 1.1 0 0 1-1.1 1.1h-6.4a1.1 1.1 0 0 1-1.1-1.1z", 1.35, LS, 1],
  ["M5.2 5.2l1.55 1.55-1.55 1.55", 1.35, LS, 1],
] };

// sqlpen's mark: the drum a database is drawn as (sqlpen/tools/icon.mjs: the body with the line round its middle at 0.65, the lid
// whole, both 1.35 wide, already in the 12-unit box). Its colour is --pp-sqlpen where a site sets it (#4fc4dc on a dark ground,
// #0b728a on a light one, the icon's own), else the theme's cyan.
const SQ = "var(--pp-sqlpen, var(--bt-ansi6))";
BM.ICONS.sqlpen = { lines: [
  ["M1.7 2.9V9.1A4.3 1.7 0 0 0 10.3 9.1V2.9M1.7 6A4.3 1.7 0 0 0 10.3 6", 1.35, SQ, 0.65],
  ["M1.7 2.9A4.3 1.7 0 1 1 10.3 2.9A4.3 1.7 0 1 1 1.7 2.9Z", 1.35, SQ, 1],
] };

// A pen's name, then its mark's name.
export const MARK = { toppen: "toppen", dockerpen: "dockerpen", sqlpen: "sqlpen", textpen: "textpen", pickpen: "pickpen", linearpen: "linearpen", ghpen: "ghpen", browserpen: "browserpen", lspen: "lspen" };

// The same mark as text: put in place when a page is built (the pills and cards of the list page),
// so it shows without waiting for a script. Its colours are CSS variables (--bt-*, --pp-*): the
// dark ground it stands on gives them.
export function markHtml(name, side = 14) {
  const G = BM.ICONS[MARK[name]] || BM.ICONS.prompt;
  const ink = BM.T[G.tint] || BM.T.fg;
  const parts = BM.faceParts(G) || [{ d: G.d, fill: G.fill ? ink : "none", stroke: G.fill ? "none" : ink, "stroke-width": G.fill ? 0 : G.width || 1.35, "stroke-linecap": "round", "stroke-linejoin": "round" }];
  const attrs = (o) => Object.entries(o).filter(([k]) => k !== "tag").map(([k, v]) => `${k}="${v}"`).join(" ");
  return `<svg width="${side}" height="${side}" viewBox="${BM.faceParts(G) ? "0 0 12 12" : G.vb}" aria-hidden="true">${parts.map((p) => `<${p.tag || "path"} ${attrs(p)}/>`).join("")}</svg>`;
}

// A mark on its own (like the mockup's Win.bareMark): an SVG `side` points wide.
export function mark(name, side = 14) {
  const G = BM.ICONS[MARK[name]] || BM.ICONS.prompt, parts = BM.faceParts(G);
  if (parts) return BM.svg(side, side, "0 0 12 12", "", parts);
  const ink = BM.T[G.tint] || BM.T.fg;
  return BM.svg(side, side, G.vb, "", [{ d: G.d, fill: G.fill ? ink : "none", stroke: G.fill ? "none" : ink, "stroke-width": G.fill ? 0 : G.width || 1.35, "stroke-linecap": "round", "stroke-linejoin": "round" }]);
}
