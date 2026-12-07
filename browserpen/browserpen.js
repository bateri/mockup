// browserpen: a web browser in the pane, drawn by the terminal in its own font and colours: tabs, an address bar with Back, Forward and
// Reload, find in page and zoom, and a blank tab that lists the ports the machine listens on and the addresses you have been to. This is
// its page, drawn with made-up data (no real machine's ports, no real history).
//
// A pen module like ghpen's: `browserpen(stage, moment)` returns the page's element, which a host puts in a pane and gives a size (the
// page lays itself out from its width and height, and again when they change); `el.show(state)` tells it a new state; `MOMENTS` are the
// pictures of browserpen's `make shots` (target/shots/<name>-narrow.png at 480 points, -wide.png at 1100), by the name of each picture,
// with its size and its state.
//
// What a web page is is not the page's: the browser of the host draws it in the room under the bars, and the pictures leave that room
// empty. The mockup draws a small made-up page of its own there where a state asks for one (`site`), so that a window can show a page
// loaded; no picture has one, and every picture's moment leaves its room as the picture has it.
//
// The page is the one of browserpen/src/view (page.lua and its parts), drawn the way a kit page is: the terminal's type, the theme's
// roles, no colour of its own. The page can be touched (the end of this file): a port or a recent address in the blank tab opens it, a tab
// comes to the front with what it showed, and + opens a blank tab. Back, Forward, Reload, the address field and find are drawn and not wired.
import "../pencere/marks.js";

const BM = globalThis.BM;
const { h, svg, T } = BM;
const line = (a) => BM.ink(T.fg, a);
const SHADOW = (a) => BM.ink("var(--bt-dock-shadow)", a);

// ── sizes: the page's (lib/kit.lua SIZE, the library's compact density; its text is the terminal's 12.8 and small, tiny and the
// title of a dialog are the kit's 11.5, 10.5 and 14 points, which the pictures draw 1.024 times as large) ──
const SIZE = {
  bar: 30, control: 22, pad: 8, row: 26, line: 2, body: 12.8, small: 11.77, tiny: 10.75,
  // The list of a blank tab: at most 560 wide, 40 from the top.
  list: 560, list_top: 40,
  // A tab: 10 before its words, 32.4 after them (the mark that closes it and the room round it).
  tab_pad: 10, tab_after: 32.4,
  find_w: 200, find_count: 84,
};
// A line of words that wrap is 14.65 high (the kit's own line); a single run is the 1.17 of the root.
const FLOW = 14.65;
const tw = (s, size, weight) => BM.textW(s, weight || 400, size, BM.MONO);

// ── made-up data: the machine the program runs on and where the profile has been ──
const PORTS = [[3000, "next-server"], [5173, "vite"], [8080, "python3"], [9229, "node"]];
const RECENT = [
  ["rust lifetimes - Google Search", "https://www.google.com/search?q=rust+lifetimes"],
  ["bateri/pencere", "https://github.com/bateri/pencere"],
  ["Docs - local", "http://localhost:5173/docs"],
  ["Dashboard", "http://localhost:3000/"],
];
// The small pages of the made-up local machine, which a window can show in the room (`site: "dashboard"`): what a dev server of an app
// would serve, a docs server and a file server, as pages of their own (a web page is the page's, not the terminal's). What
// `bateri browser text` would read off the one in front is `el.pageText()`: the text the browser would give of the page that is drawn.
export const PAGES = {
  dashboard: { url: "localhost:3000", title: "Dashboard" },
  docs: { url: "localhost:5173/docs", title: "Docs - local" },
  files: { url: "localhost:8080", title: "Directory listing for /" },
};
// What the machine of a window lists in a blank tab: the programs that listen, and the addresses the profile has been to. They are the
// pages above, so that every row of a window has a page to open (the pictures' own, a search and a repository, have none here).
export const MACHINE = {
  ports: [[3000, "next-server"], [5173, "vite"], [8080, "python3"]],
  recent: [["Dashboard", "http://localhost:3000/"], ["Docs - local", "http://localhost:5173/docs"], ["Directory listing for /", "http://localhost:8080/"]],
};
// What the page shows of an address: no scheme (and no http://localhost's slash at the end: lib/address.lua `display`).
const shown = (url) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

