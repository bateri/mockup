// sqlpen, the SQL client, drawn with real elements after sqlpen/docs/grid.png: the tables at the
// left, the editor above, the result below. Run runs the statement under the caret; one press on a
// table opens its columns and two show its rows; a column's name in the result sorts by it. The
// database is opened read-only, which the READ ONLY pill in the heading says. The tables and rows are sample
// data.
import { h, ICON, kbd, acts } from "../pencere/kit.js";

// The pen's own icons (sqlpen/src/assets/icons: Lucide's, 24 wide, drawn at the size the page asks).
const LU = {
  "database": "<ellipse cx=\"12\" cy=\"5\" rx=\"9\" ry=\"3\"/><path d=\"M3 5V19A9 3 0 0 0 21 19V5\"/><path d=\"M3 12A9 3 0 0 0 21 12\"/>",
  "layers": "<path d=\"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z\"/><path d=\"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12\"/><path d=\"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17\"/>",
  "play": "<path d=\"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z\"/>",
  "table": "<path d=\"M12 3v18\"/><rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"/><path d=\"M3 9h18\"/><path d=\"M3 15h18\"/>",
  "eye": "<path d=\"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>",
  "chevron-right": "<path d=\"m9 18 6-6-6-6\"/>",
  "copy": "<rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\"/><path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\"/>",
  "download": "<path d=\"M12 15V3\"/><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/><path d=\"m7 10 5 5 5-5\"/>",
  "key-round": "<path d=\"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z\"/><circle cx=\"16.5\" cy=\"7.5\" r=\".5\"/>",
};
const lu = (name, size = 14) =>
  `<svg class="sq-i" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${LU[name]}</svg>`;

const k = (s) => `<i class="sq-kw">${s}</i>`,
  f = (s) => `<i class="sq-fn">${s}</i>`,
  c = (s) => `<i class="sq-cm">${s}</i>`;
const CODE = [
  [c("-- sqlpen · demo · SQLite 3.50.2"), 1],
  [
    c(
      "-- ⌘Enter runs the statement under the caret (or what is selected) · ⌘E shows how it would run",
    ),
    1,
  ],
  [c("-- Tab completes a word: tables, columns, keywords"), 1],
  ["", 1],
  [
    `${k("select")} c.country, ${f("count")}(*) ${k("as")} orders, ${f("round")}(${f("sum")}(o.total), <i class="sq-num">2</i>) ${k("as")} revenue`,
  ],
  [`${k("from")} orders o`],
  [`${k("join")} customers c ${k("on")} c.id = o.customer_id`],
  [`${k("where")} o.status &lt;&gt; <i class="sq-str">'refunded'</i>`],
  [`${k("group by")} c.country`],
  [`${k("order by")} revenue ${k("desc")};`],
  [""],
  [`${k("select")} * ${k("from")} revenue_by_month;`],
  [""],
];
const TABLES = [
  ["customers", "2k"],
  ["events", "5k"],
  ["order_items", "50k"],
  ["orders", "20k"],
  ["products", "200"],
];

const KINDS = ["office", "audio", "travel", "kitchen", "home"],
  THINGS = ["Notebook", "Lamp", "Chair", "Kettle", "Backpack", "Headphones", "Desk", "Mug"],
  TAGS = ["sale", "eco", "gift", "new"];
const PRODUCTS = {
  said: "select * from products limit 1000",
  count: "200 rows",
  ms: "1 ms",
  cols: [
    ["id", "integer", 1, 67],
    ["sku", "text", 0, 84.5],
    ["title", "text", 0, 129],
    ["category", "text", 0, 92],
    ["price", "real", 1, 70],
    ["tags", "text", 0, 77],
  ],
  rows: Array.from({ length: 14 }, (_, i) => [
    i + 1,
    `SKU-${String(i + 1).padStart(5, "0")}`,
    `${THINGS[i % 8]} #${i + 1}`,
    KINDS[i % 5],
    +((84.19 + i * 79.19) % 495).toFixed(2),
    `["${TAGS[i % 4]}"]`,
  ]),
};
const BY_COUNTRY = {
  said: "select c.country, count(*) as orders, …",
  count: "6 rows",
  ms: "2 ms",
  cols: [
    ["country", "text", 0, 110],
    ["orders", "integer", 1, 96],
    ["revenue", "real", 1, 130],
    ["", "", 0, 0],
  ],
  rows: [
    ["DE", 4812, 386204.18],
    ["US", 4377, 351930.02],
    ["FR", 2946, 233118.4],
    ["TR", 2105, 171884.95],
    ["JP", 1988, 164202.11],
    ["BR", 1402, 109377.66],
  ].map((r) => [...r, ""]),
};
// Numbers as the database writes them: no thousands separator, and 301.9 stays 301.9.
const cell = (v) => v;

// The pictures of sqlpen/docs this pen has a moment for: name, size in css pixels (a picture is
// drawn at twice that).
export const MOMENTS = {
  grid: { size: [1100, 720] },
};

