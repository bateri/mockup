// textpen, the code editor, drawn with real elements after textpen/docs/editor.png: a tree, tabs, and
// the open file with what git says of it. The project and its files are
// sample data.
// The moment `compare` shows the open file beside its last commit, drawn after textpen/docs/compare.png.
// The last commit's text is sample data too.
// The moment `changes` shows a change peeked under its line, drawn after textpen/docs/changes.png.
// The element answers `show(state)`: the state a moment starts from, changed in names (a file opened, the pointer over a
// change's bar, a peek, the comparison), so a page that plays textpen (the site's "What it does") drives it without a click,
// and each of its frames is one a moment can draw.
import { h, kbd, acts } from "../pencere/kit.js";

export const FILES = {
  "src/server.ts": {
    lang: "ts",
    git: "M",
    at: [19, 5],
    marks: { 3: "m", 6: "a", 7: "a" },
    // What git's index keeps against these marks (what a peek shows): the change's first line and how many lines it is now,
    // and the lines it was, [first, last] of `was` (none: the lines are added). The caret stands on the first line.
    changes: [
      { line: 3, count: 1, was: [3, 5] },
      { line: 6, count: 2 },
    ],
    text: `import { createServer } from "node:http";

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

server.listen(PORT);
`,
    // The same file in the last commit, and which of its lines stands beside which line of the file
    // now (0: no line). Past the pairs given here the lines are the same on both sides. The picture of
    // the compare view shows the file a few lines on: `compare` is what that moment has instead.
    commit: "2588a16",
    beside: [
      [1, 1],
      [2, 2],
      [3, 0],
      [4, 0],
      [5, 3],
      [6, 4],
      [7, 5],
      [0, 6],
      [0, 7],
      ...Array.from({ length: 8 }, (_, i) => [8 + i, 8 + i]),
      [0, 16],
      [0, 17],
      [16, 18],
    ],
    compare: {
      at: [1, 1],
      text: `import { createServer } from "node:http";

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
  // Nothing else is served.
  const known = false;
  send(res, 404, { error: \`no route for \${req.method}\`, known });
});

server.listen(PORT);
`,
    },
    was: `import { createServer } from "node:http";

import { formatPrice } from "./lib/format.ts";

const PORT = Number(process.env.PORT ?? 8080);

/** Answers with JSON. */
function send(res, status: number, body: unknown) {
  res.end(JSON.stringify(body));
}

const server = createServer(async (req, res) => {
  if (req.method === "GET") {
    return send(res, 200, []);
  }
  send(res, 404, { error: \`no route for \${req.method}\` });
});

server.listen(PORT);
`,
  },
  "src/lib/format.ts": {
    lang: "ts",
    git: "M",
    at: [1, 1],
    marks: { 9: "a" },
    text: `const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** A price in cents, as people read it: 1999 → "$19.99". */
export function formatPrice(cents: number): string {
  return currency.format(cents / 100);
}

export const TAX_RATE = 0.0825;
export const SHIPPING = 499;
`,
  },
  "src/lib/orders.ts": {
    lang: "ts",
    at: [6, 1],
    text: `import { formatPrice } from "./format";

export type Order = { id: string; total: number; status: "paid" | "refunded" };

/** The order as one line of a receipt. */
export function describe(order: Order): string {
  return \`\${order.id}  \${formatPrice(order.total)}  \${order.status}\`;
}
`,
  },
  "src/routes/products.ts": {
    lang: "ts",
    git: "U",
    at: [8, 1],
    text: `import { send } from "../server";

const products = [
  { sku: "SKU-00001", title: "Notebook", price: 8419 },
  { sku: "SKU-00002", title: "Lamp", price: 16338 },
];

export function list(res) {
  send(res, 200, products);
}
`,
  },
  "src/routes/refunds.ts": {
    lang: "ts",
    at: [4, 1],
    text: `import type { Order } from "../lib/orders";

/** A refund never exceeds what was paid. */
export function refund(order: Order, cents: number): Order {
  if (cents > order.total) throw new Error("more than was paid");
  return { ...order, status: "refunded" };
}
`,
  },
  "config.yaml": {
    lang: "yaml",
    at: [2, 1],
    text: `# What the server reads when it starts.
port: 3000
currency: USD
mail:
  from: orders@lantern.example
  retries: 3
`,
  },
  Dockerfile: {
    lang: "docker",
    at: [1, 1],
    text: `FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
EXPOSE 3000
CMD ["node", "src/server.ts"]
`,
  },
  "README.md": {
    lang: "md",
    git: "M",
    at: [3, 1],
    marks: { 10: "m" },
    text: `# Lantern

A small shop: an API, a worker that sends the mail, and nothing else.

## Run it

    npm install
    npm start

Every price is kept in cents. \`formatPrice\` turns one into text.
`,
  },
  "worker/mailer.py": {
    lang: "py",
    at: [6, 1],
    text: `#!/usr/bin/env python3
"""Sends the mail the shop queues."""
import smtplib
from email.message import EmailMessage

def send(to: str, subject: str, body: str) -> None:
    message = EmailMessage()
    message["To"], message["Subject"] = to, subject
    message.set_content(body)
    with smtplib.SMTP("localhost") as smtp:
        smtp.send_message(message)
`,
  },
};
// A PDF is a tab like a file's, with a page to read and a bar to find in it (`pdfView`); its status line is the page's.
FILES["docs/pencere-spec.pdf"] = { lang: "pdf", pdf: true, size: "5.5 KB" };
const LANG = {
  pdf: ["PDF", "PDF"],
  ts: ["TS", "TypeScript"],
  yaml: ["YM", "YAML"],
  docker: ["DK", "Dockerfile"],
  md: ["MD", "Markdown"],
  py: ["PY", "Python"],
};
const TREE = [
  [0, "docs", null, true, null, "pdf"], // the folder of the PDF and the PDF: in the tree while it is open
  [1, "pencere-spec.pdf", "docs/pencere-spec.pdf", false, null, "pdf"],
  [0, "notes", null, false],
  [0, "src", null, true, "m"],
  [1, "lib", null, true, "m"],
  [2, "format.ts", "src/lib/format.ts"],
  [2, "orders.ts", "src/lib/orders.ts"],
  [1, "routes", null, true, "u"],
  [2, "products.ts", "src/routes/products.ts"],
  [2, "refunds.ts", "src/routes/refunds.ts"],
  [1, "server.ts", "src/server.ts"],
  [0, "worker", null, false],
  [0, "config.yaml", "config.yaml"],
  [0, "Dockerfile", "Dockerfile"],
  [0, "README.md", "README.md"],
];

