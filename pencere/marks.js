// The marks the pens carry on a tab and in a pane's title. dockerpen's and textpen's the mockup
// knows (bateri/icons.js); toppen's four bars and pickpen's three lines are here, at the measures of
// tools/icon.mjs in their repos (from the 24 box to the 12 one). Their colours are in the site's
// stylesheet (--pp-toppen, --pp-pickpen: one for a dark ground, one for a light). sqlpen carries
// no picture of its own: it wears bateri's database mark.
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

// ghpen's mark: a pull request, in the green of an open one (--bt-ansi2).
BM.ICONS.ghpen = { lines: [
  ["M3.6 3.4V8.6", 1.35, "var(--bt-ansi2)", 0.65],
  ["M3.6 1.3A1.05 1.05 0 1 0 3.6 3.4A1.05 1.05 0 1 0 3.6 1.3ZM3.6 8.6A1.05 1.05 0 1 0 3.6 10.7A1.05 1.05 0 1 0 3.6 8.6ZM8.6 8.6A1.05 1.05 0 1 0 8.6 10.7A1.05 1.05 0 1 0 8.6 8.6Z", 1.35, "var(--bt-ansi2)", 1],
  ["M8.6 8.6V5C8.6 3.9 8 3.3 6.9 3.3H5.7M7 2 5.7 3.3 7 4.6", 1.35, "var(--bt-ansi2)", 0.65],
] };

// A pen's name, then its mark's name.
export const MARK = { toppen: "toppen", dockerpen: "dockerpen", sqlpen: "db", textpen: "textpen", pickpen: "pickpen", linearpen: "linearpen", ghpen: "ghpen" };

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