export function sqlpen(stage, moment) {
  let res = PRODUCTS,
    sort = null,
    desc = false,
    openCols = false,
    lastTap = 0;

  const el = h(`
  <div class="pn pn--sql">
    <div class="sq-bar">
      <span class="sq-db">${lu("database", 16)}</span><strong class="sq-name">sqlpen</strong><strong>demo</strong><span class="pn-dim sq-opt">in memory</span>
      <span class="sq-pill sq-pill--info sq-opt2">SQLite 3.50.2</span><span class="sq-pill sq-pill--warn">READ ONLY</span>
      <span class="pn-sp"></span>
      <span class="sq-btn sq-opt">${lu("layers")}<b>Explain</b><i>⌘E</i></span>
      <button type="button" class="sq-btn sq-btn--go" data-act="run">${lu("play")}<b>Run</b><i>⌘ Enter</i></button>
    </div>
    <div class="sq-in">
      <div class="sq-tables">
        <div class="sq-th"><strong>Tables</strong><span class="pn-dim">5 · 1 views</span></div>
        ${TABLES.map(([n, count]) =>
          n === "products"
            ? `<button type="button" class="sq-t" data-act="table" aria-expanded="false"><span class="sq-tw">${lu("chevron-right", 12)}</span>${lu("table")}<span>${n}</span><span class="pn-dim pn-r">${count}</span></button><div class="sq-cols" data-cols hidden>${PRODUCTS.cols.map(([name, kind], i) => `<span>${name}<i class="pn-dim">${kind}${i ? "" : " · key"}</i></span>`).join("")}</div>`
            : `<span class="sq-t"><span class="sq-tw">${lu("chevron-right", 12)}</span>${lu("table")}<span>${n}</span><span class="pn-dim pn-r">${count}</span></span>`,
        ).join("")}
        <span class="sq-t sq-view"><span class="sq-tw">${lu("chevron-right", 12)}</span>${lu("eye")}<span>revenue_by_month</span></span>
      </div>
      <div class="sq-work">
        <div class="sq-code">${CODE.map(([line, opt], i) => `<div class="${i === 0 ? "is-at" : ""}${opt ? " sq-opt" : ""}"><span class="sq-ln">${i + 1}</span><span class="sq-fold">${i === 0 ? "▾" : ""}</span><span>${i === 0 ? `<i class="sq-caret"></i>` : ""}${line}</span></div>`).join("")}</div>
        <div class="sq-split"></div>
        <div class="sq-rh">
          <strong>Results</strong><span class="sq-pill sq-pill--ok" data-count></span><span class="pn-dim" data-ms></span><span class="pn-quiet pn-cut sq-opt" data-said></span>
          <span class="pn-sp"></span><span class="sq-btn sq-btn--s">${lu("copy", 13)}<b>Copy</b></span><span class="sq-btn sq-btn--s">${lu("download", 14)}<b>CSV</b></span>
        </div>
        <div class="sq-grid" data-grid></div>
      </div>
    </div>
    <div class="pn-keys">
      <span><i class="sq-k">⌘Enter</i>run</span><span><i class="sq-k">Tab</i>complete</span><span><i class="sq-k">⌘E</i>plan</span><span class="sq-opt"><i class="sq-k sq-k--sh"><span class="sq-sh">⇧</span>⌘E</i>plan, run</span><span class="sq-opt"><i class="sq-k">⌘.</i>stop</span>
      <span class="pn-sp"></span><span>Ln 1, Col 1</span><span>SQLite</span>
    </div>
  </div>`);

  const grid = el.querySelector("[data-grid]");
  function paint(arrive) {
    const rows = res.rows.slice();
    if (sort != null)
      rows.sort(
        (a, b) =>
          (typeof a[sort] === "number"
            ? a[sort] - b[sort]
            : String(a[sort]).localeCompare(String(b[sort]))) * (desc ? -1 : 1),
      );
    const tpl = `45px ${res.cols.map(([, , , w]) => (w ? w + "px" : "minmax(0, 1fr)")).join(" ")}`;
    grid.innerHTML = `
      <div class="sq-gh" style="grid-template-columns:${tpl}"><span>#</span>${res.cols
        .map(([name, kind, right], i) =>
          name
            ? `<button type="button" data-act="sort" data-i="${i}" class="${right ? "pn-r" : ""}${sort === i ? " is-on" : ""}${sort === i && desc ? " is-down" : ""}"><b>${name}${ICON.chevron}</b><small>${kind}</small></button>`
            : "<span></span>",
        )
        .join("")}</div>
      ${rows.map((r, n) => `<div class="sq-gr${arrive ? " is-new" : ""}" style="grid-template-columns:${tpl};${arrive ? `animation-delay:${n * 55}ms` : ""}"><span>${n + 1}</span>${r.map((v, i) => `<span class="${res.cols[i][2] ? "pn-r" : ""} pn-cut">${cell(v)}</span>`).join("")}</div>`).join("")}`;
    el.querySelector("[data-count]").textContent = res.count;
    el.querySelector("[data-ms]").textContent = res.ms;
    el.querySelector("[data-said]").textContent = res.said;
    thumb();
  }
  // The grid's scroll thumb is there when there is more than the grid shows: more rows in the result than are drawn here,
  // or rows past its bottom edge.
  function thumb() {
    const more = Number.parseInt(res.count, 10) > res.rows.length || grid.scrollHeight > grid.clientHeight + 1;
    grid.classList.toggle("has-thumb", more);
  }
  new ResizeObserver(thumb).observe(grid);
  const show = (next) => {
    res = next;
    sort = null;
    desc = false;
    paint(true);
  };
  paint(false);

  acts(el, {
    run: () => show(BY_COUNTRY),
    sort: (b) => {
      const i = +b.dataset.i;
      if (sort === i) desc = !desc;
      else {
        sort = i;
        desc = false;
      }
      paint(false);
    },
    // One press opens or closes the columns; a second right after it (a double press) shows the
    // table's rows.
    table: (b) => {
      const now = Date.now(),
        twice = now - lastTap < 420;
      lastTap = now;
      if (twice) {
        openCols = true;
        show(PRODUCTS);
      } else openCols = !openCols;
      b.setAttribute("aria-expanded", String(openCols));
      el.querySelector("[data-cols]").hidden = !openCols;
    },
  });
  return el;
}
