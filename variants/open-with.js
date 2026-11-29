// Settings ▸ Apps: the program a ⌘-clicked file or folder opens in. A trial over settings/apps.js, which
// it wraps and does not change: one section above Following, a pop-up of the followed programs that open
// files, and Nothing. Open it with settings.html?variant=open-with#p=apps (scenarios under Apps).
(() => {
  'use strict';
  const make = globalThis.BS.createApps;
  // The followed programs that say they open files and folders (made up, as the list's programs are).
  const OPENS = new Set(['textpen', 'notes']);
  const SCENES = {
    'open-default': { title: 'Open with: textpen', sub: 'Today’s list; ⌘-click opens in textpen', base: 'default', opener: 'textpen' },
    'open-menu': { title: 'Open with: list open', sub: 'Only programs that can open files, and Nothing', base: 'all', opener: 'textpen', menu: true },
    'open-nothing': { title: 'Open with: Nothing', sub: 'No path is a link', base: 'default', opener: '' },
    'open-gone': { title: 'Open with: program not in the list', sub: 'textpen was removed; orange note', base: 'empty', opener: 'textpen' },
  };

  globalThis.BS.createApps = ({ h, svg, render }) => {
    const apps = make({ h, svg, render });
    const V = { opener: 'textpen', menu: false };
    let menuEl = null;
    const closeMenu = () => { menuEl?.remove(); menuEl = null; };
    document.addEventListener('mousedown', e => { if (menuEl && !menuEl.contains(e.target)) closeMenu(); });

    // The names in the list as the page draws it: the trial does not reach into the page's state.
    const namesOf = nodes => nodes.flat(Infinity).filter(n => n && n.querySelectorAll)
      .flatMap(n => [...n.querySelectorAll('.app .nm')].map(e => e.textContent));

    function openMenu(anchor, names) {
      closeMenu();
      const item = (v, label) => h('div', { class: 'it', onmousedown: e => { e.stopPropagation(); closeMenu(); V.opener = v; render(); } },
        h('span', { class: 'ck' }, v === V.opener ? '✓' : ''), label);
      menuEl = h('div', { class: 'menu' }, names.map(n => item(n, n)), names.length > 0 && h('div', { class: 'sep' }), item('', 'Nothing'));
      // The menu lives on the page, outside the window: it takes the window's colors from the anchor.
      const cs = getComputedStyle(anchor);
      for (const n of ['--w-group', '--w-ink', '--w-dim', '--w-line', '--w-ctl-edge', '--w-accent', '--w-accent-ink']) menuEl.style.setProperty(n, cs.getPropertyValue(n));
      document.body.append(menuEl);
      const r = anchor.getBoundingClientRect(), m = menuEl.getBoundingClientRect();
      const sel = menuEl.querySelector('.it .ck:not(:empty)')?.parentElement;
      menuEl.style.left = `${Math.min(r.left - 8, innerWidth - m.width - 8)}px`;
      menuEl.style.top = `${Math.max(8, Math.min(r.top - (sel ? sel.offsetTop + 5 : 0), innerHeight - m.height - 8))}px`;
    }

    function section(names) {
      const can = names.filter(n => OPENS.has(n));
      const gone = V.opener !== '' && !can.includes(V.opener);
      const pop = h('button', { class: 'pop', id: 'openwith', onclick: () => openMenu(pop, can) },
        h('span', { class: 'v fits' }, V.opener === '' ? 'Nothing' : V.opener),
        h('span', { class: 'chev', html: '<svg width="9" height="12" viewBox="0 0 9 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 4.5 4.5 1.5l3 3M1.5 7.5l3 3 3-3"/></svg>' }));
      return [
        h('div', { class: 'sec' }, 'Files', h('span', { class: 'aside' }, '⌘-click a file or a folder in a terminal')),
        h('div', { class: 'group' },
          h('div', { class: 'row' },
            h('div', { class: 'l' },
              h('span', { class: 't' }, 'Open with'),
              // One line says what a click does, and each state has its own: nothing is said twice.
              V.opener === '' ? h('span', { class: 'd' }, 'A path is not a link.')
                : gone ? h('span', { class: 'w' }, `${V.opener} is not in the list below. A path is not a link.`)
                  : h('span', { class: 'd' }, 'In a floating pane, on the computer the file is on. Where the program is not installed, a path is not a link.')),
            h('div', { class: 'c' }, pop))),
      ];
    }

    return {
      ...apps,
      page: () => { const rest = apps.page(); return [...section(namesOf(rest)), ...rest]; },
      settle: () => { apps.settle(); if (V.menu) { V.menu = false; document.getElementById('openwith')?.click(); } },
      load: id => {
        closeMenu();
        const sc = SCENES[id];
        if (!sc) { V.opener = 'textpen'; V.menu = false; return apps.load(id); }
        V.opener = sc.opener; V.menu = !!sc.menu;
        apps.load(sc.base);
      },
      scenarios: [...Object.entries(SCENES).map(([id, sc]) => ({ id, title: sc.title, sub: sc.sub })), ...apps.scenarios],
    };
  };
})();