const escCode = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const tok = (cls, s) => `<i class="tx-${cls}">${escCode(s)}</i>`;
const WORDS = {
  ts: "import|from|export|const|let|function|return|if|else|async|await|new|type|throw|number|string|unknown",
  py: "import|from|def|with|as|return|None|class|if|else",
  docker: "FROM|WORKDIR|COPY|RUN|EXPOSE|CMD|ENV",
};
// What is not a word, a string or a number is punctuation, and dim.
const plain = (raw) => raw.split(/([{}()[\];,.:=<>!?+\-*/&|]+)/).map((part, i) => (i % 2 ? tok("p", part) : escCode(part))).join("");
// A TypeScript line, read as the kit's reader reads it (pencere/kit/sandbox/library/languages/clike.luau, the `js(ts)` family): a
// keyword, an atom, `this`, a builtin type, the name a definer introduces, a name that is called, a name after a dot (a property), a
// name that starts in a capital (a constant when it is all capitals, else a type); any other name is plain, and what is none of
// these is punctuation.
const TS_KW = new Set(
  ("break case catch class const continue debugger default delete do else export extends finally for from function if import in instanceof let new of return static super switch throw try typeof var void while with yield async await get set as " +
    "abstract declare enum implements interface keyof namespace private protected public readonly type infer is satisfies override module unique").split(" "),
);
const TS_ATOMS = new Set("true false null undefined NaN Infinity".split(" "));
const TS_SPECIAL = new Set("this super arguments".split(" "));
const TS_TYPES = new Set("string number boolean any unknown never void object symbol bigint".split(" "));
const TS_DEFINERS = { function: "fn", class: "ty", extends: "ty", implements: "ty", interface: "ty", type: "ty", enum: "ty", new: "ty", namespace: "ty" };
function paintTs(line) {
  const rx = /(\/\/.*$|\/\*.*?\*\/)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\d+(?:\.\d+)?)|([A-Za-z_$][\w$]*)|(\s+)|([^\sA-Za-z_$\d"'`]+)/g;
  let out = "",
    m,
    dot = false,
    def = null;
  while ((m = rx.exec(line))) {
    const [all, cm, str, num, word, space, punct] = m;
    if (space) {
      out += all;
      continue;
    }
    const after = dot;
    dot = false;
    if (cm) out += tok("cm", all);
    else if (str)
      out +=
        str[0] === "`" && str.includes("${")
          ? str.replace(/(\$\{)([^}]*)(\})|([^$]+|\$)/g, (a, o, e, c, t) => (t ? tok("str", t) : tok("tpl", o) + paintTs(e) + tok("tpl", c)))
          : tok("str", all);
    else if (num) out += tok("num", all);
    else if (word) {
      const next = line.slice(rx.lastIndex);
      const was = def;
      def = null;
      let cls = null;
      if (TS_KW.has(word)) {
        cls = "kw";
        def = TS_DEFINERS[word] || null;
      } else if (TS_ATOMS.has(word)) cls = "num";
      else if (TS_SPECIAL.has(word)) cls = "sp";
      else if (TS_TYPES.has(word)) cls = "ty";
      else if (was) cls = was;
      else if (/^\s*\(/.test(next)) cls = "fn";
      else if (after) cls = "prop";
      else if (/^[A-Z]/.test(word)) cls = word.length > 1 && !/[a-z]/.test(word) ? "const" : "ty";
      out += cls ? tok(cls, all) : escCode(all);
    } else {
      out += tok("p", all);
      dot = /\.$/.test(all);
    }
  }
  return out;
}
export function paint(line, lang) {
  if (lang === "ts") return paintTs(line);
  if (lang === "md")
    return /^#/.test(line)
      ? tok("kw", line)
      : /^ {4}/.test(line)
        ? tok("str", line)
        : escCode(line).replace(/`[^`]+`/g, (m) => `<i class="tx-fn">${m}</i>`);
  if (lang === "yaml") {
    if (/^\s*#/.test(line)) return tok("cm", line);
    const m = /^(\s*[\w-]+:)(\s*)(.*)$/.exec(line);
    return m
      ? tok("kw", m[1]) + m[2] + (m[3] ? tok(/^\d+$/.test(m[3]) ? "num" : "str", m[3]) : "")
      : escCode(line);
  }
  const cm = lang === "ts" ? "\\/\\/.*$|\\/\\*\\*.*?\\*\\/" : "#.*$";
  const rx = new RegExp(
    `(${cm})|("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*'|\`(?:[^\`\\\\]|\\\\.)*\`)|\\b(\\d+(?:\\.\\d+)?|true|false|null|undefined)\\b|\\b(${WORDS[lang]})\\b|(?<![.\\w])\\b([A-Z][A-Z0-9_]{2,})\\b|\\b([A-Za-z_]\\w*)(?=\\()`,
    "g",
  );
  let out = "",
    at = 0,
    m;
  while ((m = rx.exec(line))) {
    out +=
      plain(line.slice(at, m.index)) +
      (m[2] && m[2][0] === "`" && m[2].includes("${")
        ? m[2].replace(/(\$\{)([^}]*)(\})|([^$]+|\$)/g, (all, o, e, c, t) => (t ? tok("str", t) : tok("tpl", o) + escCode(e) + tok("tpl", c)))
        : tok(m[1] ? "cm" : m[2] ? "str" : m[3] ? "num" : m[4] ? "kw" : m[5] ? "const" : "fn", m[0]));
    at = m.index + m[0].length;
  }
  return out + plain(line.slice(at));
}
// The pen's own icons (textpen/src/assets/icons, Tabler's outline set on a 24 grid), drawn at the size the page asks.
const PATHS = {
  "files": ["M15 3v4a1 1 0 0 0 1 1h4", "M18 17h-7a2 2 0 0 1 -2 -2v-10a2 2 0 0 1 2 -2h4l5 5v7a2 2 0 0 1 -2 2", "M16 17v2a2 2 0 0 1 -2 2h-7a2 2 0 0 1 -2 -2v-10a2 2 0 0 1 2 -2h2"],
  "search": ["M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0", "M21 21l-6 -6"],
  "git-branch": ["M5 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0", "M5 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0", "M15 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0", "M7 8l0 8", "M9 18h6a2 2 0 0 0 2 -2v-5", "M14 14l3 -3l3 3"],
  "file-plus": ["M14 3v4a1 1 0 0 0 1 1h4", "M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2", "M12 11l0 6", "M9 14l6 0"],
  "folder-plus": ["M12 19h-7a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2h4l3 3h7a2 2 0 0 1 2 2v3.5", "M16 19h6", "M19 16v6"],
  "list-tree": ["M9 6h11", "M12 12h8", "M15 18h5", "M5 6v.01", "M8 12v.01", "M11 18v.01"],
  "collapse": ["M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12", "M9 4v16", "M15 10l-2 2l2 2"],
  "folder": ["M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2"],
  "folder-open": ["M5 19l2.757 -7.351a1 1 0 0 1 .936 -.649h12.307a1 1 0 0 1 .986 1.164l-.996 5.211a2 2 0 0 1 -1.964 1.625h-14.026a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2h4l3 3h7a2 2 0 0 1 2 2v2"],
  "x": ["M18 6l-12 12", "M6 6l12 12"],
  "chevron-down": ["M6 9l6 6l6 -6"],
  "terminal-2": ["M8 9l3 3l-3 3", "M13 15l3 0", "M3 6a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2l0 -12"],
  "help-circle": ["M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0", "M12 16v.01", "M12 13a2 2 0 0 0 .914 -3.782a1.98 1.98 0 0 0 -2.414 .483"],
  "file-diff": ["M14 3v4a1 1 0 0 0 1 1h4", "M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2", "M12 10l0 4", "M10 12l4 0", "M10 17l4 0"],
  "arrow-up": ["M12 5l0 14", "M18 11l-6 -6", "M6 11l6 -6"],
  "arrow-down": ["M12 5l0 14", "M18 13l-6 6", "M6 13l6 6"],
  "ts": ["M15 17.5c.32 .32 .754 .5 1.207 .5h.543c.69 0 1.25 -.56 1.25 -1.25v-.25a1.5 1.5 0 0 0 -1.5 -1.5a1.5 1.5 0 0 1 -1.5 -1.5v-.25c0 -.69 .56 -1.25 1.25 -1.25h.543c.453 0 .887 .18 1.207 .5", "M9 12h4", "M11 12v6", "M21 19v-14a2 2 0 0 0 -2 -2h-14a2 2 0 0 0 -2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2 -2"],
  "md": ["M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-10", "M7 15v-6l2 2l2 -2v6", "M14 13l2 2l2 -2m-2 2v-6"],
  "py": ["M12 9h-7a2 2 0 0 0 -2 2v4a2 2 0 0 0 2 2h3", "M12 15h7a2 2 0 0 0 2 -2v-4a2 2 0 0 0 -2 -2h-3", "M8 9v-4a2 2 0 0 1 2 -2h4a2 2 0 0 1 2 2v5a2 2 0 0 1 -2 2h-4a2 2 0 0 0 -2 2v5a2 2 0 0 0 2 2h4a2 2 0 0 0 2 -2v-4", "M11 6l0 .01", "M13 18l0 .01"],
  "yaml": ["M10 14a2 2 0 1 0 4 0a2 2 0 1 0 -4 0", "M12 10.5v1.5", "M12 16v1.5", "M15.031 12.25l-1.299 .75", "M10.268 15l-1.3 .75", "M15 15.803l-1.285 -.773", "M10.285 12.97l-1.285 -.773", "M14 3v4a1 1 0 0 0 1 1h4", "M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2"],
  "pdf": ["M14 3v4a1 1 0 0 0 1 1h4", "M5 12v-7a2 2 0 0 1 2 -2h7l5 5v4", "M5 18h1.5a1.5 1.5 0 0 0 0 -3h-1.5v6", "M17 18h2", "M20 15h-3v6", "M11 15v6h1a2 2 0 0 0 2 -2v-2a2 2 0 0 0 -2 -2h-1"],
  "docker": ["M22 12.54c-1.804 -.345 -2.701 -1.08 -3.523 -2.94c-.487 .696 -1.102 1.568 -.92 2.4c.028 .238 -.32 1 -.557 1h-14c0 5.208 3.164 7 6.196 7c4.124 .022 7.828 -1.376 9.854 -5c1.146 -.101 2.296 -1.505 2.95 -2.46", "M5 10h3v3h-3l0 -3", "M8 10h3v3h-3l0 -3", "M11 10h3v3h-3l0 -3", "M8 7h3v3h-3l0 -3", "M11 7h3v3h-3l0 -3", "M11 4h3v3h-3l0 -3", "M4.571 18c1.5 0 2.047 -.074 2.958 -.78", "M10 16l0 .01"],
};
const ti = (name, size = 15) =>
  `<svg class="tx-i" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${PATHS[name].map((d) => `<path d="${d}"/>`).join("")}</svg>`;
