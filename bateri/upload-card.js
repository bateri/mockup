// An upload over a pane (bt-shell-macos upload_card.rs, uploader.rs; bt-shell-common upload.rs,
// paste_folder.rs): a screenshot ⌘V pastes, or files dropped on an agent on a server, go up the transfer
// queue and their paths are pasted once they are there. While it runs the tab's chip fills (tab_bar.rs,
// transfer_fill.rs) and the pane shows the line on a card at its bottom right:
//
//   running   ↑ 2 of 3 · report.pdf  4.1 / 12.6 MB        [Cancel ⌘.]
//   done      ✓ 3 files
//   copied    ✓ Copied error.log to ./   (a file of a program on another machine, let go on a shell, in the shell's folder)
//   failed    Failed — disk full on rasp · 1 of 3 uploaded
//   cancelled Cancelled — 1 of 3 uploaded, partial file removed
//
// The card is the find panel's surface (search.js S: inset 10, radius 11, its fill and line, its shadow),
// 38 pt high, as wide as the upload's words and its button (260 to 340 pt) and no narrower while it shows.
// Its words go up to the bytes (Transfer::short): the arrow in the accent, what goes in the foreground,
// the bytes dim; at the end the lead in its tone and the rest dim. Its ground fills as the tab's chip does
// (transfer_fill.rs): the accent from 7 % at the tail to 14 % at the leading edge, the edge rounded at the
// card's corner, following each report in FILL_FLOW; at the end it runs full and rests, turns to the
// error's colour for a failure, then fades. A drop for the program keeps quiet its first second
// (upload.rs PASTE_QUIET): one that arrives within it shows nothing, its path says it arrived. The line
// stays LINGER after the end.
//
// In the app the card is a pane's with no dock ([shell] integration = "blocks"); with the dock the dock's
// row says the same. The mock draws no upload row in the dock and has no blocks: it shows the card over
// whatever pane the upload is in.
//
// Driven by events: { type: 'upload', tab, scene: 'screenshot' | 'files' | 'failed' | 'quick' }.
(function () {
  const BM = globalThis.BM;
  const { h, T } = BM;
  const S = { INSET: 10, PAD_X: 7, RADIUS: 11, HEIGHT: 38, TEXT_LEFT: 12, GAP: 10, MIN: 260, MAX: 340 };   // upload_card.rs
  const DIM = 0.62;                                                       // upload_card.rs DIM
  const FILL = { TAIL: 0.07, HEAD: 0.14, FLOW: 200, HOLD: 400, HOLD_FAILED: 700, FADE: 400 };   // transfer_fill.rs, tabs.rs
  const TICK = 200, QUIET = 1000, LINGER = 4000, APPEAR = 150;            // upload.rs TICK, PASTE_QUIET, LINGER; upload_card.rs
  const TEXT = 'font-size:12.5px;font-weight:500;font-variant-numeric:tabular-nums;white-space:pre';
  const fillInk = rgb => `linear-gradient(to right, ${BM.ink(rgb, FILL.TAIL)}, ${BM.ink(rgb, FILL.HEAD)})`;

  // What each scene sends, and how it goes: the items, the seconds the whole takes, where it stops.
  const SCENES = {
    screenshot: { items: [['image.png', 3.4]], secs: 6 },
    files: { items: [['image.png', 0.4], ['report.pdf', 8.2], ['build.log', 4.0]], secs: 9 },
    failed: { items: [['image.png', 0.4], ['report.pdf', 8.2], ['build.log', 4.0]], secs: 9, failAt: 0.4 },
    quick: { items: [['image.png', 0.6]], secs: 0.6 }
  };

  // ── the words (upload.rs Transfers::status, end_line) ──
  const pair = (done, total) => `${done.toFixed(1)} / ${total.toFixed(1)} MB`;   // upload.rs format_pair
  function current(up) {
    let at = 0;
    for (let k = 0; k < up.items.length; k++) {
      at += up.items[k][1];
      if (up.done < at - 1e-9 || k === up.items.length - 1) return k;
    }
    return 0;
  }
  const arrived = up => { let at = 0, n = 0; for (const [, mb] of up.items) { at += mb; if (up.done >= at - 1e-9) n++; } return n; };
  // [[text, ink]]: 'accent' | 'success' | 'error' | 'fg' | 'dim' — upload_card.rs runs
  function words(up, host) {
    const n = up.items.length;
    if (up.stage === 'up') {
      const k = current(up);
      return { name: [['↑', 'accent'], [' ' + (n > 1 ? `${k + 1} of ${n} · ` : '') + up.items[k][0], 'fg']], bytes: '  ' + pair(Math.min(up.done, up.total), up.total) };
    }
    // A copy into the shell's folder (`to`: a file from a program on another machine let go on the terminal) says where it
    // went, and nothing is typed at the prompt.
    if (up.stage === 'done' && up.to) return { name: [['✓ Copied ' + (n > 1 ? `${n} files` : up.items[0][0]) + ' to ' + up.to, 'success']] };
    if (up.stage === 'done') return { name: [['✓ ' + (n > 1 ? `${n} files` : up.items[0][0]), 'success']] };
    if (up.stage === 'failed') return { name: [[`Failed — disk full on ${host}`, 'error'], [` · ${arrived(up)} of ${n} uploaded`, 'dim']] };
    return { name: [[n > 1 ? `Cancelled — ${arrived(up)} of ${n} uploaded, partial file removed` : 'Cancelled — partial file removed', 'dim']] };
  }
  const ink = role => role === 'dim' ? BM.ink(T.fg, DIM) : role === 'fg' ? T.fg : T[role];
  // The words' width as the card draws them (its font, its digits of one width, its spaces kept): what
  // the label's own fitting size is in the app.
  let probe = null;
  function measure(text, size, weight) {
    if (!probe) { probe = h('span', `position:absolute;left:-9999px;top:0;visibility:hidden;font-family:${BM.SANS};font-variant-numeric:tabular-nums;white-space:pre`); document.body.appendChild(probe); }
    probe.style.fontSize = size + 'px';
    probe.style.fontWeight = weight;
    probe.textContent = text;
    return probe.getBoundingClientRect().width;
  }

  // ── the card ──
  // Kept on the upload and laid again at each draw, so the fill's width moves in its own time.
  function card(up, host) {
    if (!up.el) {
      const el = h('div', `position:absolute;right:${S.INSET}px;bottom:${S.INSET}px;height:${S.HEIGHT}px;box-sizing:border-box;border-radius:${S.RADIUS}px;background:var(--bt-find-fill);box-shadow:inset 0 0 0 1px var(--bt-find-line),0 3px 14px rgba(0,0,0,0.28);font-family:${BM.SANS};z-index:3;overflow:hidden;opacity:0;transition:opacity ${APPEAR}ms`, { class: 'upcard' });
      const fill = h('div', `position:absolute;left:1px;top:1px;bottom:1px;width:0;transition:width ${FILL.FLOW}ms linear`);
      const words = h('div', `position:absolute;left:${S.TEXT_LEFT}px;top:0;bottom:0;display:flex;align-items:center;min-width:0;${TEXT}`);
      const button = h('div', `position:absolute;right:${S.PAD_X}px;top:${(S.HEIGHT - 24) / 2}px;height:24px;box-sizing:border-box;padding:0 9px;display:flex;align-items:center;gap:5px;border-radius:6px;cursor:pointer;font-size:12px;font-weight:500;color:${T.fg};background:${BM.ink(T.fg, 0.09)};box-shadow:inset 0 0 0 0.5px ${BM.ink(T.fg, 0.16)}`, null, [h('span', '', null, ['Cancel']), h('span', `color:${BM.ink(T.fg, 0.45)}`, null, ['⌘.'])]);
      button.addEventListener('mousedown', e => { e.preventDefault(); e.stopPropagation(); cancel(up); });
      button.addEventListener('mouseenter', () => { button.style.background = BM.ink(T.fg, 0.16); });
      button.addEventListener('mouseleave', () => { button.style.background = BM.ink(T.fg, 0.09); });
      el.append(fill, words, button);
      up.el = el;
      up.parts = { fill, words, button };
      requestAnimationFrame(() => requestAnimationFrame(() => { el.style.opacity = 1; }));
    }
    const { fill, words: line, button } = up.parts;
    const w = words(up, host);
    line.textContent = '';
    // the name gives way before the bytes do (upload_card.rs: the line gives up its middle)
    const name = h('span', 'min-width:0;overflow:hidden;text-overflow:ellipsis');
    for (const [text, role] of w.name) name.appendChild(h('span', `color:${ink(role)}`, null, [text]));
    line.appendChild(name);
    if (w.bytes) line.appendChild(h('span', `flex:none;color:${ink('dim')}`, null, [w.bytes]));
    const running = up.stage === 'up';
    button.style.display = running ? 'flex' : 'none';
    // as wide as the words and the button need, and no narrower while it shows
    const buttonW = Math.ceil(measure('Cancel', 12, 500) + 5 + measure('⌘.', 12, 500) + 18);
    const need = measure(w.name.map(([t]) => t).join('') + (w.bytes || ''), 12.5, 500) + (running ? buttonW + S.GAP : 0);
    up.width = Math.max(up.width || 0, Math.min(S.MAX, Math.max(S.MIN, Math.ceil(S.TEXT_LEFT + need + S.PAD_X + 4))));
    up.el.style.width = up.width + 'px';
    line.style.right = (running ? S.PAD_X + buttonW + S.GAP : S.PAD_X) + 'px';
    // the fill: the tab's, its leading edge rounded at the card's corner less its line
    // an arrival runs full; a failure and a stop stay where they were (transfer_fill.rs Ending)
    const share = running || up.stage !== 'done' ? up.done / up.total : 1;
    const width = (up.width - 2) * share;
    fill.style.width = width + 'px';
    fill.style.borderRadius = Math.min(S.RADIUS - 1, width / 2) + 'px';
    fill.style.background = fillInk(up.stage === 'failed' ? T.error : T.accent);
    if (!running && !up.faded) {
      up.faded = true;
      const hold = up.stage === 'failed' ? FILL.HOLD_FAILED : up.stage === 'done' ? FILL.HOLD : 0;
      fill.animate([{ opacity: 1 }, { opacity: 0 }], { delay: (up.stage === 'done' ? FILL.FLOW : 0) + hold, duration: FILL.FADE, fill: 'forwards' });
    }
    return up.el;
  }

  // ── the tab's fill (tab_bar.rs: a holder rounded to the chip, the fill's edge straight; the way still to go
  // in the hover's tone, none on the selected tab). A program's own work fills it too: `work` of a tab is the
  // percent its program says (OSC 7501 progress, Label::fill), a transfer of bateri's own before it ──
  function paintTabs(w) {
    for (const t of w.tabs) {
      const sends = w.panesList(t).map(p => p.term && p.term.upload).find(u => u && !u.tabGone);
      const up = sends || (t.work > 0 ? { stage: 'up', done: t.work, total: 100, tabShown: t.work / 100 } : null);
      // the bar's chip where the tabs are in the title row: the column's rows stay behind it
      const chip = (w.root && w.root.querySelector(`.tchip[data-id="${t.id}"]`)) || (w.rows && w.rows.get('t:' + t.id));
      if (!chip) continue;
      let holder = chip.querySelector(':scope > .uptabfill');
      if (!up) { if (holder) holder.remove(); continue; }
      chip.style.isolation = 'isolate';
      if (!holder) {
        holder = h('div', 'position:absolute;inset:0;border-radius:inherit;overflow:hidden;z-index:-1;pointer-events:none', { class: 'uptabfill' });
        holder.appendChild(h('div', `position:absolute;left:0;top:0;bottom:0;width:${(up.tabShown || 0) * 100}%;transition:width ${FILL.FLOW}ms linear`));
        holder.appendChild(h('div', `position:absolute;right:0;top:0;bottom:0;background:var(--bt-hover);transition:width ${FILL.FLOW}ms linear`));
        chip.insertBefore(holder, chip.firstChild);
      }
      const share = up.stage === 'done' ? 1 : up.done / up.total;
      up.tabShown = share;
      holder.firstChild.style.width = (share * 100).toFixed(2) + '%';
      holder.lastChild.style.width = t.id === w.o.sel ? '0' : (100 - share * 100).toFixed(2) + '%';
      holder.firstChild.style.background = fillInk(up.stage === 'failed' ? T.error : T.accent);
      if (up.stage !== 'up' && !up.tabEnding) {
        up.tabEnding = Date.now();
        const hold = up.stage === 'failed' ? FILL.HOLD_FAILED : up.stage === 'done' ? FILL.HOLD : 0;
        setTimeout(() => { up.tabGone = true; }, (up.stage === 'done' ? FILL.FLOW : 0) + hold + FILL.FADE);
      }
      if (up.tabEnding) {
        const hold = up.stage === 'failed' ? FILL.HOLD_FAILED : up.stage === 'done' ? FILL.HOLD : 0;
        const fadeAt = up.tabEnding + (up.stage === 'done' ? FILL.FLOW : 0) + hold;
        holder.style.opacity = Math.max(0, Math.min(1, 1 - (Date.now() - fadeAt) / FILL.FADE));
      }
    }
  }
  const render = BM.Win.prototype.render;
  BM.Win.prototype.render = function (...a) { const r = render.apply(this, a); paintTabs(this); return r; };
  const renderRows = BM.Win.prototype.renderRows;
  BM.Win.prototype.renderRows = function (...a) { const r = renderRows.apply(this, a); paintTabs(this); return r; };

  // ── over the pane ──
  const paneRender = BM.Pane.render;
  BM.Pane.render = function (pane, box) {
    const root = paneRender(pane, box);
    const up = pane.term && pane.term.upload;
    if (!up || !up.said || !box.live) return root;
    const host = (pane.term.remote && pane.term.remote.host) || (box.tab && box.tab.host) || 'server';
    root.appendChild(card(up, host));
    return root;
  };

  // ── the scenes ──
  const ST = { mock: null };
  function cancel(up) {
    if (up.stage !== 'up') return;
    end(up, 'cancelled');
  }
  function end(up, stage) {
    clearInterval(up.timer);
    up.stage = stage;
    // a drop for the program that arrived within its first second says nothing (upload.rs Ended::quiet)
    if (stage === 'done' && !up.said) up.quiet = true;
    if (ST.mock) ST.mock.redraw();
    setTimeout(() => {
      if (up.term.upload !== up) return;
      if (up.el) { up.el.style.opacity = 0; setTimeout(() => { if (up.term.upload === up) { up.term.upload = null; if (ST.mock) ST.mock.redraw(); } }, APPEAR); } else { up.term.upload = null; if (ST.mock) ST.mock.redraw(); }
    }, up.quiet ? FILL.FLOW + FILL.HOLD + FILL.FADE : LINGER);
  }
  function scene(ev, m, t) {
    ST.mock = m;
    const how = SCENES[ev.scene] || SCENES.screenshot;
    const term = m.termOf(t.id);
    if (term.upload && term.upload.timer) clearInterval(term.upload.timer);
    const total = how.items.reduce((n, [, mb]) => n + mb, 0);
    const up = { term, items: how.items, total, done: 0, stage: 'up', said: false, started: Date.now() };
    term.upload = up;
    up.timer = setInterval(() => {
      const t0 = Date.now() - up.started;
      up.done = Math.min(total, total * t0 / (how.secs * 1000));
      if (!up.said && t0 >= QUIET) up.said = true;
      if (how.failAt != null && up.done >= total * how.failAt) { up.done = total * how.failAt; return end(up, 'failed'); }
      if (up.done >= total) return end(up, 'done');
      m.redraw();
    }, TICK);
    m.redraw();
  }

  BM.uploadCard = { scene, words, SCENES };
})();
