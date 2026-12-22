(function () {
  var real = window.fetch.bind(window);
  var json = function (d, s) { return Promise.resolve(new Response(JSON.stringify(d), { status: s || 200, headers: { 'Content-Type': 'application/json' } })); };
  window.fetch = function (url, opt) {
    var p = String(url).split('?')[0], get = !opt || !opt.method || opt.method === 'GET', m;
    if (p.indexOf('/api/') !== 0) return real(url, opt);
    if (get && p === '/api/content') return real('api/content.json');
    if (get && p === '/api/shop/stock') return real('api/stock.json');
    if (get && (m = /^\/api\/tickets\/([\w-]+)$/.exec(p))) return real('api/tickets-' + m[1] + '.json');
    if (get && /^\/api\/tickets\/[\w-]+\/seats$/.test(p)) return json({ taken: [] });
    if (p === '/api/fan/me') return json({ error: 'auth' }, 401);
    alert('Это копия для просмотра дизайна: вход, заказы и покупка билетов здесь не работают.');
    return json({ error: 'preview' }, 503);
  };
})();