// The strip down the right edge: a run of changed lines, drawn on the file's whole height. A peek is in that height
// too (a zone: its height after line `after`), so the marks are in pixels then, else in lines.
const LINE = 21;
const ruler = (file, total, zone) => {
  const runs = [];
  for (const n of Object.keys(file.marks || {}).map(Number).sort((x, y) => x - y)) {
    const last = runs[runs.length - 1];
    if (last && last.kind === file.marks[n] && last.to === n - 1) last.to = n;
    else runs.push({ kind: file.marks[n], from: n, to: n });
  }
  const [u, extra] = zone ? [LINE, zone.h] : [1, 0];
  return runs
    .map((r) => `<i class="tx-rm tx-rm--${r.kind}" style="--a:${(r.from - 1) * u + (zone && r.from > zone.after ? extra : 0)};--n:${(r.to - r.from + 1) * u};--t:${total * u + extra}"></i>`)
    .join("");
};
const plural = (n) => (n === 1 ? "1 line" : `${n} lines`);
// What a change is, in words: lines added, or the lines taken away and put in their place (the counts, said as they are).
const words = (old, now) => (!old ? `${plural(now)} added` : old === now ? `${plural(now)} changed` : `${plural(old)} removed, ${now} added`);
// A change peeked: its words and where it stands among the file's, the keys that go to the next and the previous change, revert
// and close; then the lines as they were on red and as they are on green, in the foreground (not read as code).
function peekHtml(file, index, now) {
  const hunk = file.changes[index],
    was = hunk.was ? split(file.was).slice(hunk.was[0] - 1, hunk.was[1]) : [];
  const row = (sign, line) => `<div class="tx-pk-${sign === "-" ? "del" : "add"}"><i>${sign}</i><span>${escCode(line) || " "}</span></div>`;
  return `<div class="tx-pk" style="--rows:${was.length + hunk.count}"><div class="tx-pk-h">${ti("file-diff", 15)}<b>${words(was.length, hunk.count)}</b><span>${index + 1} of ${file.changes.length}</span><i class="pn-sp"></i><span class="tx-pk-ib">${CMP.up}</span><span class="tx-pk-ib">${CMP.down}</span><span class="tx-pk-rv">Revert Change</span><span class="tx-pk-ib">${ti("x", 15)}</span></div><div class="tx-pk-b">${was.map((l) => row("-", l)).join("")}${now.slice(hunk.line - 1, hunk.line - 1 + hunk.count).map((l) => row("+", l)).join("")}</div></div>`;
}
const peekHeight = (file, index) => 36 + ((file.changes[index].was ? file.changes[index].was[1] - file.changes[index].was[0] + 1 : 0) + file.changes[index].count) * 18 + 12;
const base = (path) => path.split("/").pop();
const KIND = { ts: "info", md: "accent", py: "warning", yaml: "error", docker: "info", pdf: "error" };
const badge = (path, size = 15) => `<i class="tx-g tx-g--${KIND[FILES[path].lang]}">${ti(FILES[path].lang, size)}</i>`;
const gitCls = (path) =>
  FILES[path].git === "M" ? " tx-m" : FILES[path].git === "U" ? " tx-u" : "";

