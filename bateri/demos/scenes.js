// The scenes of the playground's Events: floating cards over a tab, a server that lacks programs.
(function () {
  const BM = globalThis.BM;
  BM.demos = Object.assign(BM.demos || {}, {
    floating: [
      { title: 'htop', ic: 'monitor', x: 0.10, y: 0.10, w: 0.42, h: 0.44 },
      { title: 'npm run dev', ic: 'task', x: 0.38, y: 0.32, w: 0.46, h: 0.50 },
      { title: 'tail -f server.log', ic: 'pager', x: 0.3, y: 0.3, w: 0.4, h: 0.4, min: true }
    ],
    serverSetup: { host: 'rasp' },
    appsCard: { host: 'dev-1', user: 'you', path: '~/app', lists: { two: ['textpen', 'notes'], many: ['textpen', 'notes', 'dockerpen', 'sqlpen', 'pickpen', 'kubernetes-cluster-resource-inspector'] } }
  });
})();
