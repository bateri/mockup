// The window's right-click menus, drawn as macOS draws an NSMenu: a tab's (tab_bar::tab_menu), a
// group's (group_menu), the side column's empty part (Tab Details ▸). Items and their order are the
// code's; an item the mock has no action for is shown and does nothing.
(function () {
  const BM = globalThis.BM;
  const { h, svg, T } = BM;
  const SEP = '-';

  class Menu {
    constructor(win) {
      this.win = win;
      win.root.addEventListener('contextmenu', ev => this.onContext(ev));
    }
    onContext(ev) {
      const w = this.win;
      if (!w.o.live) return;
      ev.preventDefault();
      this.close();
      const at = w.local(ev);
      const items = this.itemsAt(ev);
      if (items) this.open(items, at.x, at.y);
    }
    // what stands under the pointer decides the menu; panes have no menu of the window's
    itemsAt(ev) {
      const w = this.win;
      const row = ev.target.closest('[data-id]');
      if (row && (row.closest('.tchip') || w.list.contains(row))) {
        const t = w.tabs.find(x => x.id === row.dataset.id);
        if (t) return this.tabItems(t);
      }
      const head = ev.target.closest('[data-gid]');
      if (head) {
        const g = (w.o.groups || []).find(x => x.id === head.dataset.gid);
        if (g) return this.groupItems(g);
      }
      if (w.col.contains(ev.target) && !w.o.top && w.o.side) return [this.detailsItem()];
      return null;
    }
    tabItems(t) {
      const w = this.win, sel = t.id === w.o.sel, groups = w.o.groups || [];
      const items = [
        { title: 'Close Tab', act: () => w.closeTab(t.id) },
        { title: 'Close Other Tabs', act: () => w.tabs.filter(x => x.id !== t.id).forEach(x => w.closeTab(x.id)) },
        SEP,
        { title: 'Move Tab to New Window' }
      ];
      if (!sel) items.push({ title: 'Merge into Current Tab', sub: [{ title: 'Split Right', act: () => w.mergeTab && w.mergeTab(t, 'h') }, { title: 'Split Down', act: () => w.mergeTab && w.mergeTab(t, 'v') }] });
      items.push({ title: 'Rename Tab…', act: () => w.beginRename && w.beginRename(t) }, SEP);
      if (!groups.length) items.push({ title: 'Move to New Group', act: () => w.newGroup && w.newGroup(t) });
      else {
        items.push({ title: 'Move to Group', sub: groups.filter(g => g.id !== t.g).map(g => ({ title: g.name, act: () => w.moveToGroup && w.moveToGroup(t, g.id) })).concat([SEP, { title: 'New Group…', act: () => w.newGroup && w.newGroup(t) }]) });
        if (t.g) items.push({ title: 'Remove from Group', act: () => w.moveToGroup && w.moveToGroup(t, null) });
      }
      return items;
    }
    groupItems(g) {
      const w = this.win, items = [];
      if (!w.o.top) items.push({ title: 'New Tab in Group', act: () => w.newTab(g.id) });
      items.push(
        { title: 'Rename Group…', act: () => w.beginRenameGroup && w.beginRenameGroup(g) },
        { title: 'Ungroup', act: () => w.ungroup && w.ungroup(g) },
        { title: 'Move Group to New Window' },
        SEP,
        { title: 'Close Group', act: () => w.tabs.filter(t => t.g === g.id).forEach(t => w.closeTab(t.id)) }
      );
      return items;
    }
    // View ▸ Tab Details, and the column's right click (menu::tab_details_menu)
    detailsItem() {
      const w = this.win;
      const pick = v => () => { if (w.o.onSetting) w.o.onSetting({ 'appearance.tab_details': v }); else w.set({ details: v }); };
      return { title: 'Tab Details', sub: [['off', 'Off'], ['smart', 'Smart'], ['always', 'Always']].map(([v, title]) => ({ title, check: w.o.details === v, act: pick(v) })) };
    }

    open(items, x, y) {
      this.close();
      const w = this.win;
      this.el = this.card(items, x, y, 0);
      w.root.appendChild(this.el);
      this.fit(this.el);
      this.away = ev => { if (this.el && !ev.target.closest('.bmenu')) this.close(); };
      this.esc = ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); this.close(); } };
      addEventListener('mousedown', this.away, true);
      addEventListener('keydown', this.esc, true);
    }
    close() {
      if (this.el) this.el.remove();
      this.el = null;
      if (this.subEl) this.subEl.remove();
      this.subEl = null;
      if (this.away) removeEventListener('mousedown', this.away, true);
      if (this.esc) removeEventListener('keydown', this.esc, true);
    }
    fit(el) {
      const W = this.win.o.w, H = this.win.o.h;
      const left = parseFloat(el.style.left), top = parseFloat(el.style.top);
      if (left + el.offsetWidth > W - 4) el.style.left = Math.max(4, W - 4 - el.offsetWidth) + 'px';
      if (top + el.offsetHeight > H - 4) el.style.top = Math.max(4, H - 4 - el.offsetHeight) + 'px';
    }
    // NSMenu on macOS 26: a rounded card, 13 pt rows 24 tall, a selection of the system accent.
    card(items, x, y, depth) {
      const dark = this.win.host.dataset.btDark !== '0';
      const card = h('div', `position:absolute;left:${x}px;top:${y}px;min-width:150px;padding:5px;box-sizing:border-box;border-radius:12px;background:${dark ? 'rgba(44,44,47,0.97)' : 'rgba(246,246,246,0.97)'};box-shadow:0 0 0 0.5px ${dark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.2)'},0 10px 32px rgba(0,0,0,${dark ? 0.5 : 0.22});z-index:${40 + depth};font:13px ${BM.SANS};color:${dark ? '#f2f2f4' : '#1d1d1f'};cursor:default;white-space:nowrap`, { class: 'bmenu', role: 'menu' });
      for (const it of items) {
        if (it === SEP) { card.appendChild(h('div', `height:1px;margin:5px 9px;background:${dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)'}`)); continue; }
        const row = h('div', `position:relative;height:24px;line-height:24px;padding:0 ${it.sub ? 26 : 12}px 0 24px;border-radius:7px;`, { role: 'menuitem' });
        if (it.check) row.appendChild(svg(12, 12, '0 0 12 12', 'position:absolute;left:7px;top:6px', [{ d: 'M2.6 6.4 5 8.8 9.4 3.6', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]));
        row.appendChild(document.createTextNode(it.title));
        if (it.sub) row.appendChild(svg(8, 10, '0 0 8 10', 'position:absolute;right:9px;top:7px', [{ d: 'M2 1l4 4-4 4', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]));
        row.addEventListener('mouseenter', () => {
          card.querySelectorAll('[data-lit]').forEach(r => { r.removeAttribute('data-lit'); r.style.background = ''; r.style.color = ''; });
          row.dataset.lit = '1';
          row.style.background = '#0a84ff';
          row.style.color = '#fff';
          if (this.subEl && depth === 0) { this.subEl.remove(); this.subEl = null; }
          if (it.sub) {
            const r = row.getBoundingClientRect(), c = this.win.root.getBoundingClientRect(), k = c.width / this.win.o.w;
            this.subEl = this.card(it.sub, (r.right - c.left) / k + 2, (r.top - c.top) / k - 5, depth + 1);
            this.win.root.appendChild(this.subEl);
            this.fit(this.subEl);
          }
        });
        row.addEventListener('click', ev => {
          ev.stopPropagation();
          if (it.sub) return;
          this.close();
          if (it.act) it.act();
        });
        card.appendChild(row);
      }
      return card;
    }
  }

  BM.Menu = Menu;
})();
