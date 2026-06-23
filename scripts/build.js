const fs = require('fs');
const http = require('http');
const { spawn } = require('child_process');
const required = ['index.html', 'src/styles.css', 'src/main.js', 'server.js', 'data/store.json'];
const missing = required.filter(file => !fs.existsSync(file));
if (missing.length) throw new Error(`Missing required files: ${missing.join(', ')}`);
const store = JSON.parse(fs.readFileSync('data/store.json', 'utf8'));
for (const key of ['brand', 'menu', 'products', 'events', 'blogs', 'gallery', 'dashboard', 'authorization', 'management']) {
  if (!store[key]) throw new Error(`Missing data key: ${key}`);
}
const html = fs.readFileSync('index.html', 'utf8');
for (const token of ['/src/styles.css', '/src/main.js', 'id="app"']) {
  if (!html.includes(token)) throw new Error(`index.html does not include ${token}`);
}
console.log('Static asset and data validation passed.');
if (process.argv.includes('--smoke')) {
  const port = 4317;
  const child = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: String(port) }, stdio: ['ignore', 'ignore', 'inherit'] });
  const request = path => new Promise((resolve, reject) => {
    http.get(`http://127.0.0.1:${port}${path}`, response => {
      let body = '';
      response.on('data', chunk => { body += chunk; });
      response.on('end', () => response.statusCode < 400 ? resolve({ response, body }) : reject(new Error(`${path} returned ${response.statusCode}`)));
    }).on('error', reject);
  });
  setTimeout(async () => {
    try {
      const bootstrap = await request('/api/bootstrap');
      const menu = await request('/api/menu?category=Coffee&search=latte');
      const home = await request('/management');
      const login = await new Promise((resolve, reject) => {
        const payload = JSON.stringify({ email: 'manager@emwani.co.tz', password: 'Emwani#Manager2026', role: 'manager', authorizationCode: 'EMWANI-MANAGER-2026' });
        const req = http.request({ hostname: '127.0.0.1', port, path: '/api/auth/login', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } }, response => {
          let body = '';
          response.on('data', chunk => { body += chunk; });
          response.on('end', () => response.statusCode < 400 ? resolve({ response, body }) : reject(new Error(`/api/auth/login returned ${response.statusCode}`)));
        });
        req.on('error', reject);
        req.write(payload);
        req.end();
      });
      const token = JSON.parse(login.body).token;
      const management = await new Promise((resolve, reject) => {
        http.get({ hostname: '127.0.0.1', port, path: '/api/management', headers: { Authorization: `Bearer ${token}` } }, response => {
          let body = '';
          response.on('data', chunk => { body += chunk; });
          response.on('end', () => response.statusCode < 400 ? resolve({ response, body }) : reject(new Error(`/api/management returned ${response.statusCode}`)));
        }).on('error', reject);
      });
      if (!JSON.parse(bootstrap.body).brand || !JSON.parse(menu.body).length || !home.body.includes('id="app"') || !JSON.parse(management.body).profile) throw new Error('Smoke test assertions failed');
      console.log('Back-end API, authorization, management, and SPA route smoke tests passed.');
      child.kill();
    } catch (error) {
      child.kill();
      console.error(error.message);
      process.exitCode = 1;
    }
  }, 500);
}
