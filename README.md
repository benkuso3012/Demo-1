# Emwani Café Premium Digital Ecosystem

A dynamic full-stack website for Emwani Café in Masaki, Dar es Salaam. The project uses a dependency-free Node.js back end with JSON data APIs and a front-end single-page application that renders all public, customer, admin, and staff pages dynamically.

## Quick start

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

## Scripts

```bash
npm run build   # validate required files, data, and HTML wiring
npm test        # run build validation plus API/SPA smoke tests
npm start       # run the Node.js back end and static front end
```

## Pages included

- `/` premium homepage with hero, highlights, reservation, and newsletter sections
- `/about` company story, mission, vision, values, team, community, and sustainability
- `/menu` dynamic menu with search, filters, pricing, and availability from `/api/menu`
- `/shop` dynamic products with search, filters, stock, cart interactions, and checkout-ready data
- `/events` event calendar with RSVP posting to `/api/events/rsvp`
- `/gallery` photo, video, and event highlight gallery
- `/blog` CMS-ready content categories and article cards
- `/contact` contact form, WhatsApp, location, phone, website, and opening hours
- `/portal` customer registration and loyalty tiers
- `/admin` dashboard metrics plus database/API modules
- `/staff` staff dashboard for orders, inventory, reservations, and tasks

## Back-end API modules

- `GET /api/bootstrap` returns all front-end bootstrap content
- `GET /api/menu?category=&search=` returns filtered menu items
- `GET /api/products?type=&search=` returns filtered shop products
- `GET /api/events` returns event calendar data
- `GET /api/blogs` returns CMS blog previews
- `GET /api/dashboard` returns metrics, modules, and runtime submissions
- `POST /api/reservation` stores reservation requests in memory
- `POST /api/orders` stores order requests in memory
- `POST /api/contact` stores contact form messages in memory
- `POST /api/newsletter` stores newsletter signups in memory
- `POST /api/register` stores customer portal registrations in memory
- `POST /api/events/rsvp` stores event RSVPs in memory

## Data model

The canonical seed data lives in `data/store.json` and covers brand settings, menu items, shop products, events, blogs, gallery items, dashboard metrics, and database/API modules. Runtime form submissions are kept in memory by `server.js` for prototype simplicity.