const CMP = {
  // The chevron of a change: it takes the change across, and stands on the first line of the file that has one.
  take: `<svg class="tx-i tx-take" viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M7 7l5 5l-5 5"/><path d="M13 7l5 5l-5 5"/></svg>`,
  up: ti("arrow-up", 15),
  down: ti("arrow-down", 15),
};
// The lines down a stretch of indent, one for each two columns.
const guideRule = (line, lang) =>
  lang === "md"
    ? ""
    : Array.from({ length: Math.floor(line.search(/\S|$/) / 2) }, (_, g) => `<i class="tx-gd" style="--g:${g}"></i>`).join("");
const split = (text) => text.split("\n");
// The part of each line that differs: what is left of each when the part the lines share at both ends is
// taken away, widened to whole words. Each is [first column, columns], or none where the line has nothing of its own.
function differs(a, b) {
  let head = 0,
    tail = 0;
  while (head < Math.min(a.length, b.length) && a[head] === b[head]) head++;
  while (
    tail < Math.min(a.length, b.length) - head &&
    a[a.length - 1 - tail] === b[b.length - 1 - tail]
  )
    tail++;
  while (head > 0 && /\w/.test(a[head - 1])) head--;
  while (tail > 0 && /\w/.test(a[a.length - tail])) tail--;
  const span = (line) => (line.length - tail > head ? [head, line.length - tail - head] : null);
  return [span(a), span(b)];
}
// A box behind some columns of a line, one tone for what the file lost and another for what it gained;
// the words in it are drawn in the plain colour, whatever they were.
const wordBox = (range, cls) =>
  range ? `<i class="tx-wb tx-wb--${cls}" style="--c:${range[0]};--n:${range[1]}"></i>` : "";
