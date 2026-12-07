// toppen, the system monitor, drawn with real elements after toppen/docs/overview.png: the cards and
// their dot graphs move on every second and the table keeps its order by CPU. The processes are
// sample data.
import { h, esc, ICON, kbd, acts } from "../pencere/kit.js";

const THREADS = 8;
const COLS = 41,
  ROWS = 10;

export const PROCS = [
  [
    "rustc",
    4312,
    "you",
    104.3,
    851,
    23,
    "running",
    54.87,
    "rustc --crate-name bt_gpu --edition=2021 crates/bt-gpu/src/lib.rs",
  ],
  [
    "node",
    2960,
    "you",
    51.2,
    403,
    24,
    "running",
    460.36,
    "node node_modules/.bin/vite --port 5173",
  ],
  [
    "postgres",
    429,
    "postgres",
    12.7,
    192,
    13,
    "running",
    169.15,
    "/opt/homebrew/opt/postgresql@17/bin/postgres -D /opt/homebrew/var/postgresql@17",
  ],
  ["cargo", 4298, "you", 8.8, 146, 22, "running", 17.55, "cargo build --release"],
  [
    "WindowServer",
    152,
    "_windowserver",
    7.6,
    826,
    23,
    "running",
    9760.75,
    "/System/Library/PrivateFrameworks/SkyLight.framework/Resources/WindowServer -daemon",
  ],
  [
    "bateri",
    1201,
    "you",
    4.2,
    306,
    19,
    "running",
    472.27,
    "/Applications/bateri.app/Contents/MacOS/bateri",
  ],
  [
    "redis-server",
    310,
    "you",
    3.4,
    39,
    6,
    "running",
    419.86,
    "/opt/homebrew/opt/redis/bin/redis-server 127.0.0.1:6379",
  ],
  ["claude", 3317, "you", 3.0, 570, 11, "running", 847.44, "claude"],
  ["java", 2610, "you", 2.6, 589, 44, "running", 945.01, "java -jar build/libs/api.jar"],
  ["python3", 3170, "you", 1.9, 107, 21, "running", 642.02, "python3 -m http.server 8000"],
  [
    "Safari",
    880,
    "you",
    1.5,
    458,
    15,
    "running",
    566.54,
    "/Applications/Safari.app/Contents/MacOS/Safari",
  ],
  [
    "mds_stores",
    412,
    "root",
    1.2,
    393,
    17,
    "running",
    494.12,
    "/System/Library/Frameworks/CoreServices.framework/Frameworks/Metadata.framework/Support/mds_stores",
  ],
  ["docker", 1840, "you", 0.9, 830, 6, "running", 183.24, "com.docker.backend services"],
  ["git", 4401, "you", 0.4, 6.6, 2, "sleeping", 0.5, "git fetch origin"],
  ["zsh", 2821, "you", 0.1, 7.1, 1, "sleeping", 2.58, "-zsh"],
  ["sshd", 99, "root", 0.0, 5.2, 1, "sleeping", 0.71, "/usr/sbin/sshd -D"],
  ["launchd", 1, "root", 0.0, 21, 4, "running", 112.92, "/sbin/launchd"],
].map(([name, pid, user, cpu, mem, thr, state, time, cmd]) => ({
  name,
  pid,
  user,
  cpu,
  base: cpu,
  mem,
  thr,
  state,
  time,
  cmd,
}));


