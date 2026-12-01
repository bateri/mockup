// dockerpen, Docker in the pane, drawn with real elements after the pen's own page (dockerpen/src/view at
// 5877215): the rail with the engine, the list of containers grouped by compose project with its bar and
// columns, and a container's detail beside it (over it in a narrow pane). All / Running / Stopped / Issues
// filter the list, a group's heading folds it, a row opens its detail. "Issues" are the unhealthy and those
// that exited with an error. The containers are sample data. The pictures `make compare` sets this against are
// drawn headless from the pen's own page, fed by a stand-in program (see the page that command writes); the
// moments `containers` and `narrow` wear what that stand-in sent (SHOT: the readings, the engine's name, the
// dates the page shows as a dash), and what a site shows without a moment is the sample data of this file.
import { h, acts } from "../pencere/kit.js";

// The page's icons (dockerpen/src/assets/icons: Lucide's, 24 wide, drawn at the size the page asks).
const LU = {
  "boxes": "<path d=\"M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3-4.03 2.42Z\"/><path d=\"m7 16.5-4.74-2.85\"/><path d=\"m7 16.5 5-3\"/><path d=\"M7 16.5v5.17\"/><path d=\"M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5l-5 3Z\"/><path d=\"m17 16.5-5-3\"/><path d=\"m17 16.5 4.74-2.85\"/><path d=\"M17 16.5v5.17\"/><path d=\"M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0l-3 1.8Z\"/><path d=\"M12 8 7.26 5.15\"/><path d=\"m12 8 4.74-2.85\"/><path d=\"M12 13.5V8\"/>",
  "layers": "<path d=\"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z\"/><path d=\"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12\"/><path d=\"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17\"/>",
  "hard-drive": "<path d=\"M10 16h.01\"/><path d=\"M2.212 11.577a2 2 0 0 0-.212.896V18a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5.527a2 2 0 0 0-.212-.896L18.55 5.11A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z\"/><path d=\"M21.946 12.013H2.054\"/><path d=\"M6 16h.01\"/>",
  "network": "<rect x=\"16\" y=\"16\" width=\"6\" height=\"6\" rx=\"1\"/><rect x=\"2\" y=\"16\" width=\"6\" height=\"6\" rx=\"1\"/><rect x=\"9\" y=\"2\" width=\"6\" height=\"6\" rx=\"1\"/><path d=\"M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3\"/><path d=\"M12 12V8\"/>",
  "box": "<path d=\"M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z\"/><path d=\"m3.3 7 8.7 5 8.7-5\"/><path d=\"M12 22V12\"/>",
  "activity": "<path d=\"M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2\"/>",
  "download": "<path d=\"M12 15V3\"/><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/><path d=\"m7 10 5 5 5-5\"/>",
  "sparkles": "<path d=\"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z\"/><path d=\"M20 2v4\"/><path d=\"M22 4h-4\"/><circle cx=\"4\" cy=\"20\" r=\"2\"/>",
  "search": "<path d=\"m21 21-4.34-4.34\"/><circle cx=\"11\" cy=\"11\" r=\"8\"/>",
  "folder-tree": "<path d=\"M20 10a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2.5a1 1 0 0 1-.8-.4l-.9-1.2A1 1 0 0 0 15 3h-2a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1Z\"/><path d=\"M20 21a1 1 0 0 0 1-1v-3a1 1 0 0 0-1-1h-2.9a1 1 0 0 1-.88-.55l-.42-.85a1 1 0 0 0-.92-.6H13a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1Z\"/><path d=\"M3 5a2 2 0 0 0 2 2h3\"/><path d=\"M3 3v13a2 2 0 0 0 2 2h3\"/>",
  "arrow-down-wide-narrow": "<path d=\"m3 16 4 4 4-4\"/><path d=\"M7 20V4\"/><path d=\"M11 4h10\"/><path d=\"M11 8h7\"/><path d=\"M11 12h4\"/>",
  "chevron-down": "<path d=\"m6 9 6 6 6-6\"/>",
  "chevron-right": "<path d=\"m9 18 6-6-6-6\"/>",
  "square": "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"/>",
  "rotate-cw": "<path d=\"M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8\"/><path d=\"M21 3v5h-5\"/>",
  "scroll-text": "<path d=\"M15 12h-5\"/><path d=\"M15 8h-5\"/><path d=\"M19 17V5a2 2 0 0 0-2-2H4\"/><path d=\"M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3\"/>",
  "square-terminal": "<path d=\"m7 11 2-2-2-2\"/><path d=\"M11 13h4\"/><rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" ry=\"2\"/>",
  "ellipsis": "<circle cx=\"12\" cy=\"12\" r=\"1\"/><circle cx=\"19\" cy=\"12\" r=\"1\"/><circle cx=\"5\" cy=\"12\" r=\"1\"/>",
  "play": "<path d=\"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z\"/>",
  "x": "<path d=\"M18 6 6 18\"/><path d=\"m6 6 12 12\"/>",
  "copy": "<rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\"/><path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\"/>",
  "external-link": "<path d=\"M15 3h6v6\"/><path d=\"M10 14 21 3\"/><path d=\"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6\"/>",
  "trash-2": "<path d=\"M10 11v6\"/><path d=\"M14 11v6\"/><path d=\"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6\"/><path d=\"M3 6h18\"/><path d=\"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2\"/>",
  "pause": "<rect x=\"14\" y=\"3\" width=\"5\" height=\"18\" rx=\"1\"/><rect x=\"5\" y=\"3\" width=\"5\" height=\"18\" rx=\"1\"/>",
  "cpu": "<path d=\"M12 20v2\"/><path d=\"M12 2v2\"/><path d=\"M17 20v2\"/><path d=\"M17 2v2\"/><path d=\"M2 12h2\"/><path d=\"M2 17h2\"/><path d=\"M2 7h2\"/><path d=\"M20 12h2\"/><path d=\"M20 17h2\"/><path d=\"M20 7h2\"/><path d=\"M7 20v2\"/><path d=\"M7 2v2\"/><rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"2\"/><rect x=\"8\" y=\"8\" width=\"8\" height=\"8\" rx=\"1\"/>",
  "memory-stick": "<path d=\"M12 12v-2\"/><path d=\"M12 18v-2\"/><path d=\"M16 12v-2\"/><path d=\"M16 18v-2\"/><path d=\"M2 11h1.5\"/><path d=\"M20 18v-2\"/><path d=\"M20.5 11H22\"/><path d=\"M4 18v-2\"/><path d=\"M8 12v-2\"/><path d=\"M8 18v-2\"/><rect x=\"2\" y=\"6\" width=\"20\" height=\"10\" rx=\"2\"/>",
  "heart-pulse": "<path d=\"M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5\"/><path d=\"M3.22 13H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27\"/>",
  "check": "<path d=\"M20 6 9 17l-5-5\"/>",
};
const lu = (name, size = 14, cls = "") =>
  `<svg class="dk-i ${cls}" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${LU[name]}</svg>`;