// ── the pictures of `make shots`, by name: the size and what each shows ──
const NARROW = [480, 640], WIDE = [1100, 720];
const TABS3 = ["Dashboard", "Docs - local", "bateri/pencere"];
const AT3 = { tabs: TABS3, active: 2, address: "github.com/bateri/pencere" };
const BASE = {
  "empty-tab": { tabs: ["New Tab"], active: 0, address: "", focus: true, blank: true },
  "three-tabs": { ...AT3 },
  loading: { ...AT3, back: true, loading: true },
  "find-bar": { ...AT3, back: true, find: { q: "browser", cur: 3, count: 12 } },
  "zoom-125": { ...AT3, back: true, zoom: 125 },
  commands: { ...AT3, back: true, zoom: 125, address: "", palette: { q: "" } },
  "commands-clear": { ...AT3, back: true, address: "", palette: { q: "clear" } },
  "clear-site-confirm": { ...AT3, back: true, address: "", confirm: { host: "github.com" } },
  "clear-site-confirm-port": { ...AT3, tabs: [...TABS3.slice(0, 2), "Dashboard"], back: true, address: "", confirm: { host: "localhost", port: true } },
  certificate: { tabs: [...TABS3.slice(0, 2), "New Tab"], active: 2, address: "", hint: true, back: true, card: { kind: "certificate" } },
  "load-error": { tabs: [...TABS3.slice(0, 2), "nope.test"], active: 2, address: "nope.test", back: true, card: { kind: "error", url: "nope.test", words: "The server's name could not be found" } },
  "nothing-listening": { tabs: [...TABS3.slice(0, 2), "localhost:4000"], active: 2, address: "localhost:4000", back: true, card: { kind: "nothing", url: "localhost:4000", port: 4000 } },
  // A page that stopped keeps its address for its title (the browser's title went with it).
  crashed: { ...AT3, tabs: [...TABS3.slice(0, 2), "github.com/bateri/pencere"], reload: false, card: { kind: "crashed" } },
  unsupported: { tabs: ["localhost:3000"], active: 0, address: "localhost:3000", caret: true, reload: false, card: { kind: "unsupported" } },
};
const PICTURES = {};
for (const [name, state] of Object.entries(BASE)) for (const [width, size] of [["narrow", NARROW], ["wide", WIDE]]) PICTURES[`${name}-${width}`] = { size, state };
export const MOMENTS = { ...PICTURES };

// The state of the page being drawn: `browserpen()` sets it for the instance it draws, and everything below reads it.
let M = {};

// ── small parts (ghpen's, to this page) ──
const row = (style, kids, attrs) => h("div", "display:flex;align-items:center;" + (style || ""), attrs, kids);
const col = (style, kids, attrs) => h("div", "display:flex;flex-direction:column;" + (style || ""), attrs, kids);
function txt(text, o) {
  o = o || {};
  return h("span", `flex:none;white-space:pre;font-size:${o.size || SIZE.body}px;font-weight:${o.weight || 400};color:${o.color || T.fg}` + (o.style || ""), o.attrs || null, [text]);
}
// A run that gives way: it takes the room left and is cut with an ellipsis where it does not fit (the kit's `truncate`).
function cut(text, o) {
  o = o || {};
  return h("span", `flex:${o.fixed ? "0 1 auto" : o.auto ? "1 1 auto" : "1 1 0"};min-width:0;${o.max ? `max-width:${o.max}px;` : ""}overflow:hidden;text-overflow:ellipsis;white-space:pre;font-size:${o.size || SIZE.body}px;font-weight:${o.weight || 400};color:${o.color || T.fg}` + (o.style || ""), null, [text]);
}
// A run that fades where it is cut (tabs::title_fade).
function fade(text, o) {
  o = o || {};
  return h("span", `flex:1 1 0;min-width:0;overflow:hidden;white-space:pre;font-size:${o.size || SIZE.body}px;font-weight:${o.weight || 400};color:${o.color || T.fg};-webkit-mask-image:${BM.FADE};mask-image:${BM.FADE}` + (o.style || ""), null, [text]);
}
const RAISED = [null, "color-mix(in srgb, var(--bt-fg) 4.2%, var(--bt-bg))", "color-mix(in srgb, var(--bt-fg) 8%, var(--bt-bg))", "color-mix(in srgb, var(--bt-fg) 12%, var(--bt-bg))"];
const QUIET = line(0.45);
const LINE = "color-mix(in srgb, var(--bt-fg) 18%, var(--bt-bg))";
const stroke = (c, w) => ({ fill: "none", stroke: c, "stroke-width": w || 2, "stroke-linecap": "round", "stroke-linejoin": "round" });
// Tabler's icons (src/assets/icons, MIT), 24 wide, drawn at the size the page asks, in a colour of the theme.
const TABLER = {
  "arrow-left": ["M5 12l14 0", "M5 12l6 6", "M5 12l6 -6"],
  "arrow-right": ["M5 12l14 0", "M13 18l6 -6", "M13 6l6 6"],
  refresh: ["M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4", "M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4"],
  "plug-off": ["M9 3v4", "M15 3v4", "M7 7h10v4a5 5 0 0 1 -10 0z", "M12 16v5", "M4 4l16 16"],
  "alert-triangle": ["M12 9v4", "M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 1.636 -2.87l-8.106 -13.536a1.914 1.914 0 0 0 -3.274 0", "M12 16h.01"],
  bug: ["M9 9v-1a3 3 0 0 1 6 0v1", "M8 9h8a6 6 0 0 1 1 3v3a5 5 0 0 1 -10 0v-3a6 6 0 0 1 1 -3", "M3 13l4 0", "M17 13l4 0", "M12 20l0 -6"],
  plus: ["M12 5l0 14", "M5 12l14 0"],
  x: ["M18 6l-12 12", "M6 6l12 12"],
  "chevron-up": ["M6 15l6 -6l6 6"],
  "chevron-down": ["M6 9l6 6l6 -6"],
};
const tabler = (name, size, c, w) => svg(size, size, "0 0 24 24", "flex:none;display:block", TABLER[name].map((d) => ({ d, ...stroke(c || T.dim, w || 2) })));
// The kit's own glyphs (@pencere/ui look.luau): lines in a box of 16, scaled to `size` points, their width 1.5 of the box and at least 1.2 points.
const GLYPHS = {
  "chevron-up": ["M4 10L8 6L12 10"],
  "chevron-down": ["M4 6L8 10L12 6"],
  close: ["M4.5 4.5L11.5 11.5", "M11.5 4.5L4.5 11.5"],
  plus: ["M8 3.5L8 12.5", "M3.5 8L12.5 8"],
};
const GLYPH_CAP = "round";
// `size` is the kit's, in points; the pictures draw a point a little over a pixel (GLYPH_SCALE).
const GLYPH_SCALE = 1.0;
function glyph(name, size, c) {
  const px = size * GLYPH_SCALE, s = px / 16;
  return svg(px, px, "0 0 16 16", "flex:none;display:block", GLYPHS[name].map((d) => ({ d, fill: "none", stroke: c || T.dim, "stroke-width": Math.max(1.5 * s, 1.2) / s, "stroke-linecap": GLYPH_CAP, "stroke-linejoin": GLYPH_CAP })));
}
// A key, as the kit's `kbd` draws it: a cap of the chip's ground, 16 high, 4 of room each side, its text the tiny one.
const SIGNS = "⌘⇧⌥⌃⌫";
function keycap(text) {
  return h("span", `flex:none;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:16px;min-width:16px;padding:0 4px;border-radius:4px;background:${RAISED[3]};font-size:${SIGNS.includes(text) ? SIZE.tiny + 1.9 : SIZE.tiny}px;font-weight:400;line-height:1;color:${T.dim}`, null, [text]);
}
// The caret takes no room: it stands where the text goes on (over the first letter of a hint).
const caret = () => h("span", "flex:none;position:relative;display:inline-block;width:0;height:15px;vertical-align:-3px", null, [h("span", `position:absolute;left:0;top:0;width:1.5px;height:15px;background:${T.accent}`)]);
const ringStyle = () => `outline:2px solid ${BM.ink(T.accent, 0.8)};outline-offset:1px`;