// What toppen/docs/overview.png shows. That picture is shot with the pen's own fixture, so the moment `overview` wears
// it (the rows, the figures of the cards, the lit dots read off the picture) and a count against the picture measures
// the drawing and not the sample data. The sample data the sites show is PROCS above.
const SHOT = {
  vals: [[4, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 2, 2, 3, 2, 2, 2, 3, 1, 2, 2, 2, 2, 2, 2, 3, 3, 2, 3, 3, 2, 3, 3, 3, 3, 2, 3, 4, 3], [6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6], [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 8, 9, 9, 9, 9, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 6], [1, 1, 2, 5, 4, 3, 5, 5, 6, 2, 5, 4, 5, 3, 5, 4, 3, 2, 4, 3, 2, 3, 2, 3, 2, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2], [2, 2, 2, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 7, 6, 7, 7, 7, 8, 8, 8, 8, 7, 7, 7, 7, 6, 6, 6, 6, 5, 5]],
  // The disk and network cards draw two lines each (writes in the error tone, uploads in purple), a column lit to the higher
  // of the two. The picture shows them so: the first line of each is in `vals`, the second here (net uploads, disk writes).
  w: {
    net: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    disk: [9, 8, 8, 7, 1, 1, 1, 1, 1, 1, 1, 8, 7, 7, 0, 9, 4, 8, 0, 1, 1, 1, 1, 1, 1, 0, 6, 3, 8, 6, 8, 7, 9, 5, 4, 7, 7, 9, 7, 8, 8],
  },
  cards: {
    cpu: { of: "Fixture M1 Pro", big: 25, stats: [["Load", "1.19"], ["Top core", "39%"], ["Frequency", "2.3 GHz"]] },
    net: { big: "1.3" },
    gpu: { of: "Fixture M1 Pro GPU", big: 44 },
  },
  host: ["lantern", "Fixture OS 1.0", "up 3d 0h", "load 1.19 0.96 0.80"],
  // name, pid, user, cpu, memory (MiB), threads, state, seconds, port of the command
  procs: [
    ["postgres", 324, "postgres", 128.4, 851, 23, "running", 834.87, 3032],
    ["redis-server", 296, "lantern", 116.9, 403, 24, "running", 460.36, 3028],
    ["redis-server", 429, "postgres", 115.9, 192, 13, "running", 169.15, 3047],
    ["cargo", 345, "root", 104.3, 146, 22, "running", 1075.83, 3035],
    ["redis-server", 121, "lantern", 75.7, 826, 23, "running", 160.75, 3003],
    ["Code Helper", 457, "www", 68.8, 39, 19, "running", 472.27, 3051],
    ["Code Helper", 142, "postgres", 66.4, 527, 6, "running", 419.86, 3006],
    ["sleep", 331, "root", 64.6, 306, 11, "running", 847.44, 3033],
    ["java", 261, "root", 62.5, 570, 4, "running", 945.01, 3023],
    ["Code Helper", 310, "lantern", 55.2, 39, 15, "running", 566.54, 3030],
    ["kworker", 149, "root", 53.6, 393, 17, "running", 494.12, 3007],
    ["postgres", 275, "www", 52.0, 589, 6, "running", 112.92, 3025],
    ["tmux", 184, "lantern", 50.9, 6.6, 20, "running", 940.5, 3012],
    ["kworker", 359, "lantern", 45.0, 830, 6, "running", 183.24, 3037],
    ["postgres", 170, "lantern", 44.5, 458, 23, "running", 753.24, 3010],
    ["python3", 317, "www", 43.1, 107, 21, "running", 642.02, 3031],
    ["rustc", 499, "lantern", 34.1, 52, 12, "sleeping", 971.13, 3057],
    ["zsh", 282, "postgres", 32.4, 711, 21, "sleeping", 178.71, 3026],
  ],
};

const HEADS = [
  ["name", "Name"],
  ["pid", "PID", 1],
  ["user", "User"],
  ["cpu", "CPU", 1],
  ["mem", "Memory", 1],
  ["thr", "Threads", 1],
  ["state", "State"],
  ["time", "Time", 1],
  ["cmd", "Command"],
];

const mem = (m) =>
  m >= 1024 ? `${(m / 1024).toFixed(1)} GiB` : `${m < 10 ? m.toFixed(1) : Math.round(m)} MiB`;
const time = (s) => {
  const c = Math.round(s * 100);
  return `${Math.floor(c / 6000)}:${((c % 6000) / 100).toFixed(2).padStart(5, "0")}`;
};
const clamp = (v) => Math.min(1, Math.max(0.04, v));

// The tones of a row's cells, as toppen's table sets them (src/view/parts/table.lua): the processor quiet below half
// a percent, warm from 50 and red from 90; the memory quiet below 16 MiB; the state quiet for a sleeping process.
// (The kit also warms a memory that is a fifth of the machine's; no row here holds that much.)
const cpuRole = (c) => (c < 0.5 ? "pn-quiet" : c >= 90 ? "pn-err" : c >= 50 ? "pn-warn" : "");
const memRole = (m) => (m < 16 ? "pn-quiet" : "");
const stateRole = (s) => (s === "running" ? "pn-ok" : s === "sleeping" || s === "idle" ? "pn-quiet" : "pn-dim");

// The pictures of toppen/docs this pen has a moment for: name, size in css pixels (a picture is
// drawn at twice that).
export const MOMENTS = {
  overview: { size: [1280, 800] },
};

