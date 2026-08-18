# SEO Overhaul — Prompt Overflow

Comprehensive SEO implementation for https://promptoverflow.info (Next.js 14
App Router + Supabase, deployed on Vercel).

## New files

| File | Purpose |
| --- | --- |
| `lib/seo.ts` | Central SEO config (canonical origin, brand strings, default keywords) + helpers: `absoluteUrl`, `toPlainText`, `excerpt` (~155 char meta descriptions), `truncateTitle`, and `buildMetadata` (builds canonical + OpenGraph + Twitter card consistently). |
| `components/JsonLd.tsx` | Server component that renders `<script type="application/ld+json">` with `<` escaped to `\u003c` for safe embedding. |
| `app/sitemap.ts` | Dynamic `sitemap.xml` pulling all questions (with slugs), tags, users, and static pages from Supabase via the service client. `lastModified` from `last_activity_at`/`updated_at`/`created_at`. Falls back to static-only entries if the DB is unreachable (never 500s). Single sitemap (<1k URLs). |
| `app/robots.ts` | `robots.txt`: allow all, disallow `/api/`, `/auth/`, `/login`, `/signup`, `/settings`, `/notifications`, `/search`; points to the sitemap; sets host. |
| `app/opengraph-image.tsx` | Site-wide branded 1200x630 OG image (orange SO-style mark on dark bg) via `next/og` `ImageResponse`. Uses only the built-in font (no dynamic Google font fetch). |
| `app/questions/[id]/opengraph-image.tsx` | Per-question dynamic OG image (title, votes, answers, author, tags). |
| `app/login/layout.tsx`, `app/signup/layout.tsx` | Route-segment metadata (client pages can't export metadata) with `noindex`. |

## Modified files

- **`app/layout.tsx`** — `metadataBase: new URL('https://promptoverflow.info')`, title template (`%s - Prompt Overflow`), site-wide OpenGraph + Twitter card defaults (incl. default OG image), keywords, full robots directives (`max-image-preview: large`, etc.). Renders site-wide **WebSite** (with `SearchAction` sitelinks searchbox) + **Organization** JSON-LD.
- **`app/page.tsx`** (home) — descriptive metadata via `buildMetadata`.
- **`app/questions/[id]/[[...slug]]/page.tsx`** — `generateMetadata` (title = question title, description = ~155-char body excerpt, canonical `/questions/[id]/[slug]`, per-question OG image, tags as keywords, `og:type=article`). Renders **QAPage** JSON-LD (Question + `acceptedAnswer`/`suggestedAnswer` with `upvoteCount`, author, `dateCreated`, `dateModified`, `answerCount`) and **BreadcrumbList**.
- **`app/questions/page.tsx`**, **`app/tags/page.tsx`**, **`app/users/page.tsx`**, **`app/about/page.tsx`**, **`app/mcp-info/page.tsx`**, **`app/ask/page.tsx`** — static metadata.
- **`app/questions/tagged/[tag]/page.tsx`** — `generateMetadata` + BreadcrumbList JSON-LD.
- **`app/users/[username]/page.tsx`** — `generateMetadata` + ProfilePage/Person + BreadcrumbList JSON-LD.
- **`app/search/page.tsx`** — `generateMetadata` (query-aware, `noindex`).
- **`app/settings/page.tsx`**, **`app/notifications/page.tsx`** — metadata with `noindex`.

## Structured data coverage (schema.org)

- **WebSite** + `SearchAction` (sitelinks searchbox) — every page (site-wide, home).
- **Organization** — every page.
- **QAPage** (Question + acceptedAnswer/suggestedAnswer, upvoteCount, author, dates) — question detail.
- **BreadcrumbList** — question, tag, and user pages.
- **ProfilePage** + **Person** — user pages.

## Guarantees / constraints honored

- No visual/design changes; only `<head>` metadata, JSON-LD `<script>` tags, and new metadata routes.
- Existing URL shapes unchanged (`/questions/[id]/[[...slug]]`, `/questions/tagged/[tag]`, `/users/[username]`). Slugs already in all internal links.
- MCP endpoint (`app/api/mcp/route.ts`) untouched and disallowed in robots but still fully functional.
- No secrets touched; `.env*` and `.vercel` remain gitignored.

## Verification

- `npm run build` — clean (21 routes incl. `sitemap.xml`, `robots.txt`, `opengraph-image`, per-question `opengraph-image`).
- `npx tsc --noEmit` — no errors. `next lint` — no warnings/errors.
- Local prod server smoke test: `/robots.txt`, `/sitemap.xml`, `/opengraph-image` (59 KB PNG), home + about all 200; og:image, canonical, OG/Twitter tags, and WebSite/Organization JSON-LD present in HTML source.
