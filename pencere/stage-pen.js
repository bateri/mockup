// Draws a pen's module where bateri's stage can show it: stage.html?pen=<pen>&moment=<name>.
//   - a pen is an ES module (`export function <pen>(stage, moment)` and `export const MOMENTS`): it is put in a pane of the
//     mock window, through the BM.Page hook, or with &bare=1 alone on the page at &w= by &h= (what `make compare` sets
//     beside a picture);
//   - a pen that has design trials of its moments has them in <pen>/variants/moments.js (`MOMENTS`: the moments no picture is
//     named for, `ALIASES`: the older names of its moments, which `&gp=<name>` takes): only the stage loads that file, so a
//     site that takes the pen does not carry them. The pens that have one are in WITH_VARIANTS.
// Pen modules are modules, so the page that loads them is served (make serve); a file:// page cannot.
const BM = globalThis.BM;
const WITH_VARIANTS = new Set(["ghpen"]);

function sheet(href) {
  return new Promise((done) => {
    const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href });
    link.onload = link.onerror = () => done();
    document.head.append(link);
  });
}

// Returns "bare" when the page is made (no window follows), else nothing.
export async function loadPen(pen, q) {
  if (!/^[\w-]+$/.test(pen)) throw new Error(`no pen called ${pen}`);
  await sheet(new URL("./pens.css", import.meta.url).href);
  await import("./marks.js");
  const mod = await import(`../${pen}/${pen}.js`);
  const make = mod[pen];
  if (typeof make !== "function") throw new Error(`${pen}/${pen}.js has no ${pen}()`);
  // What the pen alone looks like is in its own folder; the shared part is above (loaded first: the pen's rules follow it).
  await sheet(new URL(`../${pen}/${pen}.css`, import.meta.url).href);
  const moments = mod.MOMENTS || {};
  let aliases = {};
  if (WITH_VARIANTS.has(pen)) {
    // (The pen finds its moments in its own MOMENTS, so the trials are put there.)
    const more = await import(`../${pen}/variants/moments.js`);
    Object.assign(moments, more.MOMENTS);
    aliases = more.ALIASES || {};
  }
  // What `make compare` reads: the pictures this pen has a moment for, and the address that draws one.
  BM.pen = {
    name: pen,
    moments: Object.keys(moments),
    url: (name, w, h) => ({ url: `stage.html?pen=${pen}&moment=${name}&bare=1&w=${w}&h=${h}&shot=1`, w, h }),
  };
  const gp = q.get("gp");
  const moment = q.get("moment") || aliases[gp] || gp || Object.keys(moments)[0];
  const def = moments[moment] || {};
  const [pw, ph] = [q.has("w") ? +q.get("w") : (def.size || [1280, 800])[0], q.has("h") ? +q.get("h") : (def.size || [1280, 800])[1]];
  const theme = q.get("theme") || def.theme || "bateri";
  // The colours of the pen's pictures (make compare PALETTE=pen): only comparison asks for them.
  if (/^pen-/.test(theme)) {
    await import("../compare/palettes.js");
    // ... and the faces they were drawn in (compare/fonts.js).
    await (await import("../compare/fonts.js")).penFonts(pen);
  }
  const stage = { close() {}, split() {} };
  // A shot (`shot=1`, what `make compare` shoots and shows) is of the page standing still: the pen's coming-in (a 0.32 s fade and
  // zoom, `pn-in`), its caret blink and its spinner are off, else a screenshot lands in the middle of them (a washed, shrunken
  // picture, or a blank one when it lands before the first frame).
  if (q.has("shot")) {
    document.head.append(Object.assign(document.createElement("style"), { textContent: "*,*::before,*::after{animation:none!important;transition:none!important}" }));
  }
  if (q.has("bare")) {
    const host = Object.assign(document.createElement("div"), {});
    host.style.cssText = `position:relative;width:${pw}px;height:${ph}px;overflow:hidden`;
    document.body.append(host);
    const el = make(stage, moment);
    BM.theme.apply(el, theme);
    Object.assign(el.style, { left: "0", top: "0", width: `${pw}px`, height: `${ph}px` });
    host.append(el);
    return "bare";
  }
  // In the window: the pen in a tab beside a shell, as it is used. The window is the pane and the chrome round it.
  const dir = "~/code/acme-app";
  const els = new WeakMap();
  BM.Page = {
    render(term, box) {
      let el = els.get(term);
      if (!el) els.set(term, (el = make(stage, moment)));
      BM.theme.apply(el, (globalThis.mock && globalThis.mock.theme && globalThis.mock.theme.name) || theme);
      Object.assign(el.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.w - box.left - box.right}px`, height: `${box.h - box.top}px` });
      return el;
    },
  };
  BM.variant = {
    title: pen,
    theme: q.has("theme") ? undefined : def.theme,
    settings: { "mock.w": pw + 16, "mock.h": ph + 96, "mock.sidebar": false, "appearance.tab_position": "top" },
    data: () => ({
      groups: [{ id: "app", name: "acme-app" }],
      sel: pen,
      tabs: [
        { id: "sh", g: "app", ic: "prompt", t: "acme-app", dir, term: BM.term.shell({ path: BM.term.abs(dir), branch: "main", blocks: [BM.term.block("git status -sb")] }) },
        { id: pen, g: "app", ic: pen, t: pen, dir, term: BM.term.view({ view: { program: pen, title: pen, face: BM.ICONS[pen] } }) },
      ],
    }),
    aside: 0,
  };
}
