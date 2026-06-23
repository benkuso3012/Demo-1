const state = { data: null, cart: [], category: 'All', productType: 'All', route: location.pathname, session: JSON.parse(localStorage.getItem('emwaniSession') || 'null'), management: null };
const money = value => `TZS ${Number(value).toLocaleString()}`;
const api = async (path, options = {}) => {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.session?.token) headers.Authorization = `Bearer ${state.session.token}`;
  const response = await fetch(path, { ...options, headers });
  if (!response.ok) throw new Error(`Request failed: ${response.status}`);
  return response.json();
};
const app = document.querySelector('#app');
const toast = document.querySelector('#toast');
const showToast = message => { toast.textContent = message; toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 2600); };
const setCart = () => { document.querySelector('#cart-count').textContent = state.cart.reduce((sum, item) => sum + item.quantity, 0); };
const navigate = path => { history.pushState({}, '', path); state.route = path; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); };

document.addEventListener('click', event => {
  const link = event.target.closest('[data-link]');
  if (link) { event.preventDefault(); navigate(link.getAttribute('href')); document.querySelector('#nav').classList.remove('open'); }
});
document.querySelector('#hamburger').addEventListener('click', () => document.querySelector('#nav').classList.toggle('open'));
document.querySelector('#cart-button').addEventListener('click', () => showToast(state.cart.length ? `${state.cart.length} product types in your cart.` : 'Your cart is ready for Emwani favorites.'));
window.addEventListener('popstate', () => { state.route = location.pathname; render(); });