// ── the bars ──
function tabsBar(W) {
  const bar = row(`flex:none;box-sizing:border-box;height:${SIZE.bar}px;background:${RAISED[1]};padding-right:4px;gap:2px`, null, { "data-slot": "tabs" });
  const strip = row("flex:1 1 0;min-width:0;height:100%;overflow:hidden", null, { "data-slot": "strip" });
  M.tabs.forEach((title, i) => {
    const on = i === M.active;
    // The kit's tab (controls.luau `tabs`): 10 each side, 6 between, the title cut at 200 with an ellipsis, a 16 square for the cross
    // (drawn on the one in front, and under the pointer).
    strip.appendChild(row(`flex:none;box-sizing:border-box;height:100%;padding:0 ${SIZE.tab_pad}px;gap:6px;cursor:pointer;` + (on ? `background:${RAISED[3]}` : ""),
      [cut(title, { fixed: true, max: 200, weight: on ? 600 : 400, color: on ? T.fg : T.dim }), row("flex:none;width:16px;height:16px;justify-content:center", on ? [glyph("close", 10, T.dim)] : null)], { "data-slot": "tab-" + i }));
  });
  // The kit's tabs end with a rule (`u:rule("y")`): a line of the Border role between the strip and the new-tab button.
  bar.appendChild(row("flex:1 1 0;min-width:0;height:100%", [strip, h("div", `flex:none;width:1px;height:100%;background:${LINE}`)]));
  bar.appendChild(row(`flex:none;width:${SIZE.control}px;height:${SIZE.control}px;justify-content:center;cursor:pointer`, [glyph("plus", 13, T.dim)], { "data-slot": "new-tab" }));
  return bar;
}
function iconButton(name, on, slot) {
  if (GLYPHS[name]) return row(`flex:none;width:${SIZE.control}px;height:${SIZE.control}px;justify-content:center;border-radius:6px;cursor:pointer`, [glyph(name, 13, T.dim)], { "data-slot": slot });
  return row(`flex:none;width:${SIZE.control}px;height:${SIZE.control}px;justify-content:center;border-radius:6px;cursor:${on ? "pointer" : "default"}`, [tabler(name, 14, on ? T.dim : line(0.3), 1.8)], { "data-slot": slot });
}
function addressField() {
  const f = M.field || {};
  const el = row(`flex:1 1 0;min-width:0;box-sizing:border-box;height:${SIZE.control}px;padding:0 7px;gap:6px;border:1px solid ${line(0.1)};border-radius:6px;cursor:text;background:${line(0.05)};` + (f.focus ? ringStyle() : ""), null, { "data-slot": "address" });
  if (f.value) el.appendChild(row("flex:1 1 0;min-width:0", [txt(f.value), f.focus || f.caret ? caret() : null]));
  else { if (f.focus) el.appendChild(caret()); el.appendChild(f.hint ? cut(f.hint, { color: QUIET }) : h("div", "flex:1 1 0;min-width:0")); }
  if (f.zoom) el.appendChild(row(`flex:none;height:16px;padding:0 6px;border-radius:8px;background:${RAISED[3]}`, [txt(f.zoom + "%", { size: SIZE.tiny, color: T.dim })], { "data-slot": "zoom-reset" }));
  return el;
}
function toolbar() {
  const bar = row(`flex:none;box-sizing:border-box;height:${SIZE.bar}px;padding:0 ${SIZE.pad}px;gap:4px;background:${RAISED[1]}`, null, { "data-slot": "toolbar" });
  bar.appendChild(iconButton("arrow-left", M.back, "back"));
  bar.appendChild(iconButton("arrow-right", M.forward, "forward"));
  bar.appendChild(iconButton("refresh", !M.blank && M.reload !== false, "reload"));
  bar.appendChild(addressField());
  return bar;
}

