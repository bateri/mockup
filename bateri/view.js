// How near the window stands on the stage, whether the design kit is open or not: a pinch, ⌘+ and ⌘− zoom
// the window alone, ⌘0 brings it back. The page keeps its scale, so whatever stands beside the window keeps
// its place and its size, and an iframe zooms its own window. Near, two fingers move the window.
//
//   const view = BM.stageView(mock, element, { pad, aside });
//   view.zoomTo(3); view.center(row, 5); view.aside = 316; view.fit();
(function () {
  const BM = globalThis.BM;
  const ZOOM_MIN = 1, ZOOM_MAX = 8;
  const KEEP = 80; // the window can leave the free part of the page only as far as this much of it stays there
  const between = (value, least, most) => Math.min(most, Math.max(least, value));

  class View {
    constructor(mock, el, { pad = 48, aside = 0 } = {}) {
      // `baseAside` is what stands beside the window for good (a variant's own), `aside` that and what is open now.
      Object.assign(this, { mock, el, pad, aside, baseAside: aside, zoom: 1, x: 0, y: 0, panel: null, onShow: null });
      this.fit = this.fit.bind(this);
      this.listen();
    }
    // The part of the page the window has: all of it but what stands beside it.
    free() { return innerWidth - this.aside; }
    // Scaled down to fit (never up), then as near as the zoom says.
    fit() {
      const w = this.mock.settings['mock.w'], h = this.mock.settings['mock.h'], across = this.free();
      const s = Math.max(0.05, Math.min(1, (across - 2 * this.pad) / w, (innerHeight - 2 * this.pad) / h)) * this.zoom;
      this.el.style.transform = `translate(${(across - w * s) / 2 + this.x}px, ${(innerHeight - h * s) / 2 + this.y}px) scale(${s})`;
    }
    show(source) {
      this.fit();
      const box = this.mock.win.root.getBoundingClientRect();
      const farX = (this.free() + box.width) / 2 - KEEP, farY = (innerHeight + box.height) / 2 - KEEP;
      this.x = between(this.x, -farX, farX);
      this.y = between(this.y, -farY, farY);
      this.fit();
      if (this.onShow) this.onShow(source);
    }
    // `at`: the point of the page that stays where it is, the middle of the free part if none.
    zoomTo(zoom, at = [this.free() / 2, innerHeight / 2], source) {
      const root = this.mock.win.root, was = root.getBoundingClientRect();
      const across = (at[0] - was.left) / was.width, down = (at[1] - was.top) / was.height;
      this.zoom = between(zoom, ZOOM_MIN, ZOOM_MAX);
      if (this.zoom === 1) {
        this.x = this.y = 0;
      } else {
        this.fit();
        const now = root.getBoundingClientRect();
        this.x += at[0] - (now.left + across * now.width);
        this.y += at[1] - (now.top + down * now.height);
      }
      this.show(source);
    }
    // An element of the window in the middle of the free part, at least this near.
    center(el, zoom = 3) {
      if (!el || !el.getBoundingClientRect().width) return;
      if (this.zoom < zoom) this.zoomTo(zoom);
      const box = el.getBoundingClientRect();
      this.x += this.free() / 2 - (box.left + box.width / 2);
      this.y += innerHeight / 2 - (box.top + box.height / 2);
      this.show();
    }
    listen() {
      // A pinch over a panel beside the window zooms the window too, round the middle of its part.
      addEventListener('wheel', e => {
        const onPanel = !!this.panel && this.panel.contains(e.target);
        if (e.ctrlKey) {
          e.preventDefault();
          e.stopPropagation();
          this.zoomTo(this.zoom * Math.exp(-e.deltaY * 0.01), onPanel ? undefined : [e.clientX, e.clientY]);
        } else if (this.zoom > 1 && !onPanel) {
          e.preventDefault();
          e.stopPropagation();
          this.x -= e.deltaX;
          this.y -= e.deltaY;
          this.show();
        }
      }, { capture: true, passive: false });
      // ⌃⌘= is the window's (Equalize Splits). ⌘0 goes on to the browser too: that is the way back from a
      // zoom the browser took before this page was open.
      addEventListener('keydown', e => {
        if (e.metaKey === e.ctrlKey) return;
        if (e.key === '0') return this.zoomTo(1);
        const by = { '=': 1.25, '+': 1.25, '-': 0.8 }[e.key];
        if (!by) return;
        e.preventDefault();
        e.stopPropagation();
        this.zoomTo(this.zoom * by);
      }, true);
      addEventListener('resize', () => this.show());
    }
  }

  BM.stageView = (mock, el, opts) => new View(mock, el, opts);
})();
