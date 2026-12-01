// pickpen, choosing rows in the middle of a pipeline, drawn with real elements after the page of
// pickpen/src/view at df524b9, drawn headless (see the page `make compare PEN=pickpen` writes). The pane's own title
// bar (`pickpen · Pick · this machine`) is bateri's, not the pen's, and is not drawn. The view opens with the rows `--where` matched already marked, one of
// them unmarked by hand: a rule marks, a person confirms. A press on a row changes its mark; the
// Output panel shows the rows that will go and the command that does the same without asking. Send
// sends the rows on down the pipeline; Send nothing sends none. The pods are sample data.
import { h, ICON, kbd, acts } from "../pencere/kit.js";

// The pen's own icons (pickpen/src/assets: Lucide's, 24 wide, drawn at the size the page asks) and its mark.
const LI = {
  check: `<path d="M20 6 9 17l-5-5"/>`,
  copy: `<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>`,
  info: `<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>`,
  minus: `<path d="M5 12h14"/>`,
  send: `<path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/>`,
  undo: `<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>`,
  x: `<path d="M18 6 6 18"/><path d="m6 6 12 12"/>`,
};
// pickpen's mark (src/assets/mark.svg): three rows in strokes, the one in the middle framed.
const MARK = `<svg class="pk-mark pk-i" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 3.5h10"/><rect x="2" y="8" width="20" height="8" rx="2.5"/><path d="M7 12h10"/><path d="M7 20.5h10"/></svg>`;
const li = (name, size = 14) =>
  `<svg class="pk-i" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${LI[name]}</svg>`;

const PODS = `api-7431ef2f0c-dtgxr 1/1 Running 0 53m
api-7431ef2f0c-5ppws 0/1 Completed 0 20m
web-2883e51d31-tspq7 0/1 CrashLoopBackOff 22_(6m_ago) 23m
web-2883e51d31-b6kgl 1/1 Running 0 40m
web-2883e51d31-2gzbq 1/1 Running 3_(6h_ago) 1d3h
web-2883e51d31-j6n2c 1/1 Running 1_(3h_ago) 8d14h
worker-3cbf0eec06-z5msl 0/1 Error 0 12m
worker-3cbf0eec06-hn77j 1/1 Running 2_(2h_ago) 7d7h
worker-3cbf0eec06-9gvbn 1/1 Running 0 52m
worker-3cbf0eec06-tv98g 0/1 Error 0 7d14h
billing-2e71d56062-7wsgm 1/1 Running 0 16m
billing-2e71d56062-4kt2f 0/1 CrashLoopBackOff 33_(6m_ago) 4d6h
search-306b8f6ab1-wlqjm 1/1 Running 3_(3h_ago) 8d17h
search-306b8f6ab1-rrqjp 0/1 Error 0 6d3h
auth-0db503989e-l99k7 1/1 Running 2_(5h_ago) 6d22h
auth-0db503989e-z4cc4 1/1 Running 0 2d11h
auth-0db503989e-5w667 0/1 Completed 0 47m
auth-0db503989e-h6wxm 1/1 Running 0 47m
mailer-1a3d5d1817-62dq7 0/1 CrashLoopBackOff 17_(2m_ago) 9d9h
mailer-1a3d5d1817-r6txh 1/1 Running 0 4d1h
mailer-1a3d5d1817-mx8f8 1/1 Running 0 3d4h
scheduler-5293a8bf01-gk6d2 1/1 Running 0 2d16h
scheduler-5293a8bf01-p29fs 1/1 Running 0 4d6h
scheduler-5293a8bf01-dcl4z 0/1 CrashLoopBackOff 22_(5m_ago) 4m
cache-83eb058819-26fss 0/1 CrashLoopBackOff 5_(4m_ago) 41m
cache-83eb058819-jcqqw 1/1 Running 1_(14h_ago) 7d7h
cache-83eb058819-8krzt 0/1 Completed 0 15m`
  .split("\n")
  .map((l) => {
    const [name, ready, status, restarts, age] = l.split(" ");
    return { name, ready, status, restarts: restarts.replace(/_/g, " "), age };
  });

// The pictures of pickpen/docs this pen has a moment for: name, size in css pixels (a picture is
// drawn at twice that).
export const MOMENTS = {
  confirm: { size: [1200, 700] },
};