// ── the made-up pages ──
const SERIF = '"Times New Roman",Times,serif';
const SANS = '-apple-system,"SF Pro Text","Helvetica Neue",Arial,sans-serif';
const web = (style, kids) => h("div", `display:flex;flex-direction:column;font-family:${SANS} !important;${style}`, null, kids);
const wtxt = (text, style) => h("span", `font-family:${SANS} !important;white-space:normal;${style || ""}`, null, [text]);
function dashboardPage(W) {
  const narrow = W < 420;
  const card = (label, value, bad) => web("flex:1 1 104px;box-sizing:border-box;padding:9px 12px;gap:2px;border-radius:8px;background:#fff;border:1px solid #e4e7ec", [
    wtxt(label, "font-size:11.5px;color:#667085"), wtxt(value, `font-size:20px;font-weight:650;line-height:1.1;color:${bad ? "#c2410c" : "#1d2433"}`)]);
  const build = (id, state, time, bad) => row("box-sizing:border-box;height:28px;padding:0 12px;gap:10px;border-top:1px solid #eef0f3;font-family:" + SANS + " !important", [
    wtxt(id, "font-size:12.5px;font-weight:600;width:34px"), wtxt(state, `font-size:12.5px;width:54px;color:${bad ? "#c2410c" : "#15803d"}`), wtxt(time, "font-size:12.5px;color:#667085")]);
  const rebuild = h("span", `margin-left:auto;display:inline-flex;align-items:center;height:24px;padding:0 11px;border-radius:6px;background:#3b5bdb;color:#fff;font-family:${SANS} !important;font-size:12px;font-weight:600`, null, ["Rebuild"]);
  return web("flex:1 1 0;min-height:0;overflow:hidden;background:#f6f7f9;color:#1d2433;line-height:1.3", [
    row(`flex:none;box-sizing:border-box;height:38px;padding:0 ${narrow ? 14 : 20}px;gap:9px;background:#fff;border-bottom:1px solid #e4e7ec`, [
      h("span", "flex:none;width:11px;height:11px;border-radius:50%;background:#3b5bdb"), wtxt("acme-app", "font-size:13px;font-weight:650;white-space:pre"),
      h("span", "flex:none;padding:1px 7px;border-radius:9px;background:#eef2ff;font-family:" + SANS + " !important;font-size:11px;color:#3b5bdb", null, ["dev"])]),
    web(`flex:1 1 0;min-height:0;overflow:hidden;box-sizing:border-box;padding:${narrow ? 12 : 16}px ${narrow ? 14 : 20}px;gap:12px`, [
      web("gap:1px", [wtxt("Dashboard", "font-size:20px;font-weight:650;line-height:1.2"), wtxt("Last 24 hours", "font-size:12px;color:#667085")]),
      row("gap:9px;flex-wrap:wrap;align-items:stretch", [card("Requests", "1,284"), card("Errors", "3", true), card("Build time", "0.8 s")]),
      web("gap:6px", [row("height:24px", [wtxt("Recent builds", "font-size:13px;font-weight:600"), rebuild]),
        web("border-radius:8px;background:#fff;border:1px solid #e4e7ec;overflow:hidden", [build("#212", "passed", "0.8 s"), build("#211", "passed", "0.9 s"), build("#210", "failed", "2.1 s", true)])])])]);
}
function docsPage(W) {
  const link = (words, on) => wtxt(words, `font-size:12.5px;padding:3px 0;color:${on ? "#3b5bdb" : "#475467"};font-weight:${on ? 600 : 400}`);
  return web("flex:1 1 0;min-height:0;overflow:hidden;background:#fff;color:#1d2433;line-height:1.35;flex-direction:row", [
    web(`flex:none;box-sizing:border-box;width:${W < 420 ? 112 : 150}px;padding:18px 16px;gap:4px;border-right:1px solid #e4e7ec;background:#fafafb`, [wtxt("acme-app docs", "font-size:13px;font-weight:650;padding-bottom:8px"), link("Getting started", true), link("Install"), link("Configure"), link("Deploy")]),
    web(`flex:1 1 0;min-width:0;box-sizing:border-box;padding:${W < 420 ? 16 : 24}px;gap:8px`, [wtxt("Getting started", "font-size:21px;font-weight:650;line-height:1.2"), wtxt("Run the dev server, then open this page to read what changed.", "font-size:13px;color:#475467")])]);
}
// A server that lists a folder (python3 -m http.server): the page a browser makes of a bare list, in its own default face.
function filesPage() {
  const link = (words) => h("li", `font-family:${SERIF} !important;font-size:16px;color:#0000ee;text-decoration:underline;list-style:disc;margin-left:20px;padding:1px 0;white-space:pre`, null, [words]);
  return h("div", `flex:1 1 0;min-height:0;overflow:hidden;box-sizing:border-box;padding:8px;background:#fff;color:#000;font-family:${SERIF} !important`, null, [
    h("div", `font-family:${SERIF} !important;font-size:32px;font-weight:700;line-height:1.2;margin:21px 0`, null, ["Directory listing for /"]),
    h("div", "height:2px;border-top:1px solid #9a9a9a;border-bottom:1px solid #eee;margin:8px 0"),
    h("ul", "margin:16px 0;padding:0", null, [link("dist/"), link("logs/"), link("report.pdf")])]);
}
const SITES = { dashboard: dashboardPage, docs: docsPage, files: filesPage };