function pageShell(eyebrow, title, lead, body) {
  return `<section class="page-hero"><p class="eyebrow">${eyebrow}</p><h1>${title}</h1><p class="lead">${lead}</p></section>${body}`;
}
function heroHome() {
  const brand = state.data.brand;
  return `<section class="hero section-grid"><div><p class="eyebrow">✦ ${brand.location} • ${brand.hours}</p><h1>${brand.tagline}</h1><p class="lead">A premium digital ecosystem for coffee, dining, events, loyalty, reservations, online ordering, and community storytelling.</p><div class="hero-actions"><a class="btn primary" href="/menu" data-link>Explore Menu →</a><a class="btn ghost" href="/events" data-link>View Events</a></div><div class="stats"><span><b>4</b>Loyalty tiers</span><span><b>20+</b>Platform modules</span><span><b>07:00</b>Daily opening</span></div></div><div class="hero-card"><div class="cup">☕</div><p>Signature Reserve</p><h3>Spiced Zanzibar Latte</h3><span>Sand gold crema • cardamom • Tanzanian espresso</span></div></section>${homeHighlights()}${newsletter()}`;
}
function homeHighlights() {
  return `<section class="features"><article class="feature"><i>☕</i><h3>Signature Coffee</h3><p>Reserve espresso, brew rituals, and premium product showcases.</p></article><article class="feature"><i>🤝</i><h3>Community Impact</h3><p>Charity, wellness, founders, culture, and lifestyle programming.</p></article><article class="feature"><i>🚚</i><h3>Digital Convenience</h3><p>Order delivery or pickup, reserve tables, earn points, and track status.</p></article></section>`;
}
function aboutPage() {
  const brand = state.data.brand;
  return pageShell('About Emwani', 'Rooted in African heritage. Designed for modern hospitality.', brand.mission, `<section class="section-grid"><div class="story-panel"><h2>Mission</h2><p>${brand.mission}</p></div><div class="story-panel"><h2>Vision</h2><p>Create Tanzania's most premium café website experience: cinematic, elegant, immersive, and useful.</p></div></section><section class="section-block"><h2>Values</h2><div class="chips">${brand.values.map(value => `<span>${value}</span>`).join('')}</div></section><section class="features"><article class="feature"><h3>Team</h3><p>Baristas, hosts, chefs, event curators, and community managers aligned around excellence.</p></article><article class="feature"><h3>Community Impact</h3><p>Events, charity campaigns, cultural storytelling, and wellness mornings.</p></article><article class="feature"><h3>Sustainability</h3><p>Inventory awareness, supplier relationships, and responsible hospitality operations.</p></article></section>`);
}
function menuPage() {
  const categories = ['All', ...new Set(state.data.menu.map(item => item.category))];
  return pageShell('Menu', 'Coffee, tea, breakfast, pastries, desserts, lunch, and signature specials.', 'Search, filter, view pricing, and check real-time availability from the back-end menu API.', `<section class="section-block"><div class="toolbar"><label>🔎 <input id="menu-search" placeholder="Search menu..."></label><div>${categories.map(cat => `<button class="${cat === state.category ? 'active' : ''}" data-category="${cat}">${cat}</button>`).join('')}</div></div><div class="menu-grid" id="menu-grid"></div></section>`);
}
function renderMenuGrid(items = state.data.menu) {
  document.querySelector('#menu-grid').innerHTML = items.map(item => `<article class="menu-card"><div><span>${item.category}</span><h3>${item.name}</h3><p>${item.description}</p><small>${item.tag}</small></div><div class="price"><b>${money(item.price)}</b><em class="${item.available ? 'yes' : 'no'}">${item.available ? 'Available' : 'Unavailable'}</em></div></article>`).join('');
}
function shopPage() {
  const types = ['All', ...new Set(state.data.products.map(product => product.type))];
  return pageShell('Shop', 'Coffee beans, merchandise, mugs, gift cards, and accessories.', 'Add products to cart and prepare for coupons, checkout, and delivery tracking.', `<section class="section-block"><div class="toolbar"><label>🔎 <input id="product-search" placeholder="Search products..."></label><div>${types.map(type => `<button class="${type === state.productType ? 'active' : ''}" data-product-type="${type}">${type}</button>`).join('')}</div></div><div class="product-grid" id="product-grid"></div></section>`);
}
function renderProductGrid(items = state.data.products) {
  document.querySelector('#product-grid').innerHTML = items.map(product => `<article class="product"><div class="product-art">${product.image === 'mug' ? '☕' : product.image === 'kit' ? '⚖️' : '🎁'}</div><span>${product.type}</span><h3>${product.name}</h3><p>${money(product.price)}</p><small>${product.stock} in stock</small><button data-add-product="${product.id}">Add to cart ＋</button></article>`).join('');
}
function eventsPage() {
  return pageShell('Events', 'Fitness, networking, charity, and cultural events.', 'Register, RSVP, and preview capacity for upcoming Emwani community experiences.', `<section class="event-list section-block">${state.data.events.map(event => `<article><i>📅</i><div><span>${event.date} • ${event.time} • ${event.type}</span><h3>${event.title}</h3><p>${event.registered}/${event.capacity} registered</p></div><b>${event.price}</b><button data-rsvp="${event.id}">🎟️ RSVP</button></article>`).join('')}</section>`);
}
function galleryPage() {
  return pageShell('Gallery', 'Photo gallery, video gallery, and event highlights.', 'A visual system for cinematic photography, community moments, and premium product showcases.', `<section class="gallery">${state.data.gallery.map(item => `<div>${item}</div>`).join('')}</section>`);
}
function blogPage() {
  return pageShell('Blog', 'Coffee education, culture, community stories, events, and promotions.', 'A CMS-ready editorial hub for storytelling and brand awareness.', `<section class="blog-grid section-block">${state.data.blogs.map(post => `<article class="feature"><span>${post.category}</span><h3>${post.title}</h3><p>${post.excerpt}</p><a href="/blog/${post.id}" data-link>Read article →</a></article>`).join('')}</section>`);
}
function portalPage() {
  return pageShell('Customer Portal', 'Registration, login, loyalty points, saved orders, favorites, and subscriptions.', 'Bronze, Silver, Gold, and Platinum tiers support referrals, VIP membership, and rewards.', `<section class="section-grid"><form id="register-form"><h2>Create account</h2><input name="name" placeholder="Full name" required><input name="email" type="email" placeholder="Email" required><button class="btn primary">Register</button></form><div class="tiers">${['Bronze', 'Silver', 'Gold', 'Platinum'].map((tier, index) => `<article><i>★</i><h3>${tier}</h3><p>${['Earn points', 'Priority rewards', 'Event access', 'Concierge benefits'][index]}</p><progress value="${(index + 1) * 25}" max="100"></progress></article>`).join('')}</div></section><section class="section-block management-cta"><h2>Company management access</h2><p>Super admins, managers, and working staff can enter their company-issued authorization credentials to access the management system.</p><a class="btn primary" href="/management" data-link>Open Management Portal →</a></section>`);
}
function managementPage() {
  const auth = state.data.authorization;
  if (!state.session) {
    return pageShell('Secure Management Portal', 'Company authorization for super admins, managers, and working staff.', auth.policy, `<section class="management-layout"><form id="management-login" class="auth-card"><h2>Authorized personnel login</h2><p>Use your company email, password, role, and authorization code.</p><label>Company email<input name="email" type="email" placeholder="manager@emwani.co.tz" required></label><label>Password<input name="password" type="password" placeholder="Company password" required></label><label>Access role<select name="role" required>${auth.roles.map(role => `<option value="${role.key}">${role.label}</option>`).join('')}</select></label><label>Authorization code<input name="authorizationCode" placeholder="EMWANI-MANAGER-2026" required></label><button class="btn primary">Authenticate & Enter</button></form><div class="auth-help"><h2>Role matrix</h2>${auth.roles.map(role => `<article><span>${role.label}</span><h3>${role.access}</h3><p>${role.permissions.slice(0, 5).join(' • ')}</p><small>Demo code: ${role.code}</small></article>`).join('')}<div class="demo-box"><h3>Demo credentials</h3>${auth.demoUsers.map(user => `<p><b>${user.role}</b>: ${user.email} / ${user.password}</p>`).join('')}</div></div></section>`);
  }
  const profile = state.session.profile;
  const management = state.management;
  if (!management) return pageShell('Management System', 'Loading secure workspace…', 'Validating company session and loading role workspace.', '<section class="section-block"><div class="loader">Preparing secure workspace</div></section>');
  const allowedModules = management.modules.filter(module => profile.role === 'super_admin' || (profile.role === 'manager' && !['Roles', 'Permissions', 'Settings', 'Activity Logs'].includes(module)) || (profile.role === 'staff' && ['Orders', 'Reservations', 'Inventory', 'Customers', 'Notifications'].includes(module)));
  return pageShell('Management System', `Welcome, ${profile.name}.`, `${profile.roleLabel} • ${profile.department} • ${profile.shift}`, `<section class="management-console"><aside><div class="profile-card"><span>${profile.roleLabel}</span><h2>${profile.name}</h2><p>${profile.access}</p><button class="btn ghost" id="logout-button">Log out</button></div><h3>Permissions</h3><div class="chips vertical">${profile.permissions.map(permission => `<span>${permission}</span>`).join('')}</div></aside><div class="console-main"><div class="dash-grid">${management.metrics.map(metric => `<article><span>${metric.label}</span><b>${metric.value}</b></article>`).join('')}</div><h2>Work queues</h2><div class="queue-grid">${management.queues.map(queue => `<article><span>${queue.area}</span><b>${queue.open}</b><p>${queue.priority}</p><button>Open ${queue.area}</button></article>`).join('')}</div><h2>Authorized modules</h2><div class="chips">${allowedModules.map(module => `<span>${module}</span>`).join('')}</div><h2>Security checklist</h2><div class="security-list">${management.securityChecklist.map(item => `<p>✓ ${item}</p>`).join('')}</div><h2>Audit trail</h2><div class="audit-list">${management.audits.map(item => `<p>${item}</p>`).join('')}</div></div></section>`);
}

