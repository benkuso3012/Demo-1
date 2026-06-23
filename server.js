const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const storePath = path.join(__dirname, 'data', 'store.json');
const runtime = { reservations: [], orders: [], contacts: [], newsletter: [], users: [], rsvps: [], sessions: [], audits: [] };
const contentTypes = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8' };
const readStore = () => JSON.parse(fs.readFileSync(storePath, 'utf8'));
const send = (res, status, payload, type = 'application/json; charset=utf-8') => { res.writeHead(status, { 'Content-Type': type }); res.end(type.includes('json') ? JSON.stringify(payload) : payload); };
const collectBody = request => new Promise(resolve => { let body = ''; request.on('data', chunk => { body += chunk; }); request.on('end', () => resolve(body ? JSON.parse(body) : {})); });
function filterList(list, query, keys, exactKey, exactValue) {
  const search = String(query.search || '').toLowerCase();
  return list.filter(item => (!exactValue || exactValue === 'All' || item[exactKey] === exactValue) && (!search || keys.some(key => String(item[key]).toLowerCase().includes(search))));
}
function publicUser(user, role) {
  return { id: user.id, name: user.name, email: user.email, role: user.role, roleLabel: role.label, department: user.department, shift: user.shift, access: role.access, permissions: role.permissions };
}
function authorize(req, store) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const session = runtime.sessions.find(item => item.token === token && item.expiresAt > Date.now());
  if (!session) return null;
  const user = store.authorization.demoUsers.find(item => item.id === session.userId);
  const role = store.authorization.roles.find(item => item.key === user.role);
  return { session, profile: publicUser(user, role) };
}
async function handleAuth(req, res, url, store) {
  if (req.method === 'POST' && url.pathname === '/api/auth/login') {
    const body = await collectBody(req);
    const user = store.authorization.demoUsers.find(item => item.email.toLowerCase() === String(body.email || '').toLowerCase() && item.role === body.role);
    const role = store.authorization.roles.find(item => item.key === body.role);
    const valid = user && role && user.password === body.password && role.code === body.authorizationCode;
    runtime.audits.unshift(`${new Date().toISOString()} ${valid ? 'Successful' : 'Failed'} management login for ${body.email || 'unknown'} as ${body.role || 'unknown'}`);
    if (!valid) return send(res, 401, { error: 'Company authorization failed. Check email, password, role, and authorization code.' });
    const token = crypto.randomBytes(24).toString('hex');
    const session = { token, userId: user.id, role: user.role, createdAt: Date.now(), expiresAt: Date.now() + 1000 * 60 * 60 * 8 };
    runtime.sessions.push(session);
    return send(res, 200, { token, profile: publicUser(user, role), expiresAt: session.expiresAt });
  }
  if (req.method === 'POST' && url.pathname === '/api/auth/logout') {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    runtime.sessions = runtime.sessions.filter(item => item.token !== token);
    return send(res, 200, { ok: true });
  }
  if (req.method === 'GET' && url.pathname === '/api/auth/me') {
    const auth = authorize(req, store);
    if (!auth) return send(res, 401, { error: 'Not authenticated' });
    return send(res, 200, auth.profile);
  }
  return false;
}
async function handleApi(req, res, url) {
  const store = readStore();
  if (url.pathname.startsWith('/api/auth/')) {
    const handled = await handleAuth(req, res, url, store);
    if (handled !== false) return handled;
  }
  if (req.method === 'GET' && url.pathname === '/api/bootstrap') return send(res, 200, store);
  if (req.method === 'GET' && url.pathname === '/api/menu') return send(res, 200, filterList(store.menu, Object.fromEntries(url.searchParams), ['name', 'category', 'tag', 'description'], 'category', url.searchParams.get('category')));
  if (req.method === 'GET' && url.pathname === '/api/products') return send(res, 200, filterList(store.products, Object.fromEntries(url.searchParams), ['name', 'type'], 'type', url.searchParams.get('type')));
  if (req.method === 'GET' && url.pathname === '/api/events') return send(res, 200, store.events);
  if (req.method === 'GET' && url.pathname === '/api/blogs') return send(res, 200, store.blogs);
  if (req.method === 'GET' && url.pathname === '/api/dashboard') return send(res, 200, { ...store.dashboard, runtime });
  if (req.method === 'GET' && url.pathname === '/api/management') {
    const auth = authorize(req, store);
    if (!auth) return send(res, 401, { error: 'Management access requires a valid company session.' });
    return send(res, 200, { profile: auth.profile, metrics: store.dashboard.metrics, modules: store.dashboard.modules, queues: store.management.workQueues, audits: [...runtime.audits, ...store.management.auditTrail].slice(0, 12), securityChecklist: store.management.securityChecklist });
  }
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