// ── the room ──
function listRow(title, hint, o) {
  o = o || {};
  return row(`flex:none;box-sizing:border-box;height:${SIZE.row}px;padding:0 ${SIZE.pad}px;gap:8px;border-radius:6px;cursor:pointer;` + (o.on ? `background:${T.selection}` : ""),
    [o.port ? txt(title, { weight: 600 }) : cut(title, { fixed: true, max: 360 }), hint ? cut(hint, { color: T.dim, auto: true }) : null], { "data-row": o.key || title });
}
// A blank tab (suggest.lua `page`): the ports and the addresses, narrowed to what is typed in the field (a port's words are `:3000 vite
// localhost`, an address's its title and its address), at most 8 and 10 listed (4 and 6 once something is typed); a heading stands where a
// list has a row, and nothing to show says so.
function blankPage() {
  const query = (M.field.value || "").trim().toLowerCase();
  const has = (words) => query === "" || words.toLowerCase().includes(query);
  const limit = query === "" ? { ports: 8, recent: 10 } : { ports: 4, recent: 6 };
  const ports = (M.ports || PORTS).filter(([port, name]) => has(`:${port} ${name} localhost`)).slice(0, limit.ports);
  const recent = (M.recent || RECENT).filter(([title, url]) => has(`${title} ${url}`)).slice(0, limit.recent);
  const box = col(`width:100%;max-width:${SIZE.list}px;box-sizing:border-box;padding:0 ${SIZE.pad}px`);
  const heading = (words) => box.appendChild(txt(words, { size: SIZE.small, color: QUIET, style: `;padding:8px ${SIZE.pad}px 2px` }));
  if (ports.length) heading("Ports");
  ports.forEach(([port, name]) => box.appendChild(listRow(":" + port, name, { port: true, key: "port:" + port, on: M.cursor === "port:" + port })));
  if (recent.length) heading("Recent");
  recent.forEach(([title, url]) => box.appendChild(listRow(title, shown(url), { key: url, on: M.cursor === url })));
  if (!ports.length && !recent.length) box.appendChild(txt(query === "" ? "Type an address, a port or a search" : "No ports or addresses match", { color: QUIET, style: `;padding:8px ${SIZE.pad}px` }));
  return col(`flex:1 1 0;min-height:0;align-items:center;padding-top:${SIZE.list_top}px;background:${T.bg}`, [box]);
}
const sentence = (words) => h("div", `max-width:420px;text-align:center;white-space:normal;color:${T.dim};font-size:${SIZE.body}px;line-height:${FLOW}px`, null, [words]);
function actionButton(label, key) {
  return row(`flex:none;box-sizing:border-box;height:${SIZE.control}px;padding:0 ${SIZE.pad + 2}px;gap:8px;border-radius:6px;background:${line(0.06)};box-shadow:inset 0 0 0 1px ${line(0.14)};cursor:pointer`,
    [txt(label, { weight: 500 }), key ? txt(key, { color: QUIET }) : null]);
}
function card(c) {
  // The card is over the whole room (`frame`: absolute, inset 0, centred, 24 of room, 12 between), its ground the page's.
  const frame = col(`position:absolute;left:0;top:0;right:0;bottom:0;box-sizing:border-box;align-items:center;justify-content:center;gap:12px;padding:24px;background:${T.bg}`);
  const head = (name, words) => { frame.appendChild(tabler(name, 24, QUIET, 2)); if (words) frame.appendChild(h("div", `max-width:420px;text-align:center;white-space:normal;font-weight:600;font-size:${SIZE.body}px;line-height:1.17`, null, [words])); };
  const room = row("flex:1 1 0;min-height:0;position:relative;background:" + T.bg, [frame]);
  if (c.kind === "certificate") {
    head("alert-triangle", "Couldn't load https://localhost:8443/");
    frame.appendChild(sentence("localhost's certificate is not trusted (self-signed)"));
    frame.appendChild(row("gap:8px", [actionButton("Reload", "⌘R"), actionButton("Continue Anyway")]));
  } else if (c.kind === "error" || c.kind === "nothing") {
    head(c.kind === "nothing" ? "plug-off" : "alert-triangle", "Couldn't load " + c.url);
    frame.appendChild(sentence(c.kind === "nothing" ? `Nothing is listening on :${c.port} yet` : c.words));
    frame.appendChild(actionButton("Reload", "⌘R"));
  } else if (c.kind === "crashed") {
    head("bug");
    frame.appendChild(sentence("The browser stopped."));
    frame.appendChild(actionButton("Reload", "⌘R"));
  } else if (c.kind === "unsupported") {
    // The host's placeholder (it says it shows no browser) stands in the middle of the room, and the card's button 72 below the top of
    // the card (`frame(true):pt(72)`): the card has no ground, the placeholder shows through.
    frame.style.paddingTop = "72px";
    frame.style.background = "transparent";
    frame.appendChild(actionButton("Open in Your Browser"));
    room.insertBefore(row("position:absolute;left:0;top:0;right:0;bottom:0;justify-content:center", [txt("This terminal cannot show a browser.", { color: T.dim })]), frame);
  }
  return room;
}
function room(W, H) {
  if (M.card) return card(M.card);
  if (M.blank) return blankPage();
  // The browser's room: empty in the pictures (the host draws a page there); the made-up page in a window that has one.
  return row(`flex:1 1 0;min-height:0;position:relative;align-items:stretch;background:${T.bg}`, M.site && SITES[M.site] ? [SITES[M.site](W)] : null, { "data-slot": "room" });
}

