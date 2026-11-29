// Example variant: the side column's rows 4 pt taller and the column 24 pt wider.
// A variant runs after bateri/ and before the window is made: it changes BM.K (tokens.js), a theme
// rule (theme.js), a component's method (BM.Win.prototype, BM.Pane, BM.Palette.prototype), and
// says what it is in BM.variant.
BM.K.ROW = 32;
BM.K.SIDE = 224;
BM.variant = {
  title: 'Taller rows',
  description: 'Rows of the side column 32 pt instead of 28, the column 224 pt wide.',
  settings: { 'appearance.tab_position': 'side' }
};