// The containers: the state the page names (health decides a running one's disc), what the list's status
// column says, and what the detail reads. `cpu0` and `mem0` are the figures the readings go round (none where
// the container is not running), `limit` its memory limit in bytes.
const C = [
  {
    name: "shop-api-1",
    group: "shop",
    service: "api",
    image: "node:22-alpine",
    id: "aaaaaaaaaaaa",
    state: "running",
    health: "healthy",
    tone: "ok",
    word: "healthy",
    up: "up 3m",
    cpu0: 12.5,
    mem0: 50541363,
    limit: 536870912,
    cpuOf: "of 1.5 cpu",
    ports: [[3000, 3000, "tcp"], [null, 9229, "tcp"]],
    command: "docker-entrypoint.sh node server.js",
    restarts: "2",
    policy: "on-failure:3",
    dir: "/app",
    user: "node",
    limits: "512 MiB memory · 1.5 cpus",
    nets: [["shop_default", "172.18.0.7", "api"]],
    mounts: [["volume", "shop_api-data", "/data"]],
    checks: [["pass", "ok", "1m ago"]],
    labels: 1,
  },
  {
    name: "shop-db-1",
    group: "shop",
    service: "db",
    image: "postgres:17-alpine",
    id: "cccccccccccc",
    state: "running",
    health: "starting",
    tone: "warn",
    word: "starting",
    up: "up 3m",
    cpu0: 20,
    mem0: 222298112,
    limit: 1073741824,
    command: "docker-entrypoint.sh postgres",
    restarts: "0",
    policy: "unless-stopped",
  },
  {
    name: "shop-mailer-1",
    group: "shop",
    service: "mailer",
    image: "busybox",
    id: "ffffffffffff",
    state: "exited",
    tone: "err",
    word: "exited 1",
    up: "2m ago",
    off: true,
    issue: true,
    command: "python mailer.py",
    restarts: "3",
    policy: "on-failure:3",
  },
  {
    name: "shop-search-1",
    group: "shop",
    service: "search",
    image: "busybox",
    id: "dddddddddddd",
    state: "running",
    health: "unhealthy",
    tone: "err",
    word: "unhealthy",
    up: "up 3m",
    issue: true,
    command: "meilisearch --env production",
    restarts: "0",
    policy: "unless-stopped",
  },
  {
    name: "shop-web-1",
    group: "shop",
    service: "web",
    image: "nginx:alpine",
    id: "bbbbbbbbbbbb",
    state: "running",
    tone: "ok",
    word: "running",
    up: "up 3m",
    cpu0: 0.4,
    mem0: 6710886,
    limit: 268435456,
    command: "nginx -g 'daemon off;'",
    restarts: "0",
    policy: "unless-stopped",
  },
  {
    name: "toolbox",
    group: "standalone",
    service: "",
    image: "redis:alpine",
    id: "eeeeeeeeeeee",
    state: "running",
    tone: "ok",
    word: "running",
    up: "up 1h",
    command: "docker-entrypoint.sh redis-server",
    restarts: "0",
    policy: "no",
  },
  {
    name: "blog-site-1",
    group: "blog",
    service: "site",
    image: "nginx:alpine",
    id: "111111111111",
    state: "exited",
    tone: "off",
    word: "exited 0",
    up: "20h ago",
    off: true,
    command: "nginx -g 'daemon off;'",
    restarts: "0",
    policy: "no",
  },
];
// The projects in the order the page lists them, the name it shows each by.
const GROUPS = [
  ["shop", "shop"],
  ["blog", "blog"],
  ["standalone", "Standalone"],
];
const FILTERS = [
  ["all", "All", () => true],
  ["running", "Running", (c) => !c.off],
  ["stopped", "Stopped", (c) => c.off],
  ["issues", "Issues", (c) => c.issue],
];
const count = (k) => C.filter(FILTERS.find((f) => f[0] === k)[2]).length;
// What the list names a container: its service inside a project, its whole name elsewhere.
const shown = (c) => (c.group !== "standalone" ? c.service : c.name);