// ── over the page ──
function findBar() {
  const f = M.find;
  const field = row(`box-sizing:border-box;width:${SIZE.find_w}px;height:${SIZE.control}px;padding:0 7px;gap:6px;border:1px solid ${line(0.1)};border-radius:6px;background:${line(0.05)};${ringStyle()}`,
    [row("flex:1 1 0;min-width:0", [txt(f.q), caret()]), row("flex:none;height:18px;min-width:20px;padding:0 4px;justify-content:center;border-radius:5px", [txt("Aa", { size: SIZE.small, weight: 600, color: T.dim })])]);
  const count = f.q === "" ? "" : f.count ? `${f.cur} of ${f.count}` : "No matches";
  return row(`position:absolute;right:${SIZE.pad}px;top:${SIZE.bar + 4 + SIZE.control + 6}px;z-index:20;box-sizing:border-box;padding:6px;gap:4px;border:1px solid ${line(0.14)};border-radius:8px;background:${RAISED[2]};box-shadow:0 8px 24px ${SHADOW(0.4)}`,
    [field, row(`flex:none;width:${SIZE.find_count}px`, [txt(count, { size: SIZE.small, color: T.dim })]), iconButton("chevron-up", true), iconButton("chevron-down", true), iconButton("x", true)], { "data-slot": "find" });
}
// A layer of the kit (layers.luau `shell`): a scrim over the whole page, and a card of `width` (at most the page less 16 each side) a fifth
// (0.18, at most 140) of the page's height down, in the popup's raised ground with a line round it.
function shell(W, H, width, body) {
  const w = Math.min(width, Math.max(W - 32, 120)), top = Math.max(Math.min(H * 0.18, 140), 16);
  const card = col(`position:absolute;left:${(W - w) / 2}px;top:${top}px;box-sizing:border-box;width:${w}px;max-height:${Math.max(H - top - 16, 120)}px;overflow:hidden;border-radius:10px;border:1px solid ${LINE};background:${RAISED[2]};box-shadow:0 18px 48px rgba(0,0,0,0.5)`, [body]);
  return h("div", "position:absolute;left:0;top:0;right:0;bottom:0;z-index:30", null, [h("div", "position:absolute;left:0;top:0;right:0;bottom:0;background:rgba(0,0,0,0.25)"), card]);
}
// What the kit draws a command's keys as, on the page's host (a cap of words, ⌘ and ^).
const COMMANDS = [["Open Address", "Address", "⌘L"], ["Copy Address", "Address"], ["New Tab", "Tabs", "^T"], ["Close Tab", "Tabs", "^W"], ["Duplicate Tab", "Tabs"], ["Close Other Tabs", "Tabs"], ["Next Tab", "Tabs", "^PageDown"], ["Previous Tab", "Tabs", "^PageUp"]];
// The palette (lists.luau `palette`): the field with 8 round it, a rule, rows of 32 with 4 round them (the first chosen), a rule, the footer.
function palette(W, H) {
  const q = M.palette.q;
  const items = q ? [["Clear Cache", "Page"], ["Clear Site Data", "Page"]] : COMMANDS;
  const body = col("flex:none");
  body.appendChild(row("flex:none;padding:8px", [row(`flex:1 1 0;box-sizing:border-box;height:${SIZE.control}px;padding:0 7px;gap:6px;border:1px solid ${line(0.1)};border-radius:6px;background:${line(0.05)};${ringStyle()}`,
    q ? [row("flex:1 1 0;min-width:0", [txt(q), caret()])] : [caret(), cut("Find a command", { color: QUIET })])]));
  body.appendChild(h("div", `flex:none;height:1px;background:${LINE}`));
  const list = col("flex:none;padding:4px");
  items.forEach((it, i) => {
    // What the query is in the title is bold and in the accent (the fuzzy spans).
    const title = q && it[0].toLowerCase().startsWith(q.toLowerCase())
      ? h("span", "flex:1 1 0;min-width:0;white-space:pre;overflow:hidden;text-overflow:ellipsis", null, [txt(it[0].slice(0, q.length), { weight: 700, color: T.accent }), it[0].slice(q.length)])
      : cut(it[0]);
    list.appendChild(row(`flex:none;box-sizing:border-box;height:32px;padding:0 12px;gap:10px;border-radius:5px;` + (i === 0 ? `background:${T.selection}` : ""),
      [title, txt(it[1], { size: SIZE.small, color: QUIET }), it[2] ? txt(it[2], { size: SIZE.small, color: QUIET }) : null]));
  });
  body.appendChild(list);
  body.appendChild(h("div", `flex:none;height:1px;background:${LINE}`));
  const hint = (key, words) => row("gap:6px", [keycap(key), txt(words, { size: SIZE.small, color: T.dim })]);
  body.appendChild(row(`flex:none;padding:6px 12px;gap:14px;background:${line(0.03)}`, [hint("Enter", "Run"), hint("Esc", "Close")]));
  return shell(W, H, 560, body);
}
// A button of the kit (basic.luau `button`): 22 high, 8 each side, the tone's ground.
function dialogButton(words, tone, ring) {
  const look = tone === "primary" ? `background:${T.accent};color:${T.bg}` : tone === "danger" ? `background:${BM.ink(T.error, 0.14)};color:${T.error}` : `background:${line(0.06)};color:${T.fg}`;
  return h("span", `flex:none;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:${SIZE.control}px;padding:0 8.4px;border-radius:6px;font-size:${SIZE.body}px;font-weight:500;${look};${ring ? ringStyle() : ""}`, null, [words]);
}
// The question (layers.luau `dialog`, 420 wide): the title at 14 points, the message under it, the answers at the right.
function dialog(W, H) {
  const c = M.confirm;
  const what = c.port ? `Every port of ${c.host} shares its cookies, so this clears them all.` : "Cookies, storage and service workers.";
  const body = col("flex:none;padding:20px;gap:12px");
  body.appendChild(h("div", "white-space:normal;font-size:14.33px;font-weight:600;line-height:1.17", null, [`Clear ${c.host}'s data?`]));
  body.appendChild(h("div", `white-space:normal;color:${T.dim};font-size:${SIZE.body}px;line-height:${FLOW}px`, null, [`${what} This signs you out of ${c.host}.`]));
  body.appendChild(row("justify-content:flex-end;gap:8px;padding-top:4px", [dialogButton("Cancel", "primary", true), dialogButton("Clear Site Data", "danger")]));
  return shell(W, H, 420, body);
}

