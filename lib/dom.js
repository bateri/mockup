// Small DOM helpers and the colour names every component paints with.
//
// Colours are CSS custom properties set on an instance's root (theme.js), so `T.fg` is the string
// 'var(--bt-fg)' and two windows on one page can wear two themes. A tint of a colour is CSS
// `color-mix`, which takes those variables as they are.
(function () {
  const BM = (globalThis.BM = globalThis.BM || {});
  const v = name => `var(--bt-${name})`;

  // The theme's roles and the ANSI names the tiles tint with (icon::Tint).
  BM.T = {
    bg: v('bg'), fg: v('fg'), dim: v('dim'), accent: v('accent'), cursor: v('cursor'),
    success: v('success'), error: v('error'), warning: v('warning'), info: v('info'),
    selection: v('selection'), quiet: v('quiet'), sep: v('sep'), focus: v('focus'),
    red: v('ansi1'), green: v('ansi2'), yellow: v('ansi3'), blue: v('ansi4'),
    magenta: v('ansi5'), cyan: v('ansi6'), white: v('ansi7')
  };
  // tab_bar::Palette::of, per theme (theme.js `vars`).
  BM.P = {
    selected: v('selected'), selectedLine: v('selected-line'), selectedShadow: v('selected-shadow'), selectedRing: v('selected-ring'),
    hover: v('hover'), bundle: v('bundle'), bundlePick: v('bundle-pick'), bundleHover: v('bundle-hover'),
    picked: v('picked'), pickedLine: v('picked-line'), closeHover: v('close-hover'),
    button: v('button'), buttonLine: v('button-line'), buttonHover: v('button-hover'),
    separator: v('separator'), track: v('track'), card: v('card'), cardLine: v('card-line'),
    cardShadow: v('card-shadow'), tile: v('tile'), tileBack: v('tile-back'), tileLine: v('tile-line'),
    tileShadow: v('tile-shadow')
  };

  const pct = a => +(a * 100).toFixed(3) + '%';
  // `c` at alpha `a`
  BM.ink = (c, a) => `color-mix(in srgb, ${c} ${pct(a)}, transparent)`;
  // `t` of the way from `a` to `b`, opaque
  BM.mix = (a, b, t) => `color-mix(in srgb, ${b} ${pct(t)}, ${a})`;

  const NS = 'http://www.w3.org/2000/svg';
  // SVG presentation attributes do not take var(); paint goes through style
  const PAINT = { fill: 1, stroke: 1, 'stop-color': 1 };
  BM.h = function h(tag, style, attrs, kids) {
    const isSvg = tag.startsWith('svg:');
    const el = isSvg ? document.createElementNS(NS, tag.slice(4)) : document.createElement(tag);
    if (style) el.style.cssText = style;
    if (attrs) for (const k in attrs) {
      if (attrs[k] == null || k === 'tag') continue;
      if (isSvg && PAINT[k]) el.style.setProperty(k, attrs[k]);
      else el.setAttribute(k, attrs[k]);
    }
    if (kids) for (const c of kids) if (c) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    return el;
  };
  BM.svg = function svg(w, hgt, vb, style, paths) {
    const s = BM.h('svg:svg', style, { width: w, height: hgt, viewBox: vb, 'aria-hidden': 'true' });
    for (const p of paths) s.appendChild(BM.h('svg:' + (p.tag || 'path'), null, p));
    return s;
  };

  BM.SANS = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Helvetica Neue', sans-serif";
  // bateri asks for SF Mono and falls back to Menlo; SF Mono is not a system font (it lives inside
  // Terminal.app), so the app draws Menlo on most Macs — and so does the mockup.
  BM.MONO = 'Menlo, monospace';
  // A run of text's width in the UI font (AppKit lays labels out with the system font).
  BM.textW = function textW(text, weight, size, family) {
    const c = BM.textW.ctx || (BM.textW.ctx = document.createElement('canvas').getContext('2d'));
    c.font = `${weight} ${size}px ${family || BM.SANS}`;
    return c.measureText(text).width;
  };

  // A title's fade where it overflows its room (tabs::title_fade): the last 22 pt along a smooth step.
  BM.FADE = 'linear-gradient(to right, #000 calc(100% - 22px), rgba(0,0,0,.84) calc(100% - 16.5px), rgba(0,0,0,.5) calc(100% - 11px), rgba(0,0,0,.16) calc(100% - 5.5px), transparent)';

  // A tiny event emitter for instances.
  BM.Emitter = class {
    constructor() { this.handlers = {}; }
    on(type, fn) { (this.handlers[type] = this.handlers[type] || []).push(fn); return () => this.off(type, fn); }
    off(type, fn) { this.handlers[type] = (this.handlers[type] || []).filter(f => f !== fn); }
    fire(type, data) { for (const fn of (this.handlers[type] || []).concat(this.handlers['*'] || [])) fn(data, type); }
  };
})();
