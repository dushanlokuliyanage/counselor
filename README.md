# Serene Horizon Counseling

A full-stack counseling & therapy practice web application with a live-customizable public website, direct WhatsApp & email inquiries, and a protected counselor admin dashboard - built with **Next.js 15**, **Hono**, **Neon PostgreSQL**, **Drizzle ORM**, and **Cloudflare Workers**.

---

## Features

### Public Practice Website
- **Editorial Landing Page (`/`)** — Warm hero, counselor introduction, full-width *Areas of focus* showcase, treatment overview, expertise grid, counseling space gallery, and FAQ accordion.
- **About Counselor (`/about`)** — Counselor story, licensure & qualifications, therapeutic modalities (`CBT`, `EFT`, `ACT`, `Mindfulness`), and care approach.
- **Services & Fees (`/services`)** — Live database-driven services with durations, pricing, and In-Person / Telehealth availability.
- **Confidential Contact (`/contact`)** — Direct **Chat on WhatsApp** button (`wa.me`) plus a Zod-validated inquiry form backed by Resend email notifications.
- **SEO & Polish** — Dynamic `robots.ts`, `sitemap.ts`, custom `not-found.tsx`, vector `icon.svg`, and mobile-first responsive design.

### Integrated Admin Dashboard (`/admin`)
- **Overview (`/admin`)** — Today's schedule, pending approvals count, and unread inquiries summary.
- **Site & Style Settings (`/admin/settings`)** — Live editor for brand colors, heading fonts, button fill & corners, hero/bio text, contact info, and homepage section toggles.
- **Services (`/admin/services`)** — Create, edit, toggle active status, and configure In-Person / Telehealth formats.
- **Inquiries (`/admin/inquiries`)** — Read client messages and mark as read/unread.
- **Appointments & Availability (`/admin/appointments`, `/admin/availability`)** — Manage weekly office hours, telehealth meeting links, private counselor notes, and RFC 5545 `.ics` calendar invites via Resend.

### Security & API Architecture
- **End-to-End Type-Safe Hono API (`/api/[[...route]]`)** — Powered by `hono` + `@hono/zod-validator` + `hc<AppType>`.
- **Auth** — `jose` HS256 JWT stored in HTTP-only cookies, `bcryptjs` password hashing, Next.js middleware guard on `/admin/*` and `/api/admin/*`.
- **Rate Limiting & Hardening** — Sliding-window rate limits per IP & login email, `64 KB` body limit, CSRF `Origin` checks, `timingSafeEqual` cron verification, CSP, HSTS, `X-Frame-Options: DENY`, and `no-store` admin caching.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Framework** | Next.js 15 (App Router), React 19, TypeScript |
| **Styling** | Tailwind CSS v4, Lucide Icons |
| **Backend API** | Hono (`hono/vercel`), Zod (`@hono/zod-validator`), Hono RPC |
| **Database** | Neon Serverless PostgreSQL (`@neondatabase/serverless`) + Drizzle ORM |
| **Email & Calendar** | Resend SDK + RFC 5545 `.ics` generator |
| **Auth** | `jose` (JWT cookies) + `bcryptjs` |
| **Deployment** | Cloudflare Workers via `@opennextjs/cloudflare` & Wrangler |

---

## Project Structure

```text
├── src/
│   ├── app/
│   │   ├── (public)/            # Public pages: /, /about, /services, /contact
│   │   ├── admin/               # Protected /admin/* dashboard & /admin/login
│   │   ├── api/[[...route]]/    # Hono API mount
│   │   ├── icon.svg             # App favicon
│   │   ├── not-found.tsx        # Custom 404 page
│   │   ├── robots.ts            # Search crawler rules
│   │   └── sitemap.ts           # Dynamic XML sitemap
│   ├── components/
│   │   ├── admin/               # Admin sidebar, settings, inquiries, services, appointments
│   │   └── public/              # Navbar, footer, contact form, FAQ, illustrations
│   ├── db/                      # Drizzle schema, Neon client, idempotent seed script
│   ├── lib/                     # Auth, config, email, .ics, rate limiter, RPC, site settings
│   ├── server/api.ts            # Hono router & AppType export
│   └── middleware.ts            # JWT cookie route guard
├── public/images/               # Static editorial photography
├── drizzle.config.ts
├── open-next.config.ts
├── wrangler.jsonc
└── .env.example
```

---

## Local Development

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your Neon, Resend, and admin credentials:
```bash
cp .env.example .env
```

### 3. Push Database Schema & Seed Data
```bash
npm run db:push
npm run db:seed
```

### 4. Start the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) for the public site and [http://localhost:3000/admin/login](http://localhost:3000/admin/login) for the admin dashboard.

---

## Deploying to Cloudflare Workers

1. **Authenticate Wrangler (one time):**
   ```bash
   npx wrangler login
   ```
2. **Build & deploy:**
   ```bash
   npm run cf:deploy
   ```
3. **Upload environment secrets:**
   ```bash
   npx wrangler secret bulk .env
   npx wrangler secret put NEXT_PUBLIC_APP_URL
   ```
   *(Enter your live `https://...workers.dev` or custom domain URL when prompted for `NEXT_PUBLIC_APP_URL`.)*

---

## Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build Next.js production bundle |
| `npm run start` | Run Next.js production server |
| `npm run typecheck` | Run `tsc --noEmit` type check |
| `npm run lint` | Run Next.js ESLint |
| `npm run db:generate` | Generate Drizzle SQL migrations |
| `npm run db:push` | Push Drizzle schema to Neon PostgreSQL |
| `npm run db:seed` | Seed default admin user, services, and availability |
| `npm run cf:build` | Build Cloudflare Worker bundle via OpenNext |
| `npm run cf:preview` | Preview Cloudflare Worker locally |
| `npm run cf:deploy` | Build and deploy to Cloudflare Workers |
| `npm run cf:typegen` | Generate Cloudflare Worker environment types |

---

## License

Private practice application. All rights reserved.
