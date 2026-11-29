// A program's native view over a pane: what the pencere kit draws in the pane's own surface, in the
// terminal's type. The page here is the container list bateri ships as a demo (Debug ▸ Show Container
// List Demo, dockerpen's look), its measures taken from the running app at 1000 × 620: a head of
// title and actions, a filter, a segmented control, a table under its column heads with groups, and a
// key bar at its foot. The pane's header says the view's words (window.js paneHead); the page starts
// under the header's band and covers the pane to its foot, with no dock.
(function () {
  const BM = globalThis.BM;
  const { h, svg, T } = BM;

  const RUN = 'running', OFF = 'stopped';
  const GROUPS = [
    { name: 'shop', bars: 'ssssess'.split(''), said: '6/7 up · 2 with issues', rows: [
      { name: 'api', image: 'shop/api:2.4', cpu: '0.9%', load: 0.22, mem: '112MiB', status: 'up 3m', state: RUN, spark: [1, 2, 1, 2, 7, 3, 1, 1, 2, 10, 3, 2, 1, 1, 2, 1] },
      { name: 'cache', image: 'redis:alpine', cpu: '0.3%', load: 0.03, mem: '7.2MiB', status: 'up 3m', state: RUN, spark: [8, 2, 1, 1, 2, 3, 2, 2, 1, 3, 2, 1, 2, 9, 2, 1] },
      { name: 'db', image: 'postgres:17-a…', cpu: '1.2%', load: 0.48, mem: '203MiB', status: 'up 3m', state: RUN, spark: [2, 9, 3, 11, 2, 2, 1, 3, 6, 2, 1, 3, 5, 7, 2, 2] },
      { name: 'mailer', badge: ['exited 1', 'error'], image: 'mailhog/mailh…', status: '2m ago', state: 'exited' },
      { name: 'search', badge: ['unhealthy', 'error'], image: 'opensearch:2.…', cpu: '0.0%', load: 0.82, warn: true, mem: '976MiB', status: 'up 3m', state: 'bad', spark: [1, 1, 1, 1, 1, 1, 1, 12, 1, 1, 1, 1, 1, 1, 1, 1] },
      { name: 'web', image: 'nginx:alpine', cpu: '0.0%', load: 0.03, mem: '6.1MiB', status: 'up 3m', state: RUN, spark: [4, 1, 1, 1, 1, 2, 2, 9, 3, 1, 1, 1, 1, 1, 1, 1] },
      { name: 'worker', badge: ['starting', 'warning'], image: 'shop/worker:2…', cpu: '37.6%', load: 0.02, mem: '936KiB', status: 'up 12s', state: 'start', spark: [11, 12, 11, 13, 12, 12, 13, 12, 11, 13, 12, 12, 11, 12, 12, 14] }
    ] },
    { name: 'blog', bars: 'oo'.split(''), said: '0/2 up', rows: [
      { name: 'ghost', image: 'ghost:5-alpine', status: '3d ago', state: OFF },
      { name: 'mysql', image: 'mysql:8', status: '3d ago', state: OFF }
    ] }
  ];
  const ROLE = { error: T.error, warning: T.warning, success: T.success };

  // One word at (x, centre y), a monospaced face's size and weight; `right` anchors its right end.
  function word(text, x, cy, o) {
    o = o || {};
    const at = o.right ? `right:${x}px` : `left:${x}px`;
    return h('div', `position:absolute;${at};top:${cy - 10}px;height:20px;line-height:20px;white-space:pre;font-size:${o.size || 14}px;font-weight:${o.weight || 400};color:${o.color || T.dim}`, null, [text]);
  }
  function box(x, y, w, hgt, o) {
    return h('div', `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${hgt}px;box-sizing:border-box;border-radius:${o.r}px;` + (o.fill ? `background:${o.fill};` : '') + (o.line ? `box-shadow:inset 0 0 0 1px ${o.line};` : ''));
  }
  function spark(values, x, cy) {
    // a sample a point, stepping: the page's spark draws its readings as they are
    const W = 49, H = 16, top = Math.max(...values, 12);
    const step = W / (values.length * 3);
    let d = '', x0 = 0;
    values.forEach((v, i) => {
      // a reading stands on its neighbours: a spike rises from them, a plateau stays up
      const beside = Math.min(i ? values[i - 1] : v, i < values.length - 1 ? values[i + 1] : v);
      const y = H - (v / top) * H, low = H - (Math.min(v, beside) / top) * H;
      d += `${i ? 'L' : 'M'}${x0.toFixed(1)} ${low.toFixed(1)}L${(x0 + step).toFixed(1)} ${y.toFixed(1)}L${(x0 + 2 * step).toFixed(1)} ${y.toFixed(1)}L${(x0 + 3 * step).toFixed(1)} ${low.toFixed(1)}`;
      x0 += 3 * step;
    });
    return svg(W, H, `0 0 ${W} ${H}`, `position:absolute;left:${x}px;top:${cy - H / 2 + 1}px`, [
      { d: d + `L${W} ${H}L0 ${H}Z`, fill: BM.ink(T.accent, 0.3) },
      { d, fill: 'none', stroke: T.accent, 'stroke-width': 1 }
    ]);
  }
  function dot(state, cx, cy) {
    if (state === OFF || state === 'exited') {
      const c = state === 'exited' ? T.error : T.dim;
      return h('span', `position:absolute;left:${cx - 5}px;top:${cy - 5}px;width:10px;height:10px;box-sizing:border-box;border-radius:50%;box-shadow:inset 0 0 0 1.5px ${c}`);
    }
    const c = state === 'bad' ? T.error : state === 'start' ? T.warning : T.success;
    const el = h('span', `position:absolute;left:${cx - 9}px;top:${cy - 9}px;width:18px;height:18px;border-radius:50%;background:${BM.ink(c, 0.35)}`);
    el.appendChild(h('span', `position:absolute;left:3px;top:3px;width:12px;height:12px;border-radius:50%;background:${c}`));
    return el;
  }
  function cap(text, x, cy) {
    const el = h('div', `position:absolute;left:${x}px;top:${cy - 9}px;width:18px;height:18px;box-sizing:border-box;border-radius:4px;box-shadow:inset 0 0 0 1px ${BM.ink(T.fg, 0.3)};font-size:12px;line-height:18px;text-align:center;color:${T.dim}`, null, [text]);
    return el;
  }

  function containers(term, b) {
    const W = b.w, H = b.h;
    const page = h('div', `position:absolute;left:0;right:0;top:${b.top}px;bottom:0;overflow:hidden;background:${T.bg}`);
    // the numbers below are the pane's, from its top; the page starts under the header's band
    const Y = v => v - b.top;
    const room = W;
    // the head
    page.appendChild(word('Containers', 16, Y(60.5), { size: 15, weight: 700, color: T.fg }));
    page.appendChild(word('9 running · 13 total', 117.5, Y(60.5), { size: 13 }));
    if (room >= 560) {
      page.appendChild(word('Pull', 127, Y(60.5), { right: true }));
      page.appendChild(word('Clean up', 27, Y(60.5), { right: true }));
    }
    // the filter, the segmented control, Group and the order
    const fieldW = room >= 720 ? 246 : Math.max(120, room - 32);
    page.appendChild(box(16, Y(86), fieldW, 31, { r: 7, line: BM.ink(T.fg, 0.3) }));
    page.appendChild(word('Filter by name, image…', 27, Y(102), { size: 14.3 }));
    if (room >= 300) {
      page.appendChild(box(16 + fieldW - 29, Y(92), 20, 20, { r: 4, line: BM.ink(T.fg, 0.3) }));
      page.appendChild(word('/', 16 + fieldW - 22, Y(102), { size: 13 }));
    }
    if (room >= 720) {
      page.appendChild(box(269, Y(86), 342, 31, { r: 8, line: BM.ink(T.fg, 0.3) }));
      page.appendChild(box(271, Y(88), 65, 27, { r: 6, fill: BM.ink(T.fg, 0.15), line: BM.ink(T.fg, 0.3) }));
      [['All', 280.5, T.fg], ['Running', 347.5], ['Stopped', 441], ['Issues', 534.5]].forEach(s => page.appendChild(word(s[0], s[1], Y(101.5), { color: s[2] || T.dim })));
      [['13', 312.5], ['9', 413], ['4', 506], ['2', 591.5, T.error]].forEach(s => page.appendChild(word(s[0], s[1], Y(102), { size: 12, color: s[2] })));
      page.appendChild(box(618, Y(86), 58, 31, { r: 7, fill: BM.ink(T.accent, 0.37), line: BM.ink(T.accent, 0.7) }));
      page.appendChild(word('Group', 627.5, Y(101.5), { size: 13, color: T.fg }));
      page.appendChild(word('Name', 692, Y(101.5), { size: 13, color: T.dim }));
      page.appendChild(word('↓', 731, Y(101.5), { size: 11, color: T.dim }));
    }
    // the column heads, and the columns that fit
    const show = { image: room >= 480, cpu: room >= 600, mem: room >= 700 };
    const head = () => ({ size: 11.5, color: T.dim, weight: 400 });
    page.appendChild(word('NAME', 48.5, Y(142), head()));
    page.appendChild(svg(7, 5, '0 0 7 5', `position:absolute;left:85px;top:${Y(140)}px`, [{ d: 'M0.5 0.5h6L3.5 4.5Z', fill: T.dim }]));
    if (show.image) page.appendChild(word('IMAGE', 244.5, Y(142), head()));
    if (show.cpu) page.appendChild(word('CPU', 378, Y(142), head()));
    if (show.mem) page.appendChild(word('MEMORY', 496, Y(142), head()));
    page.appendChild(word('STATUS', 18.5, Y(142), Object.assign(head(), { right: true })));
    page.appendChild(h('div', `position:absolute;left:0;right:0;top:${Y(158)}px;height:1px;background:${BM.ink(T.fg, 0.23)}`));
    // the table, up to the key bar
    const footTop = Y(H - 28.5);
    const table = h('div', `position:absolute;left:0;right:0;top:0;height:${footTop}px;overflow:hidden`);
    let cy = 189.5;
    GROUPS.forEach((g, gi) => {
      table.appendChild(svg(9, 6, '0 0 9 6', `position:absolute;left:23.5px;top:${Y(cy) - 3}px`, [{ d: 'M1 1h7L4.5 5.5Z', fill: T.dim }]));
      table.appendChild(word(g.name, 47.5, Y(cy), { weight: 700, color: T.fg }));
      const nameW = BM.textW(g.name, 700, 14, BM.MONO);
      const barX = 47.5 + nameW + 9;
      g.bars.forEach((c, k) => {
        const fill = c === 's' ? T.success : c === 'e' ? T.error : BM.ink(T.fg, 0.3);
        table.appendChild(h('span', `position:absolute;left:${barX + k * 7.2}px;top:${Y(cy) - 5.5}px;width:6px;height:11px;border-radius:1.5px;background:${fill}`));
      });
      table.appendChild(word(g.said, barX + g.bars.length * 7.2 + 8.5, Y(cy), { size: 13 }));
      cy += 36;
      g.rows.forEach((r, ri) => {
        const y = Y(cy) + 0.5;
        const sel = (term.sel || 'api') === r.name;
        const line = h('div', `position:absolute;left:9px;right:9px;top:${y - 17.5}px;height:35px;box-sizing:border-box;border-radius:7px;` + (sel ? `background:${BM.ink(T.accent, 0.37)};box-shadow:inset 0 0 0 1px ${BM.ink(T.accent, 0.7)}` : ''));
        if (b.redraw) line.addEventListener('mousedown', ev => { if (ev.button === 0) { term.sel = r.name; b.redraw(); } });
        table.appendChild(line);
        table.appendChild(dot(r.state, 28, y));
        const up = r.state !== OFF && r.state !== 'exited';
        table.appendChild(word(r.name, 64.5, y, { weight: up ? 700 : 400, color: up ? T.fg : T.dim }));
        if (r.badge) {
          const nw = BM.textW(r.name, up ? 700 : 400, 14, BM.MONO);
          const c = ROLE[r.badge[1]] || T.dim;
          const bw = BM.textW(r.badge[0], 400, 12, BM.MONO) + 13;
          table.appendChild(box(64.5 + nw + 9, y - 10, bw, 20, { r: 4, fill: BM.ink(c, 0.38) }));
          table.appendChild(word(r.badge[0], 64.5 + nw + 9 + 6.5, y, { size: 12, color: c }));
        }
        if (show.image) table.appendChild(word(r.image, 244.5, y));
        if (show.cpu) {
          if (r.spark) table.appendChild(spark(r.spark, 378, y));
          table.appendChild(word(r.cpu || '—', W - 485.5, y, { right: true, size: 13 }));
        }
        if (show.mem) {
          if (r.mem) {
            table.appendChild(box(496.5, y - 2, 69.5, 4, { r: 2, fill: BM.ink(T.fg, 0.15) }));
            table.appendChild(box(496.5, y - 2, Math.max(2, 69.5 * r.load), 4, { r: 2, fill: r.warn ? T.warning : BM.ink(T.fg, 0.4) }));
          }
          table.appendChild(r.mem ? word(r.mem, 573, y, { size: 13 }) : word('—', W - 620, y, { right: true, size: 13 }));
        }
        table.appendChild(word(r.status, 18.5, y, { right: true, size: 13 }));
        cy += 36;
      });
      if (gi < GROUPS.length - 1) cy += 6.5;
    });
    page.appendChild(table);
    // the key bar
    const foot = h('div', `position:absolute;left:0;right:0;top:${footTop}px;bottom:0;background:var(--bt-band);box-shadow:inset 0 1px 0 ${BM.ink(T.fg, 0.3)}`);
    const fy = 15;
    [['s', 'stop', 13.5, 37.5], ['r', 'restart', 80, 104], ['e', 'open a shell', 169, 192.5], ['l', 'logs', 295, 319]].forEach(k => {
      if (k[3] > W - 180) return;
      foot.appendChild(cap(k[0], k[2], fy));
      foot.appendChild(word(k[1], k[3], fy, { size: 12 }));
    });
    if (W >= 420) {
      foot.appendChild(cap(':', W - 160, fy));
      foot.appendChild(word('commands', W - 136, fy, { size: 12 }));
      foot.appendChild(cap('?', W - 57, fy));
    }
    foot.appendChild(h('span', `position:absolute;right:9px;top:${fy - 4.5}px;width:9px;height:9px;border-radius:50%;background:${T.success}`));
    page.appendChild(foot);
    return page;
  }

  BM.Page = { render(term, b) { return containers(term, b); } };
})();
