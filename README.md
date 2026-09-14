<div align="center">

# ⚡ snip.ly

### URL shortener with real-time analytics

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15+-blue.svg)](https://postgresql.org)
[![Redis](https://img.shields.io/badge/Redis-7+-red.svg)](https://redis.io)

**[Report a Bug](https://github.com/didulabhanuka/snip.ly---URL-Shortener-with-Analytics/issues) · [Request a Feature](https://github.com/didulabhanuka/snip.ly---URL-Shortener-with-Analytics/issues)**

</div>

---

## What is snip.ly?

snip.ly turns long URLs into short, trackable links. Every click is captured asynchronously — geo-located, device-parsed, and stored — without ever slowing down the redirect. The analytics dashboard gives you a real-time breakdown of who's clicking, from where, on what device, and how they found you.

Built as a portfolio project demonstrating production patterns: async job processing, Redis caching, JWT auth, role-based access control, and a clean React frontend.

---

## Features

| | Feature | Details |
|---|---|---|
| 🔗 | **Link shortening** | 6-char nanoid slug or custom alias |
| 🔒 | **Password protection** | Bcrypt-hashed gate on any link |
| ⚡ | **Fast redirects** | DB-first with Redis cache warming |
| 📊 | **Click analytics** | Country, browser, device, referrer per click |
| 📈 | **Dashboard** | Clicks over time, device split, top referrers |
| 🔑 | **Admin panel** | Platform stats, manage all users and links |
| 🛡️ | **Rate limiting** | Per-endpoint limits to prevent abuse |
| 🔐 | **JWT auth** | Stateless auth, role-based access (user / admin) |

---

## Architecture

```
┌─────────────┐     ┌──────────────────────────────────────┐
│ React + Vite│────▶│           Express API                 │
│  (Vite 5)   │     │                                       │
└─────────────┘     │  /api/auth      JWT register/login    │
                    │  /api/shorten   Create & list links   │
                    │  /api/analytics Per-link stats         │
                    │  /api/admin     Admin operations       │
                    │  /:slug         Redirect endpoint      │
                    └──────────┬───────────────┬────────────┘
                               │               │
                    ┌──────────▼───┐   ┌───────▼────────┐
                    │  PostgreSQL  │   │     Redis       │
                    │  (Prisma 7)  │   │  (slug cache)   │
                    └──────────────┘   └────────────────┘
```

### Redirect flow

```
GET /:slug
    │
    ▼
DB lookup → has password?
    │
    ├─── YES ──▶ 302 → /p/:slug (password gate page)
    │
    └─── NO ───▶ Redis hit? ──YES──▶ 302 redirect
                     │                    │
                    NO                 [async]
                     │              capture click
                     ▼            (geo + UA + referrer)
               warm Redis
                     │
                     ▼
               302 redirect
```

> The async click capture never blocks the redirect. Protected links always hit the DB so the password check cannot be bypassed via cache.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Runtime** | Node.js 18+ |
| **Framework** | Express 4 |
| **Database** | PostgreSQL 15 + Prisma ORM v7 |
| **Cache** | Redis 7 (ioredis) |
| **Auth** | JWT (jsonwebtoken) + bcryptjs |
| **Analytics** | geoip-lite · ua-parser-js |
| **Frontend** | React 18 + Vite 5 |
| **Charts** | Chart.js + react-chartjs-2 |
| **Styling** | Plain CSS with CSS variables |

---

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 15+
- Redis 7+ (optional — app runs without it, cache disabled)



---

<div align="center">
Made with ☕ by <a href="https://github.com/didulabhanuka">didulabhanuka</a>
</div>
