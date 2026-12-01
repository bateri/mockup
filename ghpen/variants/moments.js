// What only the stage needs of ghpen's moments: the moments of the design sets that no picture of ghpen/docs is named for (the writes
// and New issue; review in the diff, the panel and the form), and the names the moments had in those sets, which `&gp=` takes still:
//   stage.html?pen=ghpen&gp=rv-thread   is   stage.html?pen=ghpen&moment=diff-thread
// pencere/stage-pen.js adds MOMENTS to the pen's own when it opens ghpen; a site never loads this file.
const WIDE = [1280, 800];

export const MOMENTS = {
  'issues-open': { size: WIDE, state: { list: 'issues', at: 'acme/api#224', panel: 'issue', groups: 'open' } },
  'issue-closed': { size: WIDE, state: { list: 'issues', at: 'acme/web#143', panel: 'issue', groups: 'closed', closed: ['acme/api#224'], toast: ['pass', 'Closed #224 as not planned'] } },
  'issue-reopen': { size: WIDE, state: { list: 'issues', at: 'acme/api#224', panel: 'issue', groups: 'closed', closed: ['acme/api#224'], unfold: true, scroll: '@description' } },
  'pr-ready': { size: WIDE, state: { list: 'mine', at: 'acme/api#227', panel: 'pr' } },
  'inbox-done': { size: WIDE, state: { list: 'inbox', at: 'acme/api#212', rowMenu: 'acme/api#212' } },
  'keys-end': { size: WIDE, state: { list: 'mine', at: 'acme/api#231', panel: 'pr', keys: true, keysEnd: true } },
  'rv-today': { size: WIDE, state: { list: 'reviews', at: 'acme/api#235', diff: 1 } },
  'rv-panel': { size: WIDE, state: { list: 'reviews', at: 'acme/api#235', panel: 'pr', scroll: '@review', pending: 2 } },
  'rv-form': { size: WIDE, state: { list: 'reviews', at: 'acme/api#235', panel: 'review', pending: 2, verdict: 'Request changes', formText: 'Two things inline: the cursor when a client goes away, and which flush comes first.' } },
  'rv-own': { size: WIDE, state: { list: 'mine', at: 'acme/api#231', panel: 'review', own: true, verdict: 'Comment', pending: 1, formText: 'Answered both. The window resets on the minute now.' } },
};

export const ALIASES = {
  'mid-prs-list': 'mid-prs',
  'prs': 'pull-panel',
  'rv-panel-talk': 'conversation',
  'mid-prs': 'mid-pr',
  'rv-thread': 'diff-thread',
  'rv-reply': 'diff-reply',
  'rv-comment': 'diff-comment',
  'rv-split': 'diff-split',
  'rv-new-file': 'diff-new-file',
  'rv-narrow': 'narrow-diff',
  'own': 'own-panel',
  'reviews': 'reviews-panel',
  'issues': 'issue-panel',
  'more': 'more-card',
  'pr-merge': 'merge-dialog',
  'pr-draft': 'draft-panel',
  'work': 'work-form',
};
