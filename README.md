# LTInvest — AI Investment Dashboard

[![CI](https://github.com/LeonTelemaqueDisplays/LeonTelemaqueDisplays-LTInvest/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/LeonTelemaqueDisplays/LeonTelemaqueDisplays-LTInvest/actions/workflows/ci.yml)
![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Next.js](https://img.shields.io/badge/Next.js-15-black)
![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748)
![ApexCharts](https://img.shields.io/badge/ApexCharts-React-1f2937)

Hi everyone this app is my first project using Java and Next.js

LTInvest is a Next.js + TypeScript investment dashboard that combines real market data (Alpha Vantage) with an AI assistant. It features portfolio analytics, charts with ApexCharts, a searchable stocks page, a bank-style account ledger with CSV export, and light/dark themes.

> Disclaimer: This app is for educational and demonstration purposes only. It is not financial advice.

## Features

- Real data integrations
  - Alpha Vantage: symbol search, overview, global quote, daily/monthly series
  - Optional OpenAI assistant (chat) with robust fallback
- Rich UI/UX
  - Combined portfolio growth + AI projection chart
  - Best Performers card with tickers and logos
  - Performance bar (monthly returns), trending strip, searchable stocks with sparkline
  - Portfolio page with allocation donut and computed holdings
  - Bank-style Account Ledger: opening balance, running balance, inline add/edit/delete, search, filters (30/90/all), CSV export
  - Global floating AI assistant (draggable), light/dark theme toggle
- API routes (Next.js)
  - /api/stock, /api/search, /api/history, /api/projection, /api/trending, /api/transactions, /api/chat, /api/health

## Quick start

1. Clone and install

```bash
npm install
```

2. Copy env and fill keys

```bash
cp .env.example .env.local
# Add your ALPHA_VANTAGE_API_KEY
# Optionally add OPENAI_API_KEY for the assistant
# Optional (for local durable transactions): keep DATABASE_URL as SQLite
# DATABASE_URL="file:./prisma/dev.db"
```

3. Dev server

```bash
npm run dev
```

4. Production build

```bash
npm run build
npm start
```

- Local: http://localhost:3000
- LAN: shown in the terminal

### Can anyone clone this from GitHub and run it?

Yes. Requirements:
- Node.js 18+ (or 20+ recommended)
- One API key: `ALPHA_VANTAGE_API_KEY`

Steps (1–3 above):
- `npm install`
- Copy `.env.example` to `.env.local` and set `ALPHA_VANTAGE_API_KEY`
- `npm run dev` (or `npm run build && npm start`)

Notes:
- Stocks/trending pages require the Alpha Vantage key. Without it, those features won’t load.
- Transactions use Prisma. For deployment we recommend Postgres. Locally you can either:
  - Use a local/remote Postgres and set `DATABASE_URL`, then provision the schema with `npx prisma db push`, or
  - Skip the DB entirely; the app will fall back to an ephemeral `/tmp` store for `/api/transactions` (demo-only, not durable).

To provision a local Postgres DB:

```bash
export DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DB?schema=public"
npx prisma db push
```

## Run modes

- Demo (zero-setup):
  - Don’t set `DATABASE_URL`. The app will use a safe ephemeral `/tmp` fallback for `/api/transactions` so you can click around without a DB. Not durable.
- Dev (Docker Postgres):
  - Start DB: `docker compose up -d`
  - Set `DATABASE_URL=postgresql://postgres:postgres@localhost:5432/lti?schema=public`
  - Provision schema: `npx prisma db push`
  - (Optional) Seed sample transactions: `npm run seed`
  - (Optional) Reset DB + seed in one shot: `npm run db:reset`
  - Run app: `npm run dev`
- Deploy (Vercel + hosted Postgres):
  - Set envs in Vercel: `ALPHA_VANTAGE_API_KEY`, optional `OPENAI_API_KEY`, and `DATABASE_URL` (Vercel Postgres/Neon)
  - First deploy schema sync: `npm run prisma:migrate`

## Health check

Use the health script to verify the API is responding:

```bash
npm run health
# or specify base URL
URL=http://127.0.0.1:3000 npm run health
# or
npm run health -- --url=http://localhost:3000
```

This pings `/api/transactions` and falls back to `/api/health`. Useful for local smoke tests or CI gates.

## Environment variables

- ALPHA_VANTAGE_API_KEY (required)
- OPENAI_API_KEY (optional, for /api/chat)

See `.env.example`.

## Tech stack

- Next.js, React, TypeScript
- ApexCharts (react-apexcharts)
- Alpha Vantage, OpenAI (optional)

## Caching and rate limits

Alpha Vantage has strict rate limits. The server uses a small in-memory TTL cache and basic retry/backoff to reduce call volume and smooth over transient rate limit responses.

## Screenshots

- Overview (Combined Chart, Best Performers)
- Stocks (Search, Growth, Summary)
- Portfolio (Allocation & Holdings)
- History (Account Ledger)

Add screenshots or GIFs here.

## Deployment

Deploy easily to Vercel. Ensure env vars are configured in your project settings.

### Why deploy to Vercel?

- Shareable URL so reviewers or non-developers can see the app without installing anything.
- First-class support for Next.js features (serverless/edge functions, image optimization, caching).
- CI-style deploys from GitHub with previews per PR.

Database considerations:
- Production: use Postgres (Vercel Postgres or Neon). Set `DATABASE_URL` in Vercel Project Settings.
- First deploy: use `db push` to sync the schema. Later, consider versioned migrations.

```bash
npm run prisma:migrate
```

This syncs the schema to the hosted DB. The existing code works unchanged with Postgres. If you prefer strict migrations, switch to `prisma migrate deploy` and commit SQL migrations.

## Repository metadata

- Name: LTInvest — AI Investment Dashboard
- Topics: nextjs, react, typescript, prisma, postgres, apexcharts, alpha-vantage, ai-assistant, financial-dashboard
- Primary branch: main
- CI: GitHub Actions (`.github/workflows/ci.yml`)
- Deploy target: Vercel (recommended)

## Contributing

Issues and PRs are welcome. Please open an issue to discuss significant changes first. Run the health check before pushing changes:

```bash
npm run health
```

## License

MIT © Your Name

## Roadmap / Ideas

- Risk metrics (volatility, Sharpe, max drawdown)
- Monte Carlo simulations
- Rebalancing suggestions
- Watchlist & alerts
- SQLite/Prisma for transactions persistence

## License

MIT — see LICENSE (add if needed).