function plainRange(html, range) {
  if (!range) return html;
  const [from, count] = range;
  let col = 0;
  return html.replace(/<[^>]+>|&(?:amp|lt|gt);|[^<&]+/g, (part) => {
    if (part[0] === "<") return part;
    const chars = part[0] === "&" ? [part] : [...part];
    return chars
      .map((c) => (col++ >= from && col <= from + count ? `<i class="tx-w">${c}</i>` : c))
      .join("");
  });
}
// Which line of the last commit stands beside which line of the file now, for the whole file: the pairs
// the file gives, and after them line beside line to the end.
export function sides(file) {
  const pairs = [...file.beside],
    end = split(file.was).length;
  for (
    let [l, r] = [Math.max(...pairs.map((p) => p[0])), Math.max(...pairs.map((p) => p[1]))];
    l < end;
  )
    pairs.push([++l, ++r]);
  return pairs;
}
// The strips down the edges of the two sides: the rows that changed, on the height of all the rows.
const rulers = (kinds, total, side) =>
  kinds
    .map((kind, i) => ({ kind, i }))
    .filter(({ kind, i }) => kind)
    .reduce((runs, { kind, i }) => {
      const last = runs[runs.length - 1];
      if (last && last.kind === kind && last.to === i - 1) last.to = i;
      else runs.push({ kind, from: i, to: i });
      return runs;
    }, [])
    .map((r) => `<i class="tx-rm tx-rm--w${side} tx-rm--${r.kind}" style="--a:${r.from};--n:${r.to - r.from + 1};--t:${total}"></i>`)
    .join("");
// The file beside its last commit: one row for each pair of lines, so both sides keep one height.
function beside(file) {
  const was = split(file.was),
    now = split(file.text);
  const pairs = sides(file);
  const kinds = pairs.map(([l, r]) => (!r ? "del" : !l ? "add" : was[l - 1] !== now[r - 1] ? "mod" : ""));
  let open = false,
    before = "",
    changes = 0;
  const rows = pairs.map(([l, r], i) => {
    const a = was[l - 1],
      b = now[r - 1],
      kind = kinds[i];
    const [wa, wb] = kind === "mod" ? differs(a, b) : [];
    // A change is taken from its first line that the file has.
    const take = kind && r && !open;
    open = kind ? open || !!r : false;
    const first = kind !== before;
    if (kind && !before) changes++;
    before = kind;
    // A run of rows with no line on one side: the gap, hatched, and the band that crosses over to it.
    let run = 1;
    while (first && kind && kind === kinds[i + run]) run++;
    const gap = kind === "del" || kind === "add" ? kind : "";
    const over =
      first && gap
        ? `<i class="tx-gp tx-gp--${gap === "del" ? "r" : "l"}" style="--rows:${run};--ph:${((run * 21) % 9) / Math.SQRT2}"></i>` +
          (gap === "del"
            ? `<svg class="tx-bd tx-bd--del" style="--rows:${run}" viewBox="0 0 28 ${run * 21}" preserveAspectRatio="none"><path class="tx-bd-g" d="M28 0V${run * 21}H0C14 ${run * 21} 14 0 28 0Z"/><path d="M0 0H28C14 0 14 ${run * 21} 0 ${run * 21}Z"/></svg>`
            : `<svg class="tx-bd tx-bd--add" style="--rows:${run}" viewBox="0 0 28 ${run * 21}" preserveAspectRatio="none"><path class="tx-bd-g" d="M0 0V${run * 21}H28C14 ${run * 21} 14 0 0 0Z"/><path d="M0 0H28V${run * 21}C14 ${run * 21} 14 0 0 0Z"/></svg>`)
        : "";
    const at = r === file.at[0];
    const left = l
      ? `<span class="tx-h${kind ? ` is-${kind}` : ""}"><span class="tx-ln">${l}</span><span class="tx-t">${guideRule(a, file.lang)}${wordBox(wa, "del")}${plainRange(paint(a, file.lang), wa)}</span></span>`
      : `<span class="tx-h is-gap"></span>`;
    const right = r
      ? `<span class="tx-h tx-h--now${kind ? ` is-${kind}` : ""}${at ? " is-at" : ""}"><span class="tx-ap">${take ? CMP.take : ""}</span><span class="tx-ln">${r}</span><span class="tx-t">${guideRule(b, file.lang)}${wordBox(wb, "add")}${plainRange(paint(b, file.lang), wb)}${at ? `<i class="tx-caret" style="--col:${file.at[1] - 1}"></i>` : ""}</span></span>`
      : `<span class="tx-h tx-h--now is-gap"></span>`;
    return `<div class="tx-r">${left}${right}${over}</div>`;
  });
  const html =
    rows.join("") +
    rulers(kinds.map((k) => (k === "add" ? "" : k)), pairs.length, " is-l") +
    rulers(kinds.map((k) => (k === "del" ? "" : k)), pairs.length, "") +
    `<i class="tx-hs"></i>`;
  return { html, changes };
}

