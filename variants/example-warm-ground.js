// Example variant: the card ground leans toward the cursor's warm tone instead of the plain step —
// a colour rule changed for every theme, the rest of the theme as it is.
(function () {
  const vars = BM.theme.vars;
  BM.theme.vars = function (t) {
    const v = vars(t);
    v.ground = BM.theme.toward(t.derived.ground, t.cursor, t.dark ? 14 : 10);
    return v;
  };
})();
BM.variant = {
  title: 'Warm ground',
  description: 'The ground round the cards a step toward the cursor colour.',
  settings: { 'appearance.split_style': 'cards' }
};
