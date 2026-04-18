# H-Town Zootopia

Zoo management web app: public browsing (animals, enclosures, events, map, shops), customer accounts (tickets cart, membership, transactions), and staff tools (workers, vets, admins). **React + Vite** frontend and a **vanilla Node.js HTTP API** backed by **MySQL 8.0**.

## Features

- Responsive UI (Tailwind), zoo-themed design system (`ui_ux.md`)
- Public pages: home, visit, map, animals/enclosures/events detail, gift shops, food stands, support
- Accounts: sign-in / sign-up (customer vs worker), session cookies, role-based access
- Customers: ticket browsing/cart (localStorage), membership, purchase flows, transaction history, notifications
- Workers: assigned-enclosure context, sick-animal reports, notifications; staff nav hides visitor-only items
- Vets / admins: vet dashboard, animal health; admins embed full **AdminSection** CRUD inside Settings plus reports
- MySQL schema with triggers (enclosure occupancy), views for admin reports; seed scripts for local demos

## Tech stack

| Layer | Stack |
|--------|--------|
| Frontend | React 18, React Router 7, Vite 5, Tailwind CSS 3, Lucide React, SweetAlert2 |
| Backend | Node 20+ (`server/index.js` — no Express), `mysql2/promise`, `bcrypt`, `cors`, `dotenv` |
| Data | MySQL 8.0 (`mysql-init/01_new_schema.sql`) |
| Package manager | **[Bun](https://bun.sh)** only (`bun@1.1.0` in `package.json`) |

## Prerequisites

- [Bun](https://bun.sh) (recommended for install/scripts; Node 20+ is required by `engines` for running the API with `node`)
- MySQL 8.0 (local install or Docker via `docker-compose`)

## Getting started

### 1. Clone and install

```bash
git clone https://github.com/ayush1184/ZooTopia.git
cd ZooTopia
bun install
```

### 2. Environment

Copy `.env.example` to `.env` and set at least MySQL variables (`MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`) to match your database.

**API-relevant variables** (used by `server/index.js`; many are optional with defaults):

| Variable | Purpose |
|----------|---------|
| `MYSQL_*` | Database connection |
| `API_PORT` | API port (default `3001`) |
| `NODE_ENV` | `production` enables stricter rate limits and cookie `Secure` behavior |
| `CORS_ORIGIN` | Comma-separated allowed browser origins for credentialed API calls |
| `SESSION_SAME_SITE` | `lax` (default) or `none` when the SPA and API are on different sites |
| `RATE_LIMIT_ADMIN_ENABLED` / `RATE_LIMIT_ADMIN_DISABLED` / `RATE_LIMIT_ADMIN_MAX` | Optional admin mutation rate limiting (production) |

**Frontend:** `VITE_API_BASE_URL` is only needed for intentional cross-origin API calls. In development, Vite proxies `/api` to `http://127.0.0.1:3001`. On Vercel, `vercel.json` rewrites `/api/*` to the production API host so the bundle can stay same-origin.

### 3. Database

Start MySQL (example: Docker **MySQL only** so port 3001 stays free for a local API):

```bash
docker-compose up -d mysql
```

Schema loads from `mysql-init/` on first container init. Then seed (order matters on a fresh DB):

```bash
bun run seed-animals
bun run seed-users
bun run seed-dummy-data
```

### 4. Run locally

Use **two terminals**:

```bash
# Terminal 1 — Vite (http://localhost:5173), proxies /api → 127.0.0.1:3001
bun run dev
```

```bash
# Terminal 2 — API (default http://localhost:3001)
bun run server
```

Build and preview the static frontend:

```bash
bun run build
bun run preview
```

## Docker (full stack)

`docker-compose up` starts **MySQL**, the **API** image (`Dockerfile` — copies `server/` and runs `bun run server`), and **cloudflared** (requires `CLOUDFLARE_TUNNEL_TOKEN`). See `docs/cloudflare-tunnel.md` for tunnel notes.

## Deployment notes

- **Vercel:** `vercel.json` runs `bun install --frozen-lockfile`, `bun run build`, serves `dist/`, rewrites `/api/*` to the configured API host, and SPA-fallbacks other routes to `index.html`.
- **API:** Designed to sit behind a reverse proxy or tunnel; rate limiting and `CF-Connecting-IP` / `X-Forwarded-For` handling assume trusted local proxies when appropriate.

## Project structure

```
ZooTopia/
├── src/                      # React app
│   ├── App.jsx               # Routes
│   ├── main.jsx
│   ├── apiBase.js            # apiUrl() — same-origin /api in dev & Vercel rewrites
│   ├── ticketCart.js         # Auth storage keys, ticket cart helpers, cross-tab events
│   ├── components/           # Header, Footer, HeroBanner, ZooHoursBar, LiveDisplays,
│   │                         # PromoGrid, AdminSection, MemberPriceDisplay, …
│   ├── pages/                # Route-level pages (animals, enclosures, events, shops,
│   │                         # tickets, membership, settings, vet dashboard, admin reports, …)
│   ├── hooks/                # useStoredUser, useMembershipDiscounts
│   └── index.css
├── server/
│   ├── index.js              # HTTP server, routing, sessions, auth, admin/vet/worker APIs
│   ├── membershipDiscounts.js
│   └── seed-*.js
├── mysql-init/
│   └── 01_new_schema.sql
├── public/assets/            # Static images (e.g. hero, live display placeholders)
├── docker-compose.yml
├── Dockerfile
├── vite.config.js            # `/api` proxy → 127.0.0.1:3001; __ZTP_RELATIVE_API__ on Vercel
├── vercel.json
├── ui_ux.md                  # Design system reference
└── docs/                     # ERD, tunnel, postmortem notes
```

## Routes (frontend)

| Path | Notes |
|------|--------|
| `/`, `/signin`, `/signup` | Home marketing sections |
| `/visit`, `/maps`, `/support` | Visit info, map, support |
| `/animals`, `/animals/:id` | Animal list & detail |
| `/enclosures`, `/enclosures/:id`, `/enclosure` | Enclosures |
| `/events`, `/events/:id` | Events |
| `/tickets`, `/tickets/:id` | Tickets (customer-oriented) |
| `/membership` | Membership |
| `/giftshops`, `/giftshop`, `/foodstands`, `/foodstand` | Retail pages |
| `/transactions`, `/transaction` | Customer transactions |
| `/worker-transactions`, `/worker-transaction` | Redirects to `/settings-profile` (worker checkout history via settings / header) |
| `/vet-dashboard` | Vet (and admin) tools |
| `/admin/reports` | Admin reports |
| `/settings*` | Settings hub (profile, tickets, membership, transactions, health, notifications; admin UI for admins) |

Legacy redirects: `/donate` → `/support`, `/contact` → `/visit#contact`, `/settings-danger-zone` → `/settings-profile`.

## API overview

Single Node server: JSON responses, **HttpOnly** session cookie (`sid`, ~7 days), in-memory session store (**restart logs everyone out**). Main groups:

- `/api/admin/*` — admin CRUD, reports (requires admin session + DB check)
- `/api/vet/*` — vet/animal health (vet or admin)
- `/api/worker/*` — worker session (scoped animals for plain workers)
- Public reads: animals, enclosures, shops, products, events, etc.
- Customer: membership, transactions, `POST /api/transactions`, notifications
- `GET /api/me`, `PUT /api/me`, `DELETE /api/me` — profile / soft-delete

All DB access uses prepared statements. Date fields returned to the client should follow the server’s `YYYY-MM-DD` normalization where applicable.

## Scripts

| Script | Command |
|--------|---------|
| Dev (Vite) | `bun run dev` |
| API | `bun run server` |
| Production build | `bun run build` |
| Preview build | `bun run preview` |
| Seed DB | `bun run seed-animals`, `bun run seed-users`, `bun run seed-dummy-data` |

## Tests

There is **no automated test suite** in this repository; verify changes with `bun run build`, manual flows, and API checks against a seeded database.

## Design system

Typography and colors are documented in **`ui_ux.md`** (Oswald / Open Sans, HSL theme tokens, layout conventions).

## Contributing

Pull requests are welcome. Use **Bun** for installs and scripts. Do not add `Co-authored-by:` trailers unless the project owner asks for them.

## License

Private / proprietary (see repository owner).

## Links

- Repository: [https://github.com/ayush1184/ZooTopia](https://github.com/ayush1184/ZooTopia)

---

Additional maintainer context lives in `CLAUDE.md` / `AGENTS.md` (architecture, auth patterns, how to add routes).