// A PDF's tab: the bar to find in it, and the page. The document is pencere-spec.pdf as textpen's shots make it (textpen/src/program/
// page_shots.rs, SPEC): four pages of 612 by 792 points, the third read. A page is drawn from its runs, as the PDF has them:
// [face, size, x, y up from the foot, words], in points; the page scales to the width (CSS `cqw`), so a run stands where the
// PDF puts it at any width. A find marks the words it finds as the host does: a box over them (the current one in a frame).
const SPEC = {
  head: "8.8 Attached files",
  paras: [
    ["A program may add files to the view that runs, beside its bundle, for the view to draw:", "the pictures of a project, of a document, of a preview. They are kept by content as the", "files of a bundle are, so a file that the host still holds crosses the stream once."],
    ["The program sends an attach: the files, each by its digest (sha256) and its length in", "bytes (size). The host answers every attach with a need, whose re is the attach\u2019s id,", "and the program sends the files that are named in it."],
    ["A file attached is the view\u2019s for as long as the view runs, and is let go when the", "program says so. The view names it as it names a file of its bundle, by the name the", "program gives it."],
  ],
};
// What the other pages hold of the words the scene types (counted over pages 1, 2 and 4 of that PDF: before the read page, after it).
const ELSEWHERE = { a: [59, 31], at: [7, 7], att: [0, 2], atta: [0, 2], attac: [0, 2], attach: [0, 2] };
function specRuns() {
  const runs = [["h", 8.5, 72, 740, "pencere protocol, draft"], ["h", 8.5, 470, 740, "8 Bundles"], ["b", 17, 72, 690, SPEC.head]];
  let y = 660;
  for (const lines of SPEC.paras) {
    for (const line of lines) {
      runs.push(["s", 11, 72, y, line]);
      y -= 14.5;
    }
    y -= 10;
  }
  return [...runs, ["h", 8.5, 300, 54, "16"]];
}
// `text` with the finds in it marked; `hit()` says what each one wears (the count of them is its to keep).
const lit = (text, q, hit) => {
  const low = text.toLowerCase(),
    out = [];
  let at = 0;
  for (let i; q && (i = low.indexOf(q, at)) >= 0; at = i + q.length) out.push(escCode(text.slice(at, i)), `<mark${hit()}>${escCode(text.slice(i, i + q.length))}</mark>`);
  return out.join("") + escCode(text.slice(at));
};
// The bar over the page and the page. `find` is the search: its words and the find the count has reached (the first of the page, if none).
function pdfView(find) {
  const q = (find?.q || "").toLowerCase(),
    [before, after] = ELSEWHERE[q] || [0, 0],
    at = find?.at ?? before + 1;
  let n = before;
  const page = specRuns()
    .map(([face, size, x, y, text]) => `<span class="tx-pr tx-pr--${face}" style="--x:${x};--y:${y};--s:${size}">${lit(text, q, () => (++n === at ? ` class="is-cur"` : ""))}</span>`)
    .join("");
  const count = n + after,
    words = !q ? "" : count ? `${at} of ${count}` : "No results";
  const bar = find
    ? `<div class="tx-fb"><div class="tx-ff"><span class="tx-fq${q ? "" : " is-hint"}">${q ? `${escCode(find.q)}<i class="tx-fcar"></i>` : `<i class="tx-fcar"></i>Find`}</span><span class="tx-tg">Aa</span><span class="tx-tg">ab</span><span class="tx-tg">.*</span></div><span class="tx-fc${q && !count ? " is-none" : ""}">${words}</span><span class="tx-ib">${CMP.up}</span><span class="tx-ib">${CMP.down}</span><i class="pn-sp"></i><span class="tx-ib">${ti("x", 15)}</span></div>`
    : "";
  return `${bar}<div class="tx-pgs"><div class="tx-pg">${page}</div></div>`;
}
const HINTS = `<span>${kbd("⌘", "K")}files</span><span>${kbd("F1")}commands</span><span>${kbd("⌘", "S")}save</span><span>${kbd("⌘", "F")}find</span><span>${kbd("^", "W")}close</span>`;
// The keys the bar's field answers to take the place of the page's own while a PDF is searched.
const FIND_HINTS = `<span>${kbd("Enter")}next</span><span>${kbd("⇧", "Enter")}previous</span><span>${kbd("Esc")}close</span>`;
// What a PDF says of itself where a file says its line, spaces and encoding.
const pdfWords = (file) => `<span class="tx-it">Page 3 of 4</span><span class="tx-it">Fit Width</span><span class="tx-it">${file.size}</span><span class="tx-it">PDF</span>`;