// The last 24 readings of a running container (what the cards of the detail and the rows draw), and what they
// say now. The stand-in the pictures were shot with sends a sine round each figure, the same for a name each
// time; a site shows the same shapes shifted by a little.
const SAMPLES = 24;
const reading = (c, i, shot) => {
  const L = c.name.length + (shot ? 0 : 3);
  return {
    cpu: c.cpu0 * (1 + 0.35 * Math.sin(i * 0.9 + L) + 0.2 * Math.sin(i * 2.3)),
    mem: c.mem0 * (1 + 0.04 * Math.sin(i * 0.5 + L)),
    nin: 1500 * (1 + 0.6 * Math.sin(i * 1.1 + L)),
    nout: 2100 * (1 + 0.5 * Math.sin(i * 0.7)),
  };
};
const rate = (v) => (v >= 1000 ? `${(v / 1000).toFixed(1)} KB/s` : `${Math.round(v)} B/s`);
const mib = (v) => v / 1048576;
const memTight = (v) => (mib(v) >= 100 ? `${Math.round(mib(v))}MiB` : `${mib(v).toFixed(1)}MiB`);
const memFull = (v) =>
  mib(v) >= 1024 ? `${(mib(v) / 1024).toFixed(2)} GiB` : mib(v) >= 100 ? `${Math.round(mib(v))} MiB` : `${mib(v).toFixed(1)} MiB`;