export function toppen(stage, moment) {
  const shot = moment === "overview" ? SHOT : null;
  const procs = (
    shot
      ? shot.procs.map(([name, pid, user, cpu, mem, thr, state, time, port]) => ({
          name,
          pid,
          user,
          cpu,
          base: cpu,
          mem,
          thr,
          state,
          time,
          cmd: `/usr/local/bin/${name} --serve --port ${port} --config /etc/${name}/${name}.conf`,
        }))
      : PROCS
  ).map((p) => ({ ...p }));
  const cards = [
    {
      k: "cpu",
      tone: "accent",
      name: "CPU",
      of: "Apple M1 Pro",
      sub: `Now, on ${THREADS} threads`,
      unit: "%",
      stats: [
        ["Load", "2.43"],
        ["Top core", "97%"],
        ["Frequency", "2.3 GHz"],
      ],
      mid: 0.3,
      wob: 0.07,
    },
    {
      k: "mem",
      tone: "success",
      name: "Memory",
      of: "",
      sub: "In use of 16.0 GiB",
      big: "10.2",
      unit: "GiB",
      pill: "Normal",
      stats: [
        ["App", "8.2 GiB"],
        ["Wired", "1.3 GiB"],
        ["Compressed", "657 MiB"],
      ],
      mid: 0.64,
      wob: 0.012,
    },
    {
      k: "net",
      tone: "ansi6",
      name: "Network",
      of: "en0",
      sub: "Downloading",
      unit: "MiB/s",
      stats: [
        ["Uploading", "87 KiB/s"],
        ["Received", "40 GiB"],
        ["Sent", "6.0 GiB"],
      ],
      mid: 0.13,
      wob: 0.05,
      // Uploads, the card's second line.
      wmid: 0.06,
      wwob: 0.04,
      wtone: "var(--bt-ansi5)",
    },
    {
      k: "disk",
      tone: "warning",
      name: "Disk",
      of: "Data",
      sub: "Free of 494.0 GiB",
      big: "193",
      unit: "GiB",
      stats: [
        ["Reading", "354 KiB/s"],
        ["Writing", "673 KiB/s"],
        ["Used", "61%"],
      ],
      mid: 0.36,
      wob: 0.3,
      // Writes, the card's second line.
      wmid: 0.3,
      wwob: 0.3,
      wtone: "var(--bt-error)",
    },
    {
      k: "gpu",
      tone: "ansi5",
      name: "GPU",
      of: "Apple M1 Pro GPU",
      sub: "Now",
      unit: "%",
      stats: [
        ["Memory", "753 MiB"],
        ["Average", "49%"],
        ["Peak", "82%"],
      ],
      mid: 0.44,
      wob: 0.12,
    },
  ];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const c of cards) {
    let v = c.mid;
    c.vals = Array.from(
      { length: COLS },
      () =>
        (v = clamp(
          v +
            (c.mid - v) * 0.3 +
            (rnd() - 0.5) * c.wob * 2 +
            (c.k === "net" && rnd() < 0.09 ? 0.5 : 0),
        )),
    );
  }
  for (const c of cards) {
    if (c.wmid == null) continue;
    let v = c.wmid;
    c.w = Array.from({ length: COLS }, () => (v = clamp(v + (c.wmid - v) * 0.3 + (rnd() - 0.5) * c.wwob * 2)));
  }
  if (shot)
    cards.forEach((c, i) => {
      Object.assign(c, shot.cards[c.k] || {});
      c.vals = shot.vals[i].map((n) => n / ROWS);
      if (c.w) c.w = shot.w[c.k].map((n) => n / ROWS);
    });
  const big = (c) => {
    const v = c.vals.at(-1);
    if (shot && shot.cards[c.k]?.big != null) return shot.cards[c.k].big;
    if (c.k === "cpu") return Math.round(procs.reduce((a, p) => a + p.cpu, 0) / THREADS);
    if (c.k === "gpu") return Math.round(v * 100);
    if (c.k === "net") return (v * 10).toFixed(1);
    return c.big;
  };
  const lit = (v) => Math.max(1, Math.round(v * ROWS));
  // A column of dots is lit to the higher of a card's lines; the part both reach is in the lower one's colour.
  const column = (c, i) => {
    if (!c.w) return `--v:${lit(c.vals[i])}`;
    const a = lit(c.vals[i]);
    const b = Math.round(c.w[i] * ROWS);
    const [low, high] = b < a ? [c.wtone, "var(--tone)"] : ["var(--tone)", c.wtone];
    return `--v:${Math.max(a, b)};--lo:${Math.min(a, b)};--lc:${low};--hc:${high}`;
  };

  const el = h(`
  <div class="pn pn--top">
    <div class="tp-cards">
      ${cards
        .map(
          (c) => `
      <div class="tp-card" style="--tone:var(--bt-${c.tone})" data-card="${c.k}">
        <div class="tp-card__h"><b>${c.name}</b><span class="pn-quiet pn-cut">${c.of}</span></div>
        <div class="tp-card__s pn-dim">${c.sub}</div>
        <div class="tp-card__n"><strong data-big>${big(c)}</strong><span>${c.unit}</span>${c.pill ? `<i class="pn-pill pn-pill--ok">${c.pill}</i>` : ""}</div>
        <div class="tp-card__st">${c.stats.map(([l, v]) => `<span><u>${l}</u>${v}</span>`).join("")}</div>
        <div class="tp-graph">${c.vals.map((v, i) => `<i style="${column(c, i)}"></i>`).join("")}</div>
      </div>`,
        )
        .join("")}
    </div>
    <div class="tp-bars">
      ${[
        ["cpu", "CPU", "load 2.43"],
        ["mem", "Memory", "10 GiB"],
        ["net", "Network", ""],
        ["disk", "Disk", "Data"],
        ["gpu", "GPU", ""],
      ]
        .map(([k, name, tail]) =>
          k === "net"
            ? `<div><b>${name}</b><span class="pn-dim tp-bars__t">down <em data-bar-net>1.3</em> MiB/s · up 87 KiB/s</span></div>`
            : `<div><b>${name}</b><i class="tp-bar"><s data-bar="${k}"></s></i><em data-pct="${k}"></em><span class="pn-dim pn-cut">${tail}</span></div>`,
        )
        .join("")}
    </div>
    <div class="tp-table">
      <div class="tp-tools">
        <span class="pn-seg"><b class="is-on">Processes</b><b>Ports</b></span>
        <span class="pn-field">${ICON.search}<span class="pn-quiet tp-ph">Filter: name, /regex/, user:, cpu&gt;50  ·  /</span></span>
        <span class="pn-dim tp-count">54 processes</span>
        <span class="pn-sp"></span>
        <span class="pn-seg tp-shape"><b class="is-on">Flat</b><b>Tree</b><b>Group</b></span>
      </div>
      <div class="tp-th tp-grid">
        ${HEADS.map(([k, label, right]) => `<button type="button" data-act="sort" data-k="${k}" class="${right ? "pn-r" : ""}"><span>${label}</span>${ICON.chevron}</button>`).join("")}
      </div>
      <div class="tp-body" data-body></div>
    </div>
    <div class="pn-keys">
      <span>${shot ? shot.host[0] : "mac"}</span><span class="tp-os">${shot ? shot.host[1] : "macOS 15.4"}</span><span>${shot ? shot.host[2] : "up 3d 0h"}</span><span class="tp-load">${shot ? shot.host[3] : "load 2.43 2.10 1.84"}</span>
      <span class="pn-warn" data-paused hidden>paused</span>
      <span class="pn-sp"></span>
      <span class="tp-every">every 1 s</span>
      <span class="tp-k">${kbd("/")}filter</span><span class="tp-k">${kbd("⌘", "K")}commands</span><span class="tp-k">${kbd("?")}keys</span>
      <button type="button" data-act="pause" aria-pressed="false">${kbd("Space")}<span data-pause-label>pause</span></button>
    </div>
  </div>`);

  const body = el.querySelector("[data-body]");
  let sort = "cpu",
    desc = true,
    sel = procs[0].pid,
    paused = false,
    held = false;
  const order = () => {
    const dir = desc ? -1 : 1;
    procs.sort(
      (a, b) =>
        (typeof a[sort] === "string" ? a[sort].localeCompare(b[sort]) : a[sort] - b[sort]) * dir ||
        a.pid - b.pid,
    );
  };
  const paintRows = () => {
    const focused = body.contains(document.activeElement)
      ? document.activeElement.dataset.pid
      : null;
    body.innerHTML = procs
      .map(
        (p) => `
      <button type="button" class="tp-tr tp-grid${p.pid === sel ? " is-sel" : ""}" data-act="pick" data-pid="${p.pid}" aria-pressed="${p.pid === sel}">
        <span class="tp-name pn-cut">${esc(p.name)}</span><span class="pn-r pn-dim">${p.pid}</span><span class="pn-cut">${p.user}</span>
        <span class="pn-r ${cpuRole(p.cpu)}">${p.cpu.toFixed(1)}%</span>
        <span class="pn-r ${memRole(p.mem)}">${mem(p.mem)}</span><span class="pn-r pn-dim">${p.thr}</span>
        <span class="${stateRole(p.state)}">${p.state}</span><span class="pn-r pn-dim">${time(p.time)}</span>
        <span class="pn-dim pn-cut">${esc(p.cmd)}</span>
      </button>`,
      )
      .join("");
    if (focused) body.querySelector(`[data-pid="${focused}"]`)?.focus({ preventScroll: true });
  };
  const paintHead = () => {
    for (const b of el.querySelectorAll(".tp-th button")) {
      const on = b.dataset.k === sort;
      b.classList.toggle("is-on", on);
      b.classList.toggle("is-up", on && !desc);
      b.setAttribute("aria-sort", on ? (desc ? "descending" : "ascending") : "none");
    }
  };
  const paintCards = () => {
    for (const c of cards) {
      const card = el.querySelector(`[data-card="${c.k}"]`);
      card.querySelector("[data-big]").textContent = big(c);
      const cols = card.querySelectorAll(".tp-graph i");
      c.vals.forEach((v, i) => cols[i].setAttribute("style", column(c, i)));
    }
    const cpu = big(cards[0]);
    const pct = { cpu, mem: 64, disk: 61, gpu: big(cards[4]) };
    for (const k in pct) {
      el.querySelector(`[data-bar="${k}"]`).style.width = pct[k] + "%";
      el.querySelector(`[data-pct="${k}"]`).textContent = pct[k] + "%";
    }
    el.querySelector("[data-bar-net]").textContent = big(cards[2]);
  };
  order();
  paintRows();
  paintHead();
  paintCards();

  body.addEventListener("pointerenter", () => (held = true));
  body.addEventListener("pointerleave", () => (held = false));
  // A press that began in the table holds its rows still until it is let go, wherever the pointer is let go: that is heard on the
  // window while the element runs (start and stop below), so that a page which makes and drops elements leaves nothing on it.
  let down = false;
  const release = () => (down = false);
  body.addEventListener("pointerdown", () => (down = true));

  function tick() {
    for (const c of cards) {
      const v = c.vals.at(-1);
      c.vals.push(
        clamp(
          v +
            (c.mid - v) * 0.3 +
            (Math.random() - 0.5) * c.wob * 2 +
            (c.k === "net" && Math.random() < 0.09 ? 0.5 : 0),
        ),
      );
      c.vals.shift();
      if (c.w) {
        const w = c.w.at(-1);
        c.w.push(clamp(w + (c.wmid - w) * 0.3 + (Math.random() - 0.5) * c.wwob * 2));
        c.w.shift();
      }
    }
    for (const p of procs) {
      if (p.base >= 0.2) p.cpu = Math.max(0, p.base * (1 + (Math.random() - 0.5) * 0.14));
      if (p.state === "running") p.time += p.cpu / 100;
    }
    if (!held) order();
    if (!down) paintRows();
    paintCards();
  }

  acts(el, {
    sort: (b) => {
      const k = b.dataset.k;
      if (k === sort) desc = !desc;
      else {
        sort = k;
        desc = !["name", "user", "state", "cmd"].includes(k);
      }
      order();
      paintRows();
      paintHead();
    },
    pick: (b) => {
      sel = +b.dataset.pid;
      paintRows();
    },
    pause: (b) => {
      paused = !paused;
      b.setAttribute("aria-pressed", String(paused));
      el.querySelector("[data-pause-label]").textContent = paused ? "resume" : "pause";
      el.querySelector("[data-paused]").hidden = !paused;
    },
  });

  let timer = 0;
  el.start = () => {
    if (timer) return;
    down = false;
    addEventListener("pointerup", release);
    addEventListener("pointercancel", release);
    timer = setInterval(() => paused || tick(), 1000);
  };
  el.stop = () => {
    clearInterval(timer);
    timer = 0;
    removeEventListener("pointerup", release);
    removeEventListener("pointercancel", release);
  };
  return el;
}