function adminPage() {
  const dashboard = state.data.dashboard;
  return pageShell('Admin Dashboard', 'Revenue, orders, customers, events, inventory, CMS, marketing, and analytics.', 'Role-based operational access for super admins, managers, staff, and customers.', `<section class="section-block"><div class="dash-grid">${dashboard.metrics.map(metric => `<article><span>${metric.label}</span><b>${metric.value}</b></article>`).join('')}</div><h2>Database & API Modules</h2><div class="chips">${dashboard.modules.map(module => `<span>${module}</span>`).join('')}</div></section>`);
}
function staffPage() {
  return pageShell('Staff Dashboard', 'Orders, inventory, reservations, and tasks.', 'A focused operational dashboard for daily café staff workflows.', `<section class="features"><article class="feature"><h3>Orders</h3><p>Pending, confirmed, preparing, ready, and delivered queues.</p></article><article class="feature"><h3>Inventory</h3><p>Coffee beans, ingredients, supplies, low-stock alerts, and expiry notifications.</p></article><article class="feature"><h3>Reservations</h3><p>Date, time, guest count, status, and confirmation workflow.</p></article></section>`);
}
function contactPage() {
  const brand = state.data.brand;
  return pageShell('Contact', 'Visit Emwani Café in Masaki.', 'Reach the team by contact form, WhatsApp, phone, or maps.', `<section class="section-grid"><div class="story-panel"><h2>${brand.name}</h2><p>📍 ${brand.location}</p><p>☎ ${brand.phone}</p><p>🌐 ${brand.website}</p><p>🕖 ${brand.hours}</p><a class="btn primary" href="https://wa.me/255774411090">WhatsApp</a></div><form id="contact-form"><h2>Send a message</h2><input name="name" placeholder="Name" required><input name="email" type="email" placeholder="Email" required><textarea name="message" placeholder="How can we help?" required></textarea><button class="btn primary">Submit</button></form></section>`);
}
function reservationBlock() {
  return `<section class="section-grid reservation"><div><p class="eyebrow">Reservations & Online Ordering</p><h2>Reserve tables, schedule pickup, request delivery, and track every status.</h2><div class="steps"><span>✓ Pending</span><span>✓ Confirmed</span><span>✓ Preparing</span><span>✓ Ready</span><span>✓ Delivered</span></div></div><form id="reservation-form"><input name="name" placeholder="Full name" required><input name="date" type="date" required><input name="time" type="time" required><select name="guests"><option>2</option><option>4</option><option>6</option></select><button class="btn primary">Confirm Reservation</button></form></section>`;
}
function newsletter() { return `<section class="newsletter"><h2>Join the Emwani circle.</h2><form id="newsletter-form"><input name="email" type="email" placeholder="Email address" required><button class="btn primary">Subscribe</button></form></section>`; }
function footer() { const b = state.data.brand; return `<footer><div><h2>Visit ${b.name}</h2><p>📍 ${b.location}</p><p>${b.phone} • ${b.website}</p></div><div class="footer-actions"><a class="btn primary" href="https://wa.me/255774411090">WhatsApp</a><a class="btn ghost" href="mailto:hello@emwanicoffee.co.tz">Contact Us</a></div></footer>`; }
function bindDynamicControls() {
  const menuSearch = document.querySelector('#menu-search');
  if (menuSearch) {
    const loadMenu = async () => renderMenuGrid(await api(`/api/menu?category=${encodeURIComponent(state.category)}&search=${encodeURIComponent(menuSearch.value)}`));
    menuSearch.addEventListener('input', loadMenu);
    document.querySelectorAll('[data-category]').forEach(button => button.addEventListener('click', async () => { state.category = button.dataset.category; render(); }));
    loadMenu();
  }
  const productSearch = document.querySelector('#product-search');
  if (productSearch) {
    const loadProducts = async () => renderProductGrid(await api(`/api/products?type=${encodeURIComponent(state.productType)}&search=${encodeURIComponent(productSearch.value)}`));
    productSearch.addEventListener('input', loadProducts);
    document.querySelectorAll('[data-product-type]').forEach(button => button.addEventListener('click', () => { state.productType = button.dataset.productType; render(); }));
    loadProducts();
  }
  document.querySelectorAll('[data-add-product]').forEach(button => button.addEventListener('click', async () => { const product = state.data.products.find(item => item.id === Number(button.dataset.addProduct)); const existing = state.cart.find(item => item.id === product.id); existing ? existing.quantity++ : state.cart.push({ ...product, quantity: 1 }); setCart(); showToast(`${product.name} added to cart.`); }));
  document.querySelectorAll('[data-rsvp]').forEach(button => button.addEventListener('click', async () => { await api('/api/events/rsvp', { method: 'POST', body: JSON.stringify({ eventId: Number(button.dataset.rsvp), name: 'Website Guest' }) }); showToast('RSVP received. Confirmation email workflow queued.'); }));
  const managementLogin = document.querySelector('#management-login');
  if (managementLogin) managementLogin.addEventListener('submit', async event => { event.preventDefault(); const body = Object.fromEntries(new FormData(managementLogin)); const session = await api('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }); state.session = session; localStorage.setItem('emwaniSession', JSON.stringify(session)); state.management = await api('/api/management'); showToast('Company authorization verified.'); render(); });
  const logout = document.querySelector('#logout-button');
  if (logout) logout.addEventListener('click', async () => { await api('/api/auth/logout', { method: 'POST' }); state.session = null; state.management = null; localStorage.removeItem('emwaniSession'); showToast('Signed out securely.'); render(); });
  ['reservation-form', 'newsletter-form', 'contact-form', 'register-form'].forEach(id => { const form = document.querySelector(`#${id}`); if (form) form.addEventListener('submit', async event => { event.preventDefault(); const body = Object.fromEntries(new FormData(form)); await api(`/api/${id.replace('-form', '')}`, { method: 'POST', body: JSON.stringify(body) }); form.reset(); showToast('Saved successfully by the Emwani back-end.'); }); });
}
function render() {
  if (!state.data) return;
  const path = state.route.replace(/\/$/, '') || '/';
  const pages = { '/': heroHome, '/about': aboutPage, '/menu': menuPage, '/shop': shopPage, '/events': eventsPage, '/gallery': galleryPage, '/blog': blogPage, '/portal': portalPage, '/management': managementPage, '/admin': adminPage, '/staff': staffPage, '/contact': contactPage };
  app.innerHTML = `${(pages[path] || pages['/'])()}${path === '/' ? reservationBlock() : ''}${footer()}`;
  app.focus({ preventScroll: true });
  bindDynamicControls();
}
async function init() { state.data = await api('/api/bootstrap'); if (state.session?.token) { try { state.management = await api('/api/management'); } catch { state.session = null; localStorage.removeItem('emwaniSession'); } } render(); setCart(); }
init().catch(error => { app.innerHTML = `<section class="page-hero"><h1>Emwani Café</h1><p class="lead">Unable to load the digital ecosystem.</p><pre>${error.message}</pre></section>`; });
