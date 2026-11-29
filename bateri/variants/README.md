# Variants

A variant is a design change over the base mockup, and it is one file: `<project>/variants/<name>.js` (this folder holds the window's own, `bateri/variants/`; a pen's are in its own folder).

The file loads after `bateri/` and before the window is built. What it can change:

- **Measures**: `BM.K.ROW = 32`, `BM.K.SIDE = 224`, `BM.PALETTE.MAX_W = 680`.
- **Colour rules**: wrap `BM.theme.vars`. See `example-warm-ground.js`. The rule applies to every theme.
- **How a component draws**: `BM.Win.prototype.paintItem = function (…) { … }`, `BM.Pane.render`, `BM.Palette.prototype.rowEl`.
- **Default settings and data**: `BM.variant = { title, description, settings: { … }, data: 'real' }`.
- **Room beside the window**: `BM.variant.aside = 316`. `stage.html` seats the window outside that many pixels on the right. The design kit uses the same room when it is open.
- **A section in the design kit**: `BM.variant.kit = [{ title: 'New trial', of: myMeasures, rows: [{ key: 'lift', label: 'Lift', min: 0, max: 8, step: 0.5, unit: ' pt' }] }]`. A trial gets its sliders without rewriting the panel; the window redraws when a value changes, so the drawing code reads the measure while it paints.
  Every field of a section is described at the top of `bateri/kit.js`. The remembered choice belongs to the variant and does not mix with the base window's.

The window's zoom is not a variant's job: the mockup does it, with the kit closed too (`mock.view.zoomTo(3)`, `mock.view.center(el)`).

Two examples: `example-taller-rows.js` (a measure) and `example-warm-ground.js` (a colour rule).

## Opening one

- `index.html` → **Variant**: type `bateri/<name>` and press "Add to list and open in B". A is the base design, B the variant.
  - **A / B / Both** in the top bar chooses which window a change in the panel goes to.
- By URL: `index.html?variant=bateri/<name>`, or just `stage.html?variant=bateri/<name>`. The part before the slash is the project folder.

Each window is a separate iframe, so a variant's change to `BM.K` does not leak into the base window.

## When a trial is settled

The decided change goes into bateri's code. When a measure changes in the code, its counterpart in `bateri/` changes too: the constant in `tokens.js` or the component's method. Then the variant file is deleted.

When a colour rule changes, `tools/dump-themes.sh` runs again.

A trial whose design is half done stays; the next design starts from it.