const pct = (v) => `${v.toFixed(1)}%`;
// A line of readings as the page's chart draws it: the readings as a share of `top` (a seventh above the highest
// where none is said), the line a little in from the box at the top and the bottom (measured on the pictures).
const flat = () => Array(SAMPLES).fill(1);
const norm = (xs, top) => {
  const m = top || Math.max(...xs, 1e-9) * 1.15;
  return xs.map((v) => Math.max(0, Math.min(1, v / m)));
};
// A line of readings the way the pen draws one (the kit's paint_spark): the width cut into one-pixel columns, each
// with a box under the line (the area) and a box for the line itself, as tall as the line rises or falls across that
// column and at least a pixel; the line a pixel in from the top and the bottom of the box. The steps of the picture's
// line are those boxes, not a stroke, so they are drawn as boxes here too.
const chart = (pts, w, hh, cls = "") => {
  const n = pts.length;
  const yAt = (v) => 1 + (hh - 2) * (1 - v);
  const lineAt = (x) => {
    const at = Math.min((x / w) * (n - 1), n - 1);
    const i = Math.floor(at);
    const a = pts[i];
    const b = pts[Math.min(i + 1, n - 1)];
    return yAt(a + (b - a) * (at - i));
  };
  let area = "";
  let line = "";
  for (let c = 0; c < Math.floor(w); c++) {
    const y0 = lineAt(c);
    const y1 = lineAt(c + 1);
    area += `M${c} ${((y0 + y1) / 2).toFixed(2)}h1V${hh}h-1z`;
    line += `M${c} ${(Math.min(y0, y1) - 0.5).toFixed(2)}h1V${(Math.max(y0, y1) + 0.5).toFixed(2)}h-1z`;
  }
  return `<svg class="pn-spark ${cls}" viewBox="0 0 ${w} ${hh}" preserveAspectRatio="none" aria-hidden="true"><path d="${area}" class="pn-spark-f"/><path d="${line}" class="pn-spark-l"/></svg>`;
};


// What the stand-in the pictures were shot with says that the sample data above does not: how long ago api started
// (the page counts it from a start time the stand-in sends).
const SHOT = { ago: { "shop-api-1": "1m" } };

// What the pictures show: name and size in css pixels (a picture is drawn at twice that, in the palette of the
// shot driver, which is the page's own).
export const MOMENTS = {
  containers: { size: [1300, 760] },
  narrow: { size: [680, 440] },
};

