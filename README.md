# Lesson Vault

A living, local-first knowledge base for dev / AI / ML lessons.

You write notes in **Obsidian**. A **Next.js companion app** reads the same
markdown vault and adds:

- 🔎 **Hybrid search** — keyword (FTS5) + semantic (sqlite-vec embeddings)
- 🤖 **AI assist** — summary, auto-tag, translate, flashcard generation
- 🗂 **Browse modes** — tag cloud, sortable database, force-directed graph
- 🧠 **Spaced repetition** — FSRS scheduler, due-card review session
- 📨 **Inbox** — auto-fetch GitHub releases / npm versions / RSS, AI flags
  outdated notes
- 🌐 **Static export** — publish a public subset to Cloudflare Pages
- 🎨 **4 themes** — editorial, swiss, brutalist, noir
- 🌏 **Multi-lang** — EN + TH with cookie switcher

## Quickstart

```bash
pnpm install
cp .env.local.example .env.local      # fill in API keys (optional)
pnpm tsx lib/db/migrate.ts            # init SQLite + run migrations
pnpm dev                              # → http://localhost:3000
```

Drop a markdown file into `vault/` and it appears in the index in under a
second. Open Obsidian on the same `vault/` folder for editing.

## Vault frontmatter

```yaml
---
title: React Server Components
tags: [react, frontend, performance]
public: true              # include in static export
review: true              # generate flashcards
sources:
  - github: vercel/next.js
  - npm: react
---
```

## Architecture

```
┌─────────────────────┐         ┌──────────────────────────────┐
│  Obsidian (editor)  │  read   │  Next.js companion (port 3k) │
│  - live preview     │ ──────► │  - reads vault/*.md          │
│  - mermaid/callout  │         │  - SQLite (FTS + sqlite-vec) │
│  - mobile read app  │         │  - AI router (Anthropic)     │
└──────────┬──────────┘         │  - FSRS spaced repetition    │
           │                    │  - source fetchers + cron    │
           ▼                    │  - public static exporter    │
    /vault/*.md (git)           └──────────────────────────────┘
                                          │
                                          ▼
                              Cloudflare Pages (public subset)
```

## Tech stack

- **Next.js 16** (App Router + Turbopack) · **React 19**
- **TypeScript strict** + **Zod** at boundaries
- **better-sqlite3** + **Drizzle ORM** + **sqlite-vec** + **FTS5**
- **unified / remark / rehype** + **shiki** (dual theme) + **mermaid**
- **chokidar** file watcher (hot reindex, ~80ms cold reindex)
- **Vercel AI SDK** + **Anthropic Claude** (Haiku for summary/tag, Sonnet
  for translate/outdated/flashcard)
- **OpenAI text-embedding-3-small** for vectors (1536 dim)
- **ts-fsrs** for spaced repetition
- **rss-parser** + GitHub Releases API + npm registry (with ETag caching)
- **Tailwind CSS 4** with token-driven theming + four hand-built themes
- **cytoscape** for graph view

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Index of all notes |
| `/[...slug]` | Note view with sidebar (backlinks + AI assist) |
| `/tags` · `/tags/[tag]` | Tag cloud + per-tag list |
| `/database` | Sortable table with frontmatter filters |
| `/graph` | Force-directed graph |
| `/review` | Spaced repetition session (due cards today) |
| `/inbox` | Outdated flags from source fetchers |
| `/admin` | AI usage + cost ledger |
| `/api/search` | Keyword / semantic / hybrid (RRF fusion) |
| `/api/ai/{summary,tag,flashcard,translate,outdated}` | Per-task endpoints |
| `/api/fetcher/run` | Manual source fetch |

## Scripts

```bash
pnpm dev                              # dev server with hot reindex
pnpm build                            # production build
pnpm tsx scripts/reindex.ts           # full reindex from vault
pnpm tsx scripts/embed-all.ts         # backfill embeddings (needs OPENAI_API_KEY)
pnpm tsx scripts/build-public.ts      # generate out-public/ static site
pnpm tsx lib/db/migrate.ts            # apply pending DB migrations
```

## Deploy the public site

```bash
pnpm tsx scripts/build-public.ts
wrangler pages deploy out-public      # or drag-drop in CF dashboard
```

The static output ships with a strict CSP (`script-src 'none'`), HSTS,
sitemap, and RSS feed. Filters notes to `public: true` only.

## Status

Built incrementally as a personal project. Everything works without API
keys; AI features degrade gracefully with clear UI hints.