// ── the page ──
function page(root, W, H) {
  root.appendChild(tabsBar(W));
  root.appendChild(toolbar());
  root.appendChild(room(W, H));
  if (M.loading) root.appendChild(h("div", `position:absolute;left:0;top:${SIZE.bar * 2}px;width:${W}px;height:${SIZE.line}px;background:${T.accent};z-index:10`));
  if (M.find) root.appendChild(findBar());
  if (M.palette) root.appendChild(palette(W, H));
  if (M.confirm) root.appendChild(dialog(W, H));
  return root;
}

// What the state says, in the shapes the parts above read.
function resolve(s) {
  const tabs = s.tabs || ["New Tab"], active = s.active == null ? 0 : s.active;
  const r = {
    tabs, active, back: !!s.back, forward: !!s.forward, loading: !!s.loading, blank: !!s.blank,
    field: { value: s.address || "", focus: !!s.focus, caret: !!s.caret, zoom: s.zoom || 0, hint: s.blank || s.hint ? "Search or enter address" : "" },
    reload: s.reload,
    find: s.find, palette: s.palette, site: s.site, cursor: s.cursor, typed: s.typed, confirm: s.confirm, card: s.card, ports: s.ports, recent: s.recent,
  };
  return r;
}

export function browserpen(stage, moment) {
  // A host that names no moment (or one the page does not know) has the blank tab, as the first of the pictures.
  const state = { ...(MOMENTS[moment] || PICTURES["empty-tab-wide"]).state };
  const el = h("div", null, { class: "bp", "data-browserpen": "1" });
  function draw() {
    const W = el.clientWidth, H = el.clientHeight;
    if (!W || !H) return;
    M = resolve(state);
    el.replaceChildren();
    page(el, W, H);
    // A strip with more tabs past its end thins them out 22 in from it (the kit's `scroll_fade`).
    const strip = el.querySelector('[data-slot="strip"]');
    if (strip && strip.scrollWidth > strip.clientWidth + 0.5) strip.style.cssText += `;-webkit-mask-image:${BM.FADE};mask-image:${BM.FADE}`;
  }
  el.show = (next) => {
    Object.assign(state, next);
    draw();
  };
  // A pointer, for a page that lets the pen be touched: a port or an address in a blank tab opens the page of this machine that it names
  // (the made-up ones, PAGES; any other opens a tab whose room is empty, as the pictures have it), a tab comes to the front with what it
  // showed, and + opens a blank one. Nothing else is wired.
  const OPEN = { "port:3000": "dashboard", "port:5173": "docs", "port:8080": "files", "http://localhost:3000/": "dashboard", "http://localhost:5173/docs": "docs", "http://localhost:8080/": "files" };
  // A tab keeps what it showed: its page, the buttons' state, the zoom, the loading line, the caret and the list's cursor. A tab that
  // was not shown before begins as a fresh one, with none of the one it comes from.
  const kept = {};
  const FRESH = { address: "", site: undefined, card: undefined, back: false, forward: false, reload: undefined, loading: false, zoom: undefined, hint: undefined, caret: false, cursor: undefined, focus: false };
  const keep = () => {
    const { address, site, blank, card, back, forward, reload, loading, zoom, hint, caret, cursor, focus } = state;
    kept[state.active || 0] = { address, site, blank, card, back, forward, reload, loading, zoom, hint, caret, cursor, focus };
  };
  el.addEventListener("click", (ev) => {
    const named = ev.target.closest("[data-slot]"), name = named ? named.dataset.slot : "";
    const hit = ev.target.closest("[data-row]");
    const tabs = (state.tabs || ["New Tab"]).slice();
    if (hit && state.blank) {
      const site = OPEN[hit.dataset.row], page = site ? PAGES[site] : null;
      const title = page ? page.title : hit.dataset.row.replace(/^port:/, "localhost:").replace(/^https?:\/\//, "").replace(/\/$/, "");
      tabs[state.active || 0] = title;
      return el.show({ tabs, blank: false, focus: false, cursor: undefined, address: page ? page.url : title, site, back: false, card: undefined });
    }
    if (name.startsWith("tab-")) {
      const at = +name.slice(4);
      if (at === (state.active || 0)) return;
      keep();
      return el.show({ active: at, find: undefined, palette: undefined, confirm: undefined, ...(kept[at] || { ...FRESH, blank: tabs[at] === "New Tab" }) });
    }
    if (name === "new-tab") {
      keep();
      tabs.push("New Tab");
      return el.show({ ...FRESH, tabs, active: tabs.length - 1, blank: true, focus: true, find: undefined, palette: undefined, confirm: undefined });
    }
  });
  // What `bateri browser text` reads off the page in front: the text the browser gives of it, line by line.
  el.pageText = () => {
    const room = el.querySelector('[data-slot="room"]');
    return room ? room.innerText.split("\n").map((l) => l.trim()).filter(Boolean) : [];
  };
  if (typeof ResizeObserver === "function") new ResizeObserver(draw).observe(el);
  return el;
}
