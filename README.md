<div align="center">

<img src="frontend/src/app/icon.svg" width="72" alt="GbemiBakes" />

# GbemiBakes

**Sweetness for every celebration.** Order parfaits, cakes, pies, doughnuts and snacks in a few taps, and follow every order to your door.

![Next.js](https://img.shields.io/badge/Next.js-16-1f0104)
![Express](https://img.shields.io/badge/Express-5-1f0104)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-1f0104)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-1f0104)
![Version](https://img.shields.io/badge/version-1.0.0-e50914)

<br />

<img src="docs/screenshots/home.webp" width="860" alt="GbemiBakes home page" />

</div>

## About

GbemiBakes is the website and ordering service for a home bakery in Nigeria. Customers build their order on the site, by tapping, recording a voice note or talking to an AI assistant, and get an order number and a live tracking page. The owner sees every order on a private orders page and can get each one on her WhatsApp.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/order-treats.webp" width="200" alt="Choose treats" /><br /><sub>Choose treats</sub></td>
    <td align="center"><img src="docs/screenshots/order-date.webp" width="200" alt="Pick a day" /><br /><sub>Pick a day</sub></td>
    <td align="center"><img src="docs/screenshots/order-details.webp" width="200" alt="Note and voice note" /><br /><sub>Note and voice note</sub></td>
    <td align="center"><img src="docs/screenshots/order-confirmation.webp" width="200" alt="Order placed" /><br /><sub>Order placed</sub></td>
  </tr>
</table>

## Features

- **Build your order:** parfaits with live naira totals and the promo worked out automatically; cakes, pies, doughnuts and snacks described in the customer's own words for the owner to price.
- **Day picker with a daily limit:** full days and days off are greyed out, so the owner is never overbooked.
- **Free handwritten note:** the customer types exactly what the card should say.
- **Voice notes with speech to text:** record up to two minutes; the words appear underneath and can be corrected.
- **Order by talking:** an AI assistant asks the questions, fills in the order on screen and places it.
- **Order tracking:** a private link shows Received → Confirmed → Baking → Ready → Delivered, updating on its own.
- **Referral links:** every customer gets a share link; referred orders are flagged for their free gift.
- **Orders page for the owner:** search and filter, a two-week booking strip, status buttons, voice-note playback, one-tap WhatsApp to the customer, and shop settings.
- **WhatsApp alerts:** every new order can be sent to the owner's WhatsApp through CallMeBot or the official WhatsApp Business API, switched on by adding a key.

<table>
  <tr>
    <td><img src="docs/screenshots/admin-orders.webp" width="420" alt="Orders page" /></td>
    <td><img src="docs/screenshots/admin-order-detail.webp" width="420" alt="Order details" /></td>
    <td><img src="docs/screenshots/order-tracking.webp" width="160" alt="Tracking page" /></td>
  </tr>
</table>

## How it works

1. The customer opens **/order** (or a referral link like `/order?ref=7KQ2MA`).
2. They choose treats, pick an available day, add their details, a note and an optional voice note, then place the order.
3. The API re-prices everything from its own catalogue, checks the day still has room, and saves the order.
4. The customer gets an order number, a tracking link and their own referral link.
5. The owner sees the order on **/admin** and, when alerts are on, on her WhatsApp, then moves it through the statuses.

## Tech stack

| Layer | Technology |
| --- | --- |
| Website | Next.js 16 (App Router, Cache Components), React 19, TypeScript |
| Styling and motion | Tailwind CSS 4, CSS animations, self-hosted fonts |
| API | Express 5 on Vercel Functions, Zod validation, Helmet |
| Database | PostgreSQL (Neon) with Drizzle ORM and migrations |
| Auth | Argon2id password, signed HTTP-only session cookie |
| Voice | Groq Whisper (speech to text), Gemini Live over WebSocket (voice assistant) |
| Alerts | CallMeBot or WhatsApp Cloud API |
| Quality | Vitest, Supertest, real Postgres in tests, ESLint, Prettier, GitHub Actions, gitleaks, Dependabot |

## Project structure

```text
gbemibake/
├── frontend/                 Website (Next.js)
│   ├── src/app/              Pages: home, order, track, admin
│   ├── src/features/         home, order, tracking, admin, promo
│   ├── src/components/       Layout, motion, shared and UI parts
│   ├── src/content/          Flyer content shown on the site
│   └── src/lib/              API client and helpers
├── backend/                  API (Express)
│   ├── src/features/         catalog, orders, voice-notes, voice-call, admin, notifications, maintenance
│   ├── src/db/               Schema, client, migrations runner
│   ├── src/middleware/       Rate limits, origin check, admin guard, errors
│   ├── drizzle/              SQL migrations
│   └── tests/                API tests against a real Postgres
├── docs/screenshots/
└── .github/                  CI and Dependabot
```

## Getting started

Prerequisites: Node.js 22.

```bash
# 1. API
cd backend
npm install
cp .env.example .env              # fill in the values (see Configuration)
npm run admin:hash -- "a long orders-page password"   # paste the result into ADMIN_PASSWORD_HASH
npm run db:local                  # starts a local Postgres (leave it running)
npm run db:migrate                # in a second terminal
npm run dev                       # http://localhost:4000

# 2. Website
cd ../frontend
npm install
cp .env.example .env.local
npm run dev                       # http://localhost:3000
```

Run the checks:

```bash
cd backend && npm run lint && npm run typecheck && npm test
cd frontend && npm run lint && npm run typecheck && npm test && npm run build
```

## Build and release

Both apps deploy to Vercel from this repository, one project each:

| Project | Root directory | Notes |
| --- | --- | --- |
| Website | `frontend` | Set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SITE_URL`. |
| API | `backend` | Add a Neon database from Vercel Storage; the build runs migrations, and a daily cron cleans up old voice notes. |

Every push to `main` runs CI (format, lint, types, tests, build, dependency audit, secret scan) and Vercel redeploys both projects.

## Configuration

**API (`backend`)**

| Variable | Description | Example |
| --- | --- | --- |
| `DATABASE_URL` | Postgres connection string (added by Neon) | `postgres://…` |
| `PUBLIC_SITE_URL` | The website's address | `https://gbemibake.vercel.app` |
| `PUBLIC_API_URL` | The API's address (optional on Vercel) | `https://gbemibake-api.vercel.app` |
| `ALLOWED_ORIGINS` | Extra website addresses, comma separated | `https://www.gbemibakes.com` |
| `ADMIN_PASSWORD_HASH` | From `npm run admin:hash` | `$argon2id$v=19$…` |
| `SESSION_SECRET` | Random, 32+ characters | `openssl rand -base64 48` |
| `SIGNING_SECRET` | Random, 32+ characters | `openssl rand -base64 48` |
| `CRON_SECRET` | Random; Vercel sends it to the cleanup job | `openssl rand -hex 24` |
| `GROQ_API_KEY` | Optional: speech to text for voice notes | `gsk_…` |
| `GEMINI_API_KEY` | Optional: the AI voice assistant | from Google AI Studio |
| `GEMINI_LIVE_VOICE` | Assistant voice (female) | `Sulafat` |
| `VOICE_CALL_DAILY_LIMIT` | Most assistant calls per day | `40` |
| `CALLMEBOT_API_KEY` | Optional: WhatsApp alerts via CallMeBot | `123456` |
| `WHATSAPP_CLOUD_TOKEN`, `WHATSAPP_CLOUD_PHONE_NUMBER_ID` | Optional: official WhatsApp Business API | `EAAG…`, `1234…` |
| `WHATSAPP_ALERT_PROVIDER` | `auto`, `callmebot`, `cloud` or `off` | `auto` |
| `TURNSTILE_SECRET_KEY` | Optional: human check on the order form | `0x4AAA…` |

**Website (`frontend`)**

| Variable | Description | Example |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | The API's address | `https://gbemibake-api.vercel.app` |
| `NEXT_PUBLIC_SITE_URL` | The website's address | `https://gbemibake.vercel.app` |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Optional: pairs with `TURNSTILE_SECRET_KEY` | `0x4AAA…` |

Optional features switch themselves on when their key is present and off when it is removed; ordering never depends on them.

## For the owner

- **Your orders:** open `/admin` on the website and sign in with your password. New orders are marked **New**.
- **Moving an order along:** open it and tap Confirmed, Baking, Ready or Delivered. The customer's tracking page updates by itself.
- **Talking to a customer:** tap **WhatsApp** or **Call** on the order.
- **Busy days:** in **Settings**, set how many orders you take per day, add days off, or pause orders completely.
- **Referral gifts:** orders that came through a referral show who referred them, so you can include the free gift.

## Security

All prices, discounts and limits are worked out on the server. The API validates every input and rate-limits every public route; a database lock means two customers can't both take the last slot on a day; repeated taps never create duplicate orders. The orders page uses an Argon2id password and a strict same-site cookie, voice-note links are signed and expire with the note, and secrets live only in host settings. Strict security headers and a content security policy are set on both apps.

## License

Proprietary. All rights reserved.