// The pictures of textpen/docs this pen has a moment for: name, size in css pixels (a picture is
// drawn at twice that).
// `state` is what the moment starts from (textpen's `show`); a moment with no picture is a frame of a scene the site plays.
export const MOMENTS = {
  editor: { size: [1280, 800] },
  compare: { size: [1280, 800], state: { tabs: ["src/server.ts"], shut: ["lib", "routes"], compare: true } },
  changes: { size: [1280, 800], state: { peek: 0 } },
  // The scene "What you changed": the pointer over the bar of the first change, then its peek (`changes`).
  hover: { size: [1280, 800], state: { hot: 0 } },
  pdf: {
    size: [1280, 800],
    state: { tabs: ["docs/pencere-spec.pdf", "README.md", "src/server.ts"], open: "docs/pencere-spec.pdf", shut: ["src"], find: { q: "attach", at: 3 } },
  },
  // The scene "More than text": the PDF open, the bar not yet.
  reading: { size: [1280, 800], state: { tabs: ["docs/pencere-spec.pdf", "README.md", "src/server.ts"], open: "docs/pencere-spec.pdf", shut: ["src"], find: null } },
};

export function textpen(stage, moment) {
  // What is open and shown. The picture of the compare view has one file open and the folders shut.
  const S = {
    tabs: ["src/server.ts", "src/lib/format.ts", "README.md", "worker/mailer.py"],
    at: "src/server.ts",
    shut: new Set(), // folders drawn shut
    compare: false, // the file beside its last commit
    press: null, // a button drawn pressed ("diff")
    hot: -1, // the change whose bar the pointer is over
    peek: -1, // the change whose peek is open
    find: null, // the search of a PDF's tab: { q, at } (the words, the find the count has reached), none while the bar is shut
  };

  const el = h(`
  <div class="pn pn--text">
    <div class="tx-in">
      <div class="tx-side">
        <div class="tx-head">
          <div class="tx-switch"><span class="is-on">${ti("files")}</span><span>${ti("search")}</span><span>${ti("git-branch")}</span></div>
          <span class="pn-sp"></span>
          <span class="tx-ib">${ti("file-plus")}</span><span class="tx-ib">${ti("folder-plus")}</span><span class="tx-ib">${ti("list-tree")}</span><span class="tx-ib">${ti("collapse")}</span>
        </div>
        <div class="tx-proj"><b>LANTERN</b><span>main · 4 changed</span></div>
        <div class="tx-tree" data-tree></div>
      </div>
      <div class="tx-main">
        <div class="tx-tabs" data-tabs></div>
        <div class="tx-cmp" data-cmp hidden></div>
        <div class="tx-code" data-code></div>
        <div class="tx-pdf" data-pdf hidden></div>
      </div>
    </div>
    <div class="pn-keys">
      <span class="tx-br">${ti("git-branch", 13)}<span>main</span></span>
      <span class="tx-hints" data-hints>${HINTS}</span>
      <span class="pn-sp"></span><span class="tx-st" data-st="code"><span class="tx-it" data-pos></span><span class="tx-it">Spaces: 2</span><span class="tx-it">UTF-8</span><span class="tx-it">LF</span><span class="tx-it" data-lang></span></span><span class="tx-st" data-st="pdf" hidden></span>
      <span class="tx-ib tx-ib--s">${ti("terminal-2", 14)}</span><span class="tx-ib tx-ib--s">${ti("help-circle", 14)}</span>
    </div>
  </div>`);

  const tree = el.querySelector("[data-tree]"),
    bar = el.querySelector("[data-tabs]"),
    code = el.querySelector("[data-code]"),
    head = el.querySelector("[data-cmp]"),
    pdf = el.querySelector("[data-pdf]");
  function draw() {
    const shown = [];
    let hide = null;
    for (const [depth, name, path, open, dot, only] of TREE) {
      if (only === "pdf" && !S.tabs.includes("docs/pencere-spec.pdf")) continue;
      if (hide !== null && depth > hide) continue;
      hide = null;
      const isOpen = open && !S.shut.has(name);
      shown.push([depth, name, path, isOpen, dot]);
      if (!path && !isOpen) hide = depth;
    }
    tree.innerHTML = shown.map(([depth, name, path, isOpen, dot]) =>
      path
        ? `<button type="button" class="tx-f${path === S.at ? " is-on" : ""}${gitCls(path)}" data-act="open" data-path="${path}" style="--d:${depth}">${badge(path)}<span class="pn-cut">${name}</span><em>${FILES[path].git || ""}</em></button>`
        : `<span class="tx-f tx-dir${dot ? ` tx-${dot}` : ""}" style="--d:${depth}"><i class="tx-g tx-g--accent">${ti(isOpen ? "folder-open" : "folder")}</i><span class="pn-cut">${name}</span>${dot ? `<em class="tx-dot"></em>` : ""}</span>`,
    ).join("");
    bar.innerHTML =
      `<span class="tx-menu">${ti("list-tree")}</span>` +
      S.tabs
        .map(
          (p) =>
            `<button type="button" class="tx-tab${p === S.at ? " is-on" : ""}${gitCls(p)}" data-act="open" data-path="${p}">${badge(p, 14)}<span>${base(p)}</span><u>${p === S.at ? ti("x", 13) : ""}</u></button>`,
        )
        .join("") +
      `<span class="pn-sp"></span><span class="tx-right">${FILES[S.at].was ? `<span class="tx-ib${S.compare || S.press === "diff" ? " tx-ib--on" : ""}">${ti("file-diff")}</span>` : ""}${S.tabs.length > 1 ? `<span class="tx-ib">${ti("chevron-down")}</span>` : ""}</span>`;
    // A PDF has a page where a file has its lines, and its own words in the status line and the hints.
    const reads = !!FILES[S.at].pdf;
    pdf.hidden = !reads;
    code.hidden = reads;
    el.querySelector('[data-st="code"]').hidden = reads;
    el.querySelector('[data-st="pdf"]').hidden = !reads;
    const keys = el.querySelector("[data-hints]");
    keys.innerHTML = reads && S.find ? FIND_HINTS : HINTS;
    keys.classList.toggle("is-find", reads && !!S.find);
    if (reads) {
      head.hidden = true;
      code.classList.remove("is-cmp");
      pdf.innerHTML = pdfView(S.find);
      el.querySelector('[data-st="pdf"]').innerHTML = pdfWords(FILES[S.at]);
      return;
    }
    const file = S.compare && FILES[S.at].compare ? { ...FILES[S.at], ...FILES[S.at].compare } : FILES[S.at],
      lines = file.text.split("\n");
    const two = S.compare && !!file.was;
    head.hidden = !two;
    code.classList.toggle("is-cmp", two);
    const sides = two ? beside(file) : null;
    if (two)
      head.innerHTML = `<div><b>Last Commit</b><span>${file.commit}</span></div><div><span class="tx-of">1 of ${sides.changes}</span><span class="tx-ib">${CMP.up}</span><span class="tx-ib">${CMP.down}</span><span class="tx-ib">${ti("x")}</span></div>`;
    // A change peeked has the caret on its first line, and the peek stands under its last line (the keys are in the peek, so the
    // caret is not drawn).
    const peeked = !two && S.peek >= 0 && file.changes ? file.changes[S.peek] : null,
      cur = peeked ? [peeked.line, 1] : file.at,
      hunkOf = (n) => (file.changes || []).findIndex((c) => n >= c.line && n < c.line + c.count),
      zone = peeked ? { after: peeked.line + peeked.count - 1, h: peekHeight(file, S.peek) } : null;
    code.innerHTML = two
      ? sides.html
      : lines
          .map((line, i) => {
            const n = i + 1,
              mark = file.marks?.[n];
            return `<div class="tx-l${n === cur[0] ? " is-at" : ""}"><span class="tx-ln">${n}</span><span class="tx-mk${mark ? ` tx-mk--${mark}${hunkOf(n) === S.hot ? " is-hot" : ""}` : ""}"></span><span class="tx-fold">${/[{:]$/.test(line) && file.lang !== "yaml" && file.lang !== "md" ? "<i></i>" : ""}</span><span class="tx-t">${guideRule(line, file.lang)}${paint(line, file.lang)}${n === cur[0] && !peeked ? `<i class="tx-caret" style="--col:${cur[1] - 1}"></i>` : ""}</span></div>${zone && n === zone.after ? peekHtml(file, S.peek, lines) : ""}`;
          })
          .join("") + ruler(file, lines.length, zone);
    el.querySelector("[data-pos]").textContent = `Ln ${cur[0]}, Col ${cur[1]}`;
    el.querySelector("[data-lang]").textContent = LANG[file.lang][1];
  }
  function open(path) {
    S.at = path;
    // A file that is not open gets a tab; past four, the oldest tab closes.
    if (!S.tabs.includes(path)) {
      S.tabs.push(path);
      if (S.tabs.length > 4) S.tabs.shift();
    }
    S.peek = S.hot = -1;
  }
  // The names a state is told in: `open` (a path), `tabs`, `shut` (folders), `compare`, `press` ("diff"), `hot` (the change the
  // pointer is over) and `peek` (the change whose peek is open); -1 for none. `find` is a PDF's search, `{ q, at }`, or null.
  function show(state) {
    const { open: path, hot, peek, ...rest } = state;
    if (rest.tabs) rest.tabs = [...rest.tabs];
    if (rest.shut) rest.shut = new Set(rest.shut);
    Object.assign(S, rest);
    if (path) open(path);
    // Opening a file puts the pointer's change and the peek away; what the state itself says of them comes after.
    if (hot !== undefined) S.hot = hot;
    if (peek !== undefined) S.peek = peek;
    draw();
  }
  show(MOMENTS[moment]?.state || {});
  el.show = show;

  acts(el, {
    open: (b) => {
      open(b.dataset.path);
      draw();
    },
  });
  return el;
}