export function dockerpen(stage, moment) {
  const shot = moment === "containers" || moment === "narrow";
  const narrow = moment === "narrow";
  // The narrow picture has the cursor on the group (its row offers stop and restart for the whole of it) and the
  // detail closed; the wide one has it on a container, with the detail open beside the list.
  let filter = "all",
    sel = "shop-api-1",
    open = narrow ? false : "auto",
    cursor = narrow ? "group:shop" : "";
  const folded = new Set(["blog"]);
  const series = Object.fromEntries(
    C.filter((c) => c.cpu0).map((c) => [c.name, Array.from({ length: SAMPLES }, (_, j) => reading(c, j + 1, shot))]),
  );
  const last = (c) => series[c.name][SAMPLES - 1];
  const live = Object.fromEntries(C.filter((c) => series[c.name]).map((c) => [c.name, last(c).cpu]));
  const issues = count("issues");
  // What all the containers take: the sum of the readings of each, as the engine card draws it.
  const total = (key) =>
    Array.from({ length: SAMPLES }, (_, j) => Object.values(series).reduce((t, s) => t + s[j][key], 0));
  const engineCpu = total("cpu"),
    engineMem = total("mem");
  const ENGINE = shot ? "Ubuntu 24.04 LTS" : "Docker Desktop";

  const SECTIONS = [
    ["Containers", "boxes"],
    ["Images", "layers", 3],
    ["Volumes", "hard-drive", 1],
    ["Networks", "network", 2],
    ["System", "box"],
    ["Activity", "activity"],
  ];
  const btn = (act, icon, label, cls = "") =>
    `<button type="button" class="dk-b ${cls}" ${act ? `data-act="${act}"` : ""} ${label ? "" : `aria-label="${icon}"`}>${lu(icon, 13)}${label ? `<span>${label}</span>` : ""}</button>`;
  const key = (k) => `<span class="dk-kb">${k}</span>`;
  const hint = (k, label) => `<span class="dk-hint">${key(k)}${label ? `<span>${label}</span>` : ""}</span>`;

  const el = h(`
  <div class="pn pn--dock">
    <div class="dk-in">
      <nav class="dk-rail" aria-label="Sections">
        ${SECTIONS.map(
          ([n, ic, c], i) =>
            `<span class="dk-ri${i === 0 ? " is-on" : ""}">${lu(ic, 15)}<span class="dk-rt">${n}</span>${i === 0 ? `<b class="dk-badge">${issues}</b><s class="dk-dot2"></s>` : c ? `<i>${c}</i>` : ""}</span>`,
        ).join("")}
        <div class="dk-eng">
          <div class="dk-eng__n"><i class="dk-halo"></i><span>${ENGINE}</span></div>
          <div class="dk-meter"><u>cpu</u>${chart(norm(engineCpu), 80, 14, "dk-sp")}<em>${Math.round(engineCpu[SAMPLES - 1])}%</em></div>
          <div class="dk-meter"><u>mem</u>${chart(flat(), 80, 14, "dk-sp dk-sp--ok")}<em>${memTight(engineMem[SAMPLES - 1])}</em></div>
          <p>5 running · 6 cpu · 11.7GiB</p>
        </div>
      </nav>
      <section class="dk-list">
        <div class="dk-head">
          <strong>Containers</strong><span class="dk-sub">${count("running")} running · ${C.length} total</span>
          <span class="pn-sp"></span>
          ${btn("", "download", "Pull", "dk-verb")}${btn("", "sparkles", "Clean up", "dk-verb")}
        </div>
        <div class="dk-bar">
          <span class="dk-field">${lu("search", 14)}<span class="dk-ph">Filter by name, image or port</span><span class="dk-kb dk-kb--s">/</span></span>
          <div class="dk-segs" role="group" aria-label="Show">${FILTERS.map(
            ([k, n]) =>
              `<button type="button" data-act="filter" data-k="${k}" aria-pressed="${k === "all"}">${n}<i class="${k === "issues" ? "pn-err" : ""}">${count(k)}</i></button>`,
          ).join("")}</div>
          <button type="button" class="dk-b dk-grp is-sel" aria-label="Group by compose project" aria-pressed="true">${lu("folder-tree", 14)}</button>
          <button type="button" class="dk-b dk-sort" aria-label="Sort by name">${lu("arrow-down-wide-narrow", 13)}<span>Name</span></button>
        </div>
        <div class="dk-cols dk-row"><span></span><span class="dk-n">NAME${lu("chevron-down", 11)}</span><span class="dk-im">IMAGE</span><span>CPU</span><span class="dk-me">MEMORY</span><span class="dk-po">PORTS</span><span>STATUS</span></div>
        <div class="dk-rows" data-rows></div>
      </section>
      <aside class="dk-detail" data-detail data-open="${open}"></aside>
    </div>
    <div class="dk-keys" data-keys></div>
  </div>`);

  const rows = el.querySelector("[data-rows]"),
    detail = el.querySelector("[data-detail]"),
    keys = el.querySelector("[data-keys]");
  const cpuText = (c) => pct(live[c.name]);

  // The disc of what a container is doing: a disc in a halo where it runs (red where unhealthy, amber while it
  // starts), a ring where it does not (red where it failed).
  const dot = (c) =>
    c.state === "running"
      ? `<i class="dk-dot dk-dot--${c.tone === "err" ? "err" : c.tone === "warn" ? "warn" : "ok"}"></i>`
      : `<i class="dk-ring dk-ring--${c.issue ? "err" : "off"}"></i>`;
  const verbs = (c, g) =>
    `<span class="dk-rv">${lu(g || !c.off ? "square" : "play", 12)}${lu("rotate-cw", 12)}${g ? "" : `${lu("scroll-text", 12)}${lu("square-terminal", 12)}${lu("ellipsis", 13)}`}</span>`;

  // The line of keys says what the cursor can do: a group takes no shell or logs.
  function paintKeys() {
    const onGroup = cursor.startsWith("group:");
    keys.innerHTML = `<div class="dk-hints">${hint("s", "stop")}${hint("r", "restart")}${onGroup ? "" : hint("e", "open a shell") + hint("l", "logs")}${hint(".", "more")}${hint("space", "mark")}</div>
      <span class="pn-sp"></span>
      <div class="dk-hints">${hint(":", "commands")}${hint("?", "")}<span class="dk-eh"><i class="dk-halo"></i></span></div>`;
  }

  function paintRows() {
    const keep = FILTERS.find((f) => f[0] === filter)[2];
    rows.innerHTML = GROUPS.map(([g, title]) => {
      const all = C.filter((c) => c.group === g),
        list = all.filter(keep);
      if (!list.length) return "";
      const up = all.filter((c) => !c.off).length,
        bad = all.filter((c) => c.issue).length;
      const closed = filter === "all" && folded.has(g);
      const on = cursor === `group:${g}`;
      return `
      <button type="button" class="dk-grow${on ? " is-sel" : ""}" data-act="fold" data-g="${g}" aria-expanded="${!closed}">
        ${lu(closed ? "chevron-right" : "chevron-down", 14, "dk-gc")}<b>${title}</b>
        <span class="dk-bars">${all.map((c) => `<i class="dk-${c.issue ? "err" : c.off ? "off" : "ok"}"></i>`).join("")}</span>
        <span class="dk-gs">${up}/${all.length} up${bad ? ` · ${bad} with ${bad === 1 ? "an issue" : "issues"}` : ""}</span>
        <span class="pn-sp"></span>${on ? verbs(null, true) : ""}
      </button>
      ${
        closed
          ? ""
          : list
              .map((c) => {
                const here = c.name === sel && cursor === "";
                const tag = c.issue || c.health === "starting" ? `<em class="dk-tag dk-tag--${c.tone}">${c.word}</em>` : "";
                const s = series[c.name];
                const l = s && last(c);
                return `
      <button type="button" class="dk-row dk-r${c.off ? " is-off" : ""}${here ? (open === false ? " is-sel is-list" : " is-sel") : ""}" data-act="pick" data-name="${c.name}">
        <span class="dk-d">${dot(c)}</span>
        <span class="dk-nm"><b class="pn-cut">${shown(c)}</b>${tag}</span>
        <span class="dk-im pn-dim pn-cut">${c.image}</span>
        <span class="dk-cpu">${s ? `${chart(norm(s.map((r) => r.cpu)), 36, 14, "dk-sp")}<em data-cpu="${c.name}">${cpuText(c)}</em>` : `<u>–</u>`}</span>
        <span class="dk-me">${s ? `<s class="dk-mb"><i style="--v:${Math.max(3, (l.mem / c.limit) * 100).toFixed(1)}%"></i></s><em>${memTight(l.mem)}</em>` : `<u>–</u>`}</span>
        <span class="dk-po">${c.ports ? c.ports.filter((p) => p[0]).map((p) => `<i class="dk-pt">:${p[0]}</i>`).join("") : ""}</span>
        <span class="dk-st">${here ? verbs(c) : `<span class="pn-dim">${c.up}</span>`}</span>
      </button>`;
              })
              .join("")
      }`;
    }).join("");
    for (const b of el.querySelectorAll("[data-act=filter]"))
      b.setAttribute("aria-pressed", String(b.dataset.k === filter));
    paintKeys();
  }

  function paintDetail() {
    const c = C.find((x) => x.name === sel);
    detail.dataset.open = String(open);
    const s = series[c.name];
    const l = s && last(c);
    const card = (ic, label, big, sub, graph) =>
      `<div class="dk-card"><u>${lu(ic, 12)}<span>${label}</span></u><div class="dk-cv">${big}${sub ? `<span class="dk-of">${sub}</span>` : ""}</div>${graph || ""}</div>`;
    const kv = (k, v) => `<div class="dk-kv"><span>${k}</span><div>${v}</div></div>`;
    const both = s ? Math.max(...s.map((r) => r.nin), ...s.map((r) => r.nout)) : 1;
    const dash = shot ? "–" : "2026-11-30 09:41";
    detail.innerHTML = `
      <div class="dk-dh">${dot(c)}<strong class="pn-cut">${c.name}</strong><button type="button" class="dk-b" data-act="close" aria-label="Close">${lu("x", 14)}</button></div>
      <div class="dk-ds"><em class="dk-tag dk-tag--${c.tone}">${c.word}</em><span class="pn-dim pn-cut">${c.image}</span><span class="dk-id">${c.id}${lu("copy", 11)}</span>${c.service ? `<span class="pn-quiet pn-cut">${c.group} / ${c.service}</span>` : ""}</div>
      <div class="dk-dv">
        ${(c.off ? [["play", "Start"]] : [["square", "Stop"], ["rotate-cw", "Restart"], ["pause", "Pause"], ["square-terminal", "Shell"]]).map(([i, n]) => `<span class="dk-b dk-b--d">${lu(i, 12)}<span>${n}</span></span>`).join("")}
        <span class="pn-sp"></span><span class="dk-b dk-rm">${lu("trash-2", 13)}</span>
      </div>
      <div class="dk-tabs"><span class="is-on">Overview</span><span>Logs</span><span>Environment</span><span>Processes</span><span>Inspect</span></div>
      <div class="dk-scroll"><div class="dk-body">
        ${
          s
            ? `<div class="dk-cards">
          ${card("cpu", "CPU", `<em data-cpu-big>${cpuText(c)}</em>`, c.cpuOf || "of one cpu", chart(norm(s.map((r) => r.cpu)), 169, 54, "dk-g"))}
          ${card("memory-stick", "MEMORY", memFull(l.mem), `of ${memFull(c.limit)}`, chart(flat(), 169, 54, "dk-g dk-g--ok"))}
          ${card("network", "NETWORK", `<span class="dk-dn">↓ ${rate(l.nin)}</span><span class="dk-up">↑ ${rate(l.nout)}</span>`, "", chart(norm(s.map((r) => r.nin), both), 169, 54, "dk-g dk-g--info") + chart(norm(s.map((r) => r.nout), both), 169, 54, "dk-g dk-g--warn dk-g--over"))}
          <div class="dk-card"><u>${lu("hard-drive", 12)}<span>DISK AND PROCESSES</span></u><div class="dk-dk"><span>read</span><span>0 B/s</span><span>write</span><span>4.1 KB/s</span><span>processes</span><span>11</span></div></div>
        </div>`
            : ""
        }
        ${
          c.ports
            ? `<div class="dk-sec"><u class="dk-st2">PORTS</u>${c.ports
                .map(([pub, priv, t]) =>
                  pub
                    ? `<div class="dk-pr"><span class="dk-pv"><b>${pub}</b><i> → </i>${priv}/${t}</span><span class="dk-b">${lu("copy", 12)}</span><span class="dk-b">${lu("external-link", 12)}<span>Open</span></span></div>`
                    : `<div class="dk-pr"><span class="dk-pv"><i>not published · </i>${priv}/${t}</span></div>`,
                )
                .join("")}</div>`
            : ""
        }
        <div class="dk-sec dk-sec--kv"><u class="dk-st2">CONTAINER</u>
          ${kv("image", c.image)}${kv("command", c.command)}${kv("created", dash)}${kv(c.off ? "finished" : "started", c.off ? dash : `${dash} <i>(${(shot && SHOT.ago[c.name]) || c.up.replace("up ", "")} ago)</i>`)}
          ${kv("restarts", `${c.restarts} <i>· policy ${c.policy}</i>`)}${c.dir ? kv("working dir", c.dir) : ""}${c.user ? kv("user", c.user) : ""}${kv("platform", "linux")}${c.limits ? kv("limits", c.limits) : ""}
        </div>
        ${c.nets ? `<div class="dk-sec"><u class="dk-st2">NETWORKS</u>${c.nets.map(([n, ip, a]) => `<div class="dk-pr dk-pr--n">${lu("network", 13)}<b>${n}</b><span>${ip}</span><i>${a}</i></div>`).join("")}</div>` : ""}
        ${c.mounts ? `<div class="dk-sec"><u class="dk-st2">MOUNTS</u>${c.mounts.map(([t, n, d]) => `<div class="dk-pr dk-pr--m"><em class="dk-tag dk-tag--info">${t}</em><span>${n}<i> → </i>${d}</span></div>`).join("")}</div>` : ""}
        ${c.checks ? `<div class="dk-sec"><u class="dk-st2">${lu("heart-pulse", 12)}HEALTH CHECKS</u>${c.checks.map(([w, o, a]) => `<div class="dk-pr dk-pr--m"><em class="dk-tag dk-tag--ok">${w}</em><span>${o}</span><i class="dk-ago">${a}</i></div>`).join("")}</div>` : ""}
        ${c.labels ? `<div class="dk-sec"><u class="dk-st2">LABELS<span class="dk-b">Show ${c.labels}</span></u></div>` : ""}
      </div></div>`;
  }
  paintRows();
  paintDetail();

  acts(el, {
    filter: (b) => {
      filter = b.dataset.k;
      paintRows();
    },
    fold: (b) => {
      const g = b.dataset.g;
      folded.has(g) ? folded.delete(g) : folded.add(g);
      cursor = `group:${g}`;
      paintRows();
    },
    pick: (b) => {
      sel = b.dataset.name;
      cursor = "";
      open = true;
      paintRows();
      paintDetail();
    },
    close: () => {
      open = false;
      paintRows();
      paintDetail();
    },
  });

  // Live: the processor share of the running containers moves.
  let timer = 0;
  el.start = () => {
    if (timer) return;
    timer = setInterval(() => {
      for (const c of C) if (series[c.name]) live[c.name] = last(c).cpu * (1 + (Math.random() - 0.5) * 0.16);
      for (const e of el.querySelectorAll("[data-cpu]")) e.textContent = pct(live[e.dataset.cpu]);
      const big = el.querySelector("[data-cpu-big]");
      if (big) big.textContent = pct(live[sel]);
    }, 1000);
  };
  el.stop = () => {
    clearInterval(timer);
    timer = 0;
  };
  return el;
}