export function pickpen(stage, moment) {
  // `--where 'STATUS!=Running'` marks these; it opens with one of them unmarked by hand.
  const matches = PODS.filter((p) => p.status !== "Running").map((p) => p.name);
  const marked = new Set(matches.filter((n) => n !== "web-2883e51d31-tspq7"));
  let cursor = "web-2883e51d31-b6kgl";

  const el = h(`
  <div class="pn pn--pick">
    <div class="pk-top">
      <div class="pk-title"><i class="pk-acc">${MARK}</i><b>Delete these pods?</b></div>
      <div class="pk-query">
        <b class="pk-acc">›</b><span class="pk-ph">Type to filter: words, !word, STATUS=Running, AGE&lt;1h — F1 for more</span>
        <span class="pn-sp"></span><span class="pn-dim">${PODS.length} rows</span><span class="pk-acc" data-n></span>
      </div>
    </div>
    <div class="pk-in">
      <div class="pk-table">
        <div class="pk-row pk-head"><span><i class="pk-box" data-all></i></span><span>NAME</span><span>READY</span><span>STATUS</span><span>RESTARTS</span><span class="pn-r">AGE</span></div>
        <div class="pk-rows" data-rows></div>
      </div>
      <div class="pk-out">
        <div class="pk-tabs"><span>Row ${kbd("F2")}</span><span>Column ${kbd("F3")}</span><span class="is-on">Output ${kbd("F4")}</span><span class="pn-sp"></span><span class="pk-ic">${li("x", 13)}</span></div>
        <div class="pk-sec">
          <b class="pn-dim">Again, with nobody to ask</b>
          <div class="pk-cmd"><span>pickpen --where 'STATUS!=Running' --field NAME</span><span class="pk-ic">${li("copy", 13)}</span></div>
          <p class="pn-dim" data-note>${li("info", 13)}<span data-note-text></span></p>
        </div>
        <div class="pk-sec pk-sec--out">
          <b class="pn-dim">What goes out <span data-out-n></span></b>
          <span class="pk-chip">NAME <i class="pk-ic">${li("x", 11)}</i></span>
          <div class="pk-list" data-list></div>
        </div>
      </div>
    </div>
    <div class="pn-keys pk-keys">
      <span>${kbd("⇥")}mark</span><span>${kbd("⏎")}send</span><span class="pk-k">${kbd("Esc")}back</span><span class="pk-k">${kbd("⌘", "K")}commands</span><span class="pk-k">${kbd("F1")}help</span>
      <span class="pn-sp"></span>
      <button type="button" class="pk-btn" data-act="none">${li("undo", 14)}<span>Send nothing</span></button>
      <button type="button" class="pk-btn pk-btn--go" data-act="send">${li("send", 14)}<span data-send></span>${kbd("⏎")}</button>
    </div>
  </div>`);

  const rows = el.querySelector("[data-rows]");
  const rowsWord = (n) => `${n} row${n === 1 ? "" : "s"}`;
  function paint() {
    rows.innerHTML = PODS.map((p) => {
      const on = marked.has(p.name);
      return `<button type="button" role="checkbox" aria-checked="${on}" class="pk-row${on ? " is-on" : ""}${p.name === cursor ? " is-at" : ""}" data-act="mark" data-name="${p.name}"><span><i class="pk-box">${li("check", 11)}</i></span><span class="pn-cut">${p.name}</span><span>${p.ready}</span><span class="pn-cut">${p.status}</span><span class="pn-cut">${p.restarts}</span><span class="pn-r">${p.age}</span></button>`;
    }).join("");
    const n = marked.size,
      out = PODS.filter((p) => marked.has(p.name));
    el.querySelector("[data-n]").textContent = `${n} marked`;
    el.querySelector("[data-all]").className =
      `pk-box ${n === 0 ? "" : n === PODS.length ? "is-all" : "is-some"}`;
    el.querySelector("[data-out-n]").textContent = `· ${rowsWord(n)}`;
    el.querySelector("[data-list]").innerHTML = out.map((p) => `<span>${p.name}</span>`).join("");
    el.querySelector("[data-send]").textContent = `Send ${rowsWord(n)}`;
    el.querySelector("[data-act=send]").disabled = n === 0;
    // The command chooses the same rows only when the marked ones are the ones the query matched.
    const same = n === matches.length && matches.every((m) => marked.has(m));
    el.querySelector("[data-note]").hidden = same;
    el.querySelector("[data-note-text]").textContent =
      `Would send the ${matches.length} rows it matches; ${n} ${n === 1 ? "is" : "are"} marked, by hand.`;
  }
  paint();

  acts(el, {
    mark: (b) => {
      const name = b.dataset.name,
        top = rows.scrollTop;
      cursor = name;
      marked.has(name) ? marked.delete(name) : marked.add(name);
      paint();
      rows.scrollTop = top;
      rows.querySelector(`[data-name="${name}"]`)?.focus({ preventScroll: true });
    },
    // The rows go to stdout; the next command (xargs kubectl delete pod) writes a line for each.
    send: () =>
      stage.close(
        PODS.filter((p) => marked.has(p.name)).map((p) => [[`pod "${p.name}" deleted`, "fg"]]),
      ),
    none: () => stage.close(),
  });
  return el;
}
