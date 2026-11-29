// The window's measures, in the app's own points (1 pt = 1 CSS px). Every number comes from the
// app's code (tabs.rs, tab_bar.rs, tab_side.rs, tab_group.rs, card.rs, bt-gpu metrics) or was
// measured on a screenshot of the running app; the comment names the constant. A design variant
// changes these before a window is made (bateri/variants/README.md); the design kit changes them live, so
// whatever draws with them reads them when it paints (bateri/kit.js).
(function () {
  const BM = (globalThis.BM = globalThis.BM || {});
    BM.K = {
    TR: 40,          // title row (macOS 26): the list starts here
    PAD: 6,          // LIST_PAD
    GROUP_HEAD: 24,  // HEADER_HEIGHT: a group's header; a pane's header is HEAD, below
    GG: 10,          // GROUP_GAP
    GAP: 2,          // GAP
    ROW: 30,         // TAB_HEIGHT
    AROW: 44,        // AGENT_ROW: a line in Activity, its name and its status
    PLACE_ROW: 16,   // PLACE_ROW: a detail's line under a row, where the program stands
    ASK_ROW: 15,     // ASK_ROW: a line of what a program asks; it takes ASK_LINES (2) at the most
    HEAD: 34,        // card::HEAD_PT: a pane's header
    // the handle (tab_head HANDLE_*): under the pointer on a pane's name a pill comes round the mark and the
    // title and the mark turns into the carry's glyph; the pill 4.5 from the card's side and top, its corner
    // the card's less that (Pill::of)
    HANDLE_SECS: 240, HANDLE_TALL: 24, HANDLE_PAD: 3.5, HANDLE_END: 6, HANDLE_FILL: 0.07,
    HANDLE_SWELL: 0.96, HANDLE_GROW: 0.82,
    EDGE: 8,         // EDGE
    FADE: 28,        // FADE
    LEAD: 6.5,       // ROW_LEAD
    TW: 22, TH: 18,  // TILE_WIDTH, TILE_HEIGHT
    INDICATOR: 12,   // INDICATOR_SIDE: the small indicator, where tab icons are off
    GAP_ICON: 6,     // ICON_GAP
    END: 8,          // ROW_END
    CROWD: 30,       // ROW_CROWDED
    BTN: 28,         // BUTTON
    BGAP: 4,         // BUTTON_GAP
    LIGHTS_END: 72,  // the zoom button's right edge (measured: centres 19, 42, 65; 14 pt)
    LIGHTS_GAP: 12,  // LIGHTS_GAP
    CORNER: 20.5,    // card::window_corner_pt on macOS 26
    RADIUS: 7,       // BUTTON_RADIUS
    // A tab's face, a row of the column and a chip of the title row alike (ROW_RADIUS), and its tile with the
    // cards of its deck (TILE_ROUND), on one curve (CORNER_SHAPE). CSS corner-shape; superellipse(1) is round.
    ROW_RADIUS: 14, TILE_RADIUS: 6, CORNER_SHAPE: 1.5,
    TITLE: 12.5,     // a row's title, pt
    TITLE_ON: 600, TITLE_OFF: 500, // its weight on the selected row and on the others
    SIDE: 200,       // SIDE_WIDTH
    SIDE_MIN: 184,   // SIDE_MIN: lights + sidebar button + Show Activity + New Tab need this much
    SIDE_MAX: 400,   // SIDE_MAX
    // The bar's symbols (SIDEBAR_SIDE, ACTIVITY_SIDE, NEW_TAB_REACH, GLYPH_LINE, NEW_TAB_LINE): a size is the side
    // of the glyph's 12-unit square, a line its stroke, whatever the size.
    HEAD_SIDEBAR: 16.5, HEAD_EYE: 17, HEAD_PLUS: 12.5, HEAD_LINE: 1.25, HEAD_PLUS_LINE: 1.4,
    // The server's mark (icons.js) on a tile: its side and its stroke, in pt.
    SERVER_SIZE: 12, SERVER_LINE: 1,
    // A card's shadow: scales the offset and the blur of theme.js's FOOTING.
    FOOT_REACH: 1,
    // The line round a running tab's tile (tabs::ring_turn, tail_strength). Which of its looks is a setting (appearance.tab_running);
    // these are its measures: a turn in seconds whatever the command's age, the tail in degrees of a turn, the
    // stroke, the clear room between it and the tile, the alpha of the ring standing under it in tail_ring
    // and a breath in seconds.
    RUN_TURN: 4, RUN_TAIL: 200, RUN_WIDTH: 1.25, RUN_GAP: 1, RUN_RING: 16, RUN_BREATHE: 2.5,
  // the title row's bar (tab_position = "top"): tabs.rs, tab_bar.rs, tab_switch.rs
    MAX_W: 184, MIN_W: 120,     // MAX_WIDTH, MIN_WIDTH
    DRAG_MARGIN: 32,            // DRAG_MARGIN: kept empty left of the buttons, with EDGE beside it
    CHIP_PAD: 26,               // CHIP_PAD
    GB_LOOSE: 32, GB_MIN: 72, GB_CHROME: 44, GB_GAP: 8, // GROUP_LOOSE_WIDTH, GROUP_BUTTON_MIN, _CHROME, _GAP
    LIST_PAD: 6, LIST_ROW: 30, LIST_MIN: 252, LIST_MAX: 340, LIST_CHROME: 110, // GROUP_LIST_*, GROUP_ROW
    SEP_H: 16,                  // SEPARATOR_HEIGHT
  // the terminal's margin (bt_gpu GUTTER_PT): the grid starts this far in at the top and the
  // sides; a side at a window corner keeps max(gutter, corner − gutter) (CellMetrics::with_corners)
    GUTTER: 8
  };
  // A server's name where the window says it: the dock's folder row, Show All Tabs' machines.
  BM.remoteName = host => host;
  // The colour the dock gives a server: its mark (production, staging, development), else info.
  BM.remoteTone = mark => ({ production: BM.T.error, staging: BM.T.warning, development: BM.T.success }[mark] || BM.T.info);
  // A corner of the kit's curve on an element: a tab's face (K.ROW_RADIUS), a tile (K.TILE_RADIUS).
  BM.shape = (el, radius) => {
    el.style.borderRadius = radius + 'px';
    el.style.cornerShape = `superellipse(${BM.K.CORNER_SHAPE})`;
    return el;
  };
  // The values of the settings that name an effect (docs/SETTINGS.md, [motion]).
  BM.EFFECTS = {
    keypress: ['off', 'fade', 'rise', 'pop', 'extrude', 'heat', 'echo', 'drop', 'ink', 'squeeze'],
    erase: ['off', 'iris', 'undertow', 'echo', 'bleed', 'unravel', 'recede', 'sublime', 'shatter'],
    arrival: ['off', 'type', 'dust', 'ripple']
  };
})();
