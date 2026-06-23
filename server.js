const http = require('http');
const fs = require('fs');
const path = require('path');
const storePath = path.join(__dirname, 'data', 'store.json');
const runtime = { reservations: [], orders: [], contacts: [], newsletter: [], users: [], rsvps: [] };
const contentTypes = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8' };
const readStore = () => JSON.parse(fs.readFileSync(storePath, 'utf8'));
const send = (res, status, payload, type = 'application/json; charset=utf-8') => { res.writeHead(status, { 'Content-Type': type }); res.end(type.includes('json') ? JSON.stringify(payload) : payload); };
const collectBody = request => new Promise(resolve => { let body = ''; request.on('data', chunk => { body += chunk; }); request.on('end', () => resolve(body ? JSON.parse(body) : {})); });
function filterList(list, query, keys, exactKey, exactValue) {
  const search = String(query.search || '').toLowerCase();
  return list.filter(item => (!exactValue || exactValue === 'All' || item[exactKey] === exactValue) && (!search || keys.some(key => String(item[key]).toLowerCase().includes(search))));
}
async function handleApi(req, res, url) {
  const store = readStore();
  if (req.method === 'GET' && url.pathname === '/api/bootstrap') return send(res, 200, store);
  if (req.method === 'GET' && url.pathname === '/api/menu') return send(res, 200, filterList(store.menu, Object.fromEntries(url.searchParams), ['name', 'category', 'tag', 'description'], 'category', url.searchParams.get('category')));
  if (req.method === 'GET' && url.pathname === '/api/products') return send(res, 200, filterList(store.products, Object.fromEntries(url.searchParams), ['name', 'type'], 'type', url.searchParams.get('type')));
  if (req.method === 'GET' && url.pathname === '/api/events') return send(res, 200, store.events);
  if (req.method === 'GET' && url.pathname === '/api/blogs') return send(res, 200, store.blogs);
  if (req.method === 'GET' && url.pathname === '/api/dashboard') return send(res, 200, { ...store.dashboard, runtime });
  if (req.method === 'POST') {
    const body = await collectBody(req);
    const map = { '/api/reservation': 'reservations', '/api/contact': 'contacts', '/api/newsletter': 'newsletter', '/api/register': 'users', '/api/events/rsvp': 'rsvps' };
    if (map[url.pathname]) { const record = { id: Date.now(), status: 'Pending', ...body }; runtime[map[url.pathname]].push(record); return send(res, 201, record); }
    if (url.pathname === '/api/orders') { const record = { id: Date.now(), status: 'Pending', items: body.items || [], delivery: body.delivery || 'Pickup' }; runtime.orders.push(record); return send(res, 201, record); }
  }
  send(res, 404, { error: 'API route not found' });
}
function serveStatic(req, res, url) {
  const safePath = url.pathname === '/' ? '/index.html' : url.pathname;
  const filePath = path.normalize(path.join(__dirname, safePath));
  if (!filePath.startsWith(__dirname)) return send(res, 403, 'Forbidden', 'text/plain; charset=utf-8');
  fs.readFile(filePath, (error, data) => {
    if (!error) return send(res, 200, data, contentTypes[path.extname(filePath)] || 'application/octet-stream');
    fs.readFile(path.join(__dirname, 'index.html'), (fallbackError, fallback) => fallbackError ? send(res, 404, 'Not found', 'text/plain; charset=utf-8') : send(res, 200, fallback, 'text/html; charset=utf-8'));
  });
}
const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname.startsWith('/api/')) return handleApi(req, res, url).catch(error => send(res, 500, { error: error.message }));
  serveStatic(req, res, url);
});
server.listen(process.env.PORT || 3000, () => console.log(`Emwani Café full-stack site running on http://localhost:${process.env.PORT || 3000}`));
