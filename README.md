# OSINT Monitor

Self-hostable open-source-intelligence monitoring pipeline — aggregates 100+ public sources, deduplicates them into a unified event stream, and generates AI-synthesized situation reports.

## Overview

OSINT Monitor ingests global open-source signals (news wires, government feeds, seismic and natural-event APIs, social media), normalizes everything into a single event schema, removes duplicates, classifies events by category and threat tier, and produces intelligence reports (situation reports, daily briefs, regional analyses) in Markdown, HTML, or PDF. It runs as a set of CLI commands, a local server, or serverless functions with a scheduled daily brief — no external infrastructure required beyond the free-tier API keys you choose to configure.

## Data sources

- **RSS** — ~100 curated feeds, tiered by reliability (Tier 1 wire services and primary/government sources down to Tier 4 aggregators), organized across 6 regions and 12+ categories (`src/config/feeds.ts`).
- **GDELT** — global event database.
- **USGS** — earthquake feed.
- **NASA EONET** — natural events (fires, storms, volcanoes).
- **Ground News** — cross-spectrum news aggregation.
- **X/Twitter** — a curated OSINT account watchlist fetched through a configurable pool of RSS proxies (self-hosted XRSS/RSSHub preferred, public Nitter/RSS-Bridge instances as fallback), so no paid API is required.

Each source runs behind a shared adapter interface with retries, timeouts, and a circuit breaker, so one failing source never stalls an ingestion cycle.

## Pipeline

```
Ingestion → Normalization → Deduplication → Storage → AI Synthesis → Reporting
```

- **Normalization** — every adapter emits the same `NormalizedEvent` shape (source tier, category, region, threat level).
- **Deduplication** — URL, title, and fuzzy matching (`src/processing/deduplicator.ts`).
- **Storage** — in-memory event store (ephemeral by design; each run re-ingests).
- **AI synthesis** — pluggable provider chain: Groq (Llama 3.3 70B) primary, OpenRouter fallback, and a rule-based synthesizer when no API key is configured, so reports always generate.
- **Reporting** — sitreps, daily briefs, and regional analyses rendered to Markdown, interactive HTML, or PDF (headless Chromium via `puppeteer-core` + `@sparticuz/chromium`).

## Tech stack

TypeScript (ESM) on Node.js 20, zod schemas, pino logging, rss-parser, Vite + Vitest for build/tests. Serverless handlers in `api/` are Vercel-compatible (`vercel.json` includes a daily-brief cron at 06:00 UTC); a static landing page (`index.html`) documents the endpoints.

## Setup

```bash
git clone <this-repo> && cd osint-monitor
npm install
cp .env.example .env.local     # add keys — all optional; see below
npm run ingest                 # run one ingestion cycle, prints per-source results
npm run report                 # generate a report from ingested events
npm run typecheck && npm test  # verify
```

Configuration (all optional, free tiers available): `GROQ_API_KEY` / `OPENROUTER_API_KEY` for AI synthesis, `UPSTASH_REDIS_REST_URL`/`_TOKEN` for caching, `ACLED_API_KEY` + `ACLED_EMAIL`, `NASA_FIRMS_API_KEY`, and `XRSS_BASE_URL` / `RSSHUB_BASE_URL` if you self-host an X/Twitter RSS proxy. With nothing configured, the ingest still works on keyless sources and reports fall back to the rule-based synthesizer.

Deploy to Vercel (or any Node host) as-is: `api/ingest.ts`, `api/report.ts`, `api/health.ts`, and the cron endpoints under `api/cron/` are self-contained functions.

## Repository layout

```
api/            # serverless handlers: ingest, report, health + cron (daily brief, hourly ingest)
scripts/        # CLI entrypoints: ingest.ts, generate-report.ts
src/
  config/       # feed list, X account watchlist, RSS proxy pool
  ingestion/    # per-source adapters + shared base adapter
  processing/   # deduplicator
  ai/           # provider chain (Groq / OpenRouter / rule-based) + prompts
  reports/      # report generator + PDF formatter
  storage/      # in-memory event store
  types/        # event / source / report schemas
  utils/        # circuit breaker, retry, hash, logger
index.html      # landing page listing the API endpoints
```

## Status

Early-stage but functional (v0.1.0, MIT license): the full ingest → dedup → synthesize → report loop works locally and on Vercel. Storage is in-memory only — persistence, historical querying, and a richer UI are natural next steps for anyone building on it.
