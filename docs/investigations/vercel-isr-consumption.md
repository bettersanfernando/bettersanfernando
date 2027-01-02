# Vercel ISR consumption investigation

**Dates:** investigation 2026-12-03 on `main` `a216d40`; Phase 1 on branch
`perf/isr-payload-phase1` (`1fb8742`). Vercel Hobby, Next.js 16.4.6, Vercel
CLI 65.9.0. Nothing deployed and no Vercel settings changed.

## Reported production usage (dashboard, supplied by the maintainer)

ISR Reads 796K / 1M · Fast Origin Transfer 6.64 GB / 10 GB · CDN Requests
262K / 1M · ISR Writes 9.1K / 200K · 99.7% of ISR read units in iad1. The
billing-period start date is not recorded here, so per-day rates below are
approximate.

## Confirmed (measured)

1. **Every civic page is an ISR Prerender, not a static file.** A local
   `vercel build` of `a216d40` emits 6,665 `.prerender-config.json` outputs
   (1,109 HTML, 1,109 RSC, 4,435 segment-prefetch, 6 metadata bodies; 6,659
   with `expiration: false`) and **zero** static HTML pages besides
   `500.html`. No supported Next.js/Vercel option was found that emits App
   Router prerenders as plain static files.
2. **Edge-cache misses are served from the durable ISR store.** Production
   probes from the sin1 edge: popular HTML returns `X-Vercel-Cache: HIT` with
   `Age` ≈ 7 days (since the last deploy). RSC, prefetch and segment
   variants return `PRERENDER` on the first request in a region, then `HIT`.
   iad1 is the function region, which is where the ISR store lives (Vercel's
   2025-01-30 changelog: the ISR cache "automatically aligns with your
   functions' region").
3. **`_rsc` is not a cache-buster.** A second request with a different
   `_rsc` value was a `HIT`.
4. **Traffic is low and spread thin.** About 3,900 requests a day across
   more than 15 edge regions (sin1 about 1,300). About 58% come from
   classified bots (OAI-SearchBot 574, facebookexternalhit 341, shapbot 241,
   meta-webindexer 156, semrush 130, Googlebot 58, Bingbot 24 in 24 h).
5. **Functions are a small share of Fast Origin Transfer.** A 30-minute
   sample showed 677 KB of function transfer (about 32 MB a day), mostly
   `force-dynamic` list pages, led by `services/[category]`.
6. **Deploys are infrequent** (3 production deploys since 2026-11-12), so
   deploy-time cache resets do not explain the volume.
7. **Payload composition** (`a216d40`, typical service page, 156 KB raw):
   the always-rendered closed mobile drawer was 56.7 KB, the page's own
   `<main>` 16.7 KB. On the homepage, 269 KB of the 401 KB inline RSC
   payload was barangay geometry passed as map props.
8. **Unknown project and office IDs rendered on demand** (`dynamicParams`
   defaulted to true; production returned an uncached `MISS` 404).
9. **Static export is not viable.** `output: 'export'` warns that rewrites,
   redirects and headers are unsupported, then fails at `/robots.txt`. It
   would also drop the `/fil` proxy, the English rewrite, the 308 aliases
   and the query-driven list pages.

## Hypotheses (not verified)

- **Which objects are read most often.** The split of ISR reads by HTML,
  RSC and segment, by path, by bot and by cache result needs Observability
  Plus, which is not available on Hobby (`payment_required`). Bots fetch only
  HTML, which suggests HTML dominates, but this is unmeasured.
- **Unit basis.** Vercel's 2025-01-30 changelog says ISR reads and writes
  are compressed, "using fewer ISR write and read units (8KB chunks)", so
  units track compressed size. The codec, level and per-read rounding are
  not documented. Unresolved discrepancy: at
  measured compressed sizes (HTML about 17–21 KB, about 3 units), 796K units
  over about 30 days implies more ISR reads a day than the about 3,900
  requests a day the metrics show. Possible causes: a different billing
  window, requests not counted by `vercel.request.count`, per-read chunk
  overhead, or reads not tied to visitor requests. Next step: compare the
  Usage dashboard's **daily** ISR read and request series for the same days.
- **Region.** Moving functions to sin1 would move the ISR store closer to
  Philippine visitors and cut their miss latency. No change to read units or
  transferred bytes is expected, and about two-thirds of requests come from
  other regions. Not changed.

## Retracted

- The earlier claim that ISR read units are based on uncompressed size was
  inferred from arithmetic and is withdrawn (see "Unit basis" above).
- The earlier hypothesis that `_rsc` query values bust the CDN cache is
  refuted (Confirmed #3).

## Phase 1 changes (`perf/isr-payload-phase1`)

1. Mobile drawer contents render after the first open and stay mounted
   (`Navbar.tsx`). The drawer shell keeps `id`, `role="dialog"`, `inert`
   and the slide transition.
2. Map geometry is served as `public/map-geometry.json`, generated on
   install, build and `data:sync` by `scripts/sync-map-geometry.ts` from the
   same schema-parsed accessors (byte-identical values). Both map wrappers
   load it in parallel with the MapLibre chunk; a failed fetch shows a
   localized status message.
3. `dynamicParams = false` on project and office detail routes. Every
   published ID is prerendered, retired project IDs 308 in `next.config.ts`,
   and `globalNotFound` serves the localized noindex 404 (verified EN/FIL).
   **Service routes are deliberately excluded:** a valid slug under the
   wrong category, and legacy one-segment slugs, must still 308 to the
   canonical service URL at runtime (`smoke-batch7-http.ts`,
   `smoke-batch4-dynamic-routes.ts`), which requires their fallback.
   `smoke-static-locales.ts` and `docs/VERCEL-DEPLOYMENT-FOOTPRINT.md` now
   encode this split.
4. Link discoverability restored for what the drawer used to provide:
   `/transparency` gains a "Public Records & Documents" catalog row (Full
   Disclosure, Official Documents); `/statistics` gains Demographics and
   Government cards (three-card themes use a 1→3 column grid); the footer's
   Public Information group gains "City Projects" so the project listing
   stays one hop from every page (`smoke-crawl-discovery.ts` requires it).
5. Localization fix found during this follow-up: the map-failure string is
   now a literal `t()` key registered for the home and projects-map bundles
   (`smoke-page-localization.ts` failed on the first Phase 1 commit).

### Measured build payloads (same machine, command and environment)

`vercel build` with `NEXT_PUBLIC_SITE_URL=https://bettersanfernando.org`,
before `a216d40` and after `f7d6f95` (final Phase 1 commit); gzip level 6,
brotli quality 5. A second, independent build of `a216d40` reproduced the
baseline byte-for-byte. Vercel's own ISR compression codec and level are not
documented, so compressed figures are indicative.

| Type (avg per entry)        | Entries | Raw KB                 | Gzip KB              | Brotli KB            |
| --------------------------- | ------: | ---------------------- | -------------------- | -------------------- |
| HTML                        |   1,109 | 163.0 → 105.6 (−35.3%) | 20.7 → 17.4 (−16.1%) | 16.9 → 14.6 (−13.2%) |
| RSC                         |   1,109 | 43.8 → 42.9 (−2.0%)    | 8.4 → 8.2 (−2.9%)    | 7.9 → 7.7 (−2.0%)    |
| Segment                     |   4,435 | 21.8 → 21.3 (−2.0%)    | 4.5 → 4.4 (−2.7%)    | 4.2 → 4.1 (−1.8%)    |
| All page entries (total MB) |   6,653 | 333.8 → 265.5 (−20.5%) | 53.5 → 48.9 (−8.6%)  | 47.2 → 44.1 (−6.5%)  |

| Page                | HTML gzip KB        | RSC gzip KB        | Segments (4) gzip KB |
| ------------------- | ------------------- | ------------------ | -------------------- |
| `/` (EN)            | 110.9 → 34.1 (−69%) | 90.3 → 16.5 (−82%) | 182.0 → 34.3 (−81%)  |
| `/fil`              | 112.6 → 35.5 (−68%) | 91.1 → 17.2 (−81%) | 183.6 → 35.9 (−80%)  |
| `/projects/map`     | 93.4 → 16.7 (−82%)  | 80.2 → 6.2 (−92%)  | 161.0 → 13.4 (−92%)  |
| `/fil/projects/map` | 99.3 → 22.5 (−77%)  | 85.8 → 11.6 (−86%) | 172.4 → 24.3 (−86%)  |
| Service detail      | 18.9 → 15.7 (−17%)  | unchanged          | unchanged            |
| Project detail      | 19.2 → 16.3 (−15%)  | unchanged          | unchanged            |
| Office detail       | 14.5 → 11.5 (−21%)  | unchanged          | unchanged            |

Runtime-render fallbacks (`expiration: 1`) fell from 6 to 2 (service detail
only). The geometry is now one static file (258 KB raw, about 72 KB gzip),
fetched only on map pages and served by the CDN outside the ISR store.

### Estimated production effect (not measured)

This is not weighted by actual request mix: the per-route and per-type
(HTML / RSC / segment) split of ISR reads is unavailable on Hobby. If HTML
dominates reads, expect roughly 10–20% fewer ISR read units and a similar cut to the ISR share of
Fast Origin Transfer, with larger savings when homepage or map pages miss.
RSC and segment reads are essentially unchanged. Function transfer from
the `force-dynamic` list pages is unaffected apart from the smaller
header. Confirm against the Usage dashboard's daily series for 7 days before
and after deploy.

## Remaining options (not in Phase 1)

- Crawler policy for SEO-tool and AI-training bots (deferred by decision).
- Converting the `force-dynamic` list pages to static output plus
  client-side filtering (higher risk).

## Internal-link depth (measured, accepted trade-off pending review)

Breadth-first crawl from `/` over server-rendered anchors only, local
production builds of `main` (`a216d40`) and this branch, 1,162 sitemap URLs.
The hidden drawer used to give every page direct links to all 51 menu
destinations, so removing it adds one hop for pages previously reached only
that way. Every sitemap URL stays linked from server HTML and listed in
`sitemap.xml`; `smoke-crawl-discovery.ts` passes.

| Family           |   n | Deeper | Avg depth main → branch |
| ---------------- | --: | -----: | ----------------------- |
| Hub/info pages   |  82 |     28 | 1.48 → 1.82             |
| Service category |  32 |     20 | 1.50 → 2.13             |
| Service detail   | 354 |    120 | 2.88 → 3.22             |
| Project detail   | 606 |    146 | 4.44 → 4.68             |
| Office detail    |  88 |      0 | 3.23 → 3.23             |

The 28 hub/info pages (14 per locale: statistics views, transparency
sub-pages, procurement listings, project methodology) moved from depth 1 to 2,
the same hub → page structure desktop navigation already had. 23 project
details that were already 6 hops deep (pagination-only) moved beyond the
crawl's depth-6 cap. No URL became unreachable from server HTML.

## Test status

All 54 smoke/check scripts were run. Pre-existing failures, identical on
unmodified `main` (`a216d40`) — not regressions:

- `project-statistics`, `project-cost-utilization` (already recorded in
  `VERCEL-DEPLOYMENT-FOOTPRINT.md`), `contracts`, `services`, and
  `batch5-routes` — expectations behind the current civic export.
- `smoke-batch7-http.ts` lines 691 and 734 expect the pre-#38 FIL homepage
  title and verbatim project titles; production `main` serves the newer
  titles. With only those two assertions neutralized in a temporary copy,
  the whole test passes against this branch.

Everything else passes, including `crawl-discovery` and the updated
`static-locales`.

## 2027-01-02 follow-up

Read from the Hobby dashboard (rolling 30 days, 2026-12-03 to 2027-01-02),
the project's ISR and Firewall pages, and local production builds.

### Measured

- ISR Reads: 687K of 1M for the team, 627,750 of them this project. Fast
  Origin Transfer: 5.88 GB of 10 GB (5.11 GB this project). ISR Writes 721.
- Most days used 9K to 37K read units. 2027-01-02 used about 92K.
- In the 12 hours to 17:33 PHT on that day, 93K units were read. The project
  and service routes show every page in both languages (850 and 376 unique
  paths).
- Four full-sitemap checks were run against production that day, each right
  after a deployment had emptied the ISR cache. They account for about 5.6K of
  11.8K requests in 24 hours, and an estimated 80K of the 93K units.
- **Unit basis (reopens the claim retracted above).** The ISR page shows the
  size range of reads by route: 13 to 25 units for services, up to 12 for
  offices and up to 37 for the homepage. Uncompressed HTML is 14 to 17 units
  for the service pages sampled, 12 for an office and 35 to 36 for the
  homepage, while gzipped it is 2 to 5. Project pages averaged about 14 units
  a read against 15 uncompressed. This suggests reads on these routes are
  metered close to uncompressed size, which conflicts with the changelog
  statement under "Unit basis". Vercel's current ISR pricing page does not
  say.
- Other large clients in 24 hours: Meta (1.2K requests, about 870 of them
  `meta-webindexer`), Microsoft (874, including bingbot and OAI-SearchBot) and
  Amazon (962).

### Change

The not-found screen was serialized into the payload of every page, because
Next.js ships the not-found boundary with each one. Its markup now lives in
`src/components/layout/NotFoundView.tsx`, a client component.

| Page (EN)      | HTML bytes        | RSC bytes         |
| -------------- | ----------------- | ----------------- |
| Home           | 284,556 → 277,273 | 132,567 → 125,995 |
| Project detail | 122,815 → 115,575 | 48,439 → 41,867   |
| Service detail | 114,853 → 107,613 | 44,686 → 38,114   |
| Office detail  | 90,496 → 83,213   | 31,806 → 25,234   |

Sizes come from local `pnpm build` output with
`NEXT_PUBLIC_SITE_URL=https://bettersanfernando.example`: the homepage and the
first English project, service and office page.

Next.js also now inlines the small `[locale]` layout segment into each page
segment. The 11.9 KB layout segment is gone, so the first prefetch in a visit
needs one request and about 6 KB less. Each page segment is about 4.8 KB
larger (project 34.6 → 39.4 KB, service 30.7 → 35.5 KB, home 115.8 →
120.6 KB), which costs more once a browser would already have held the layout,
and adds a read unit for the sampled service page and homepage. The net effect
on segment reads is not known.

Each page loads one more script (about 1 KB gzipped). Assuming the unit basis
above, HTML reads should use about 6% fewer units. The effect on production
has not been measured.

### Not changed

- Crawler rules. Blocking `meta-webindexer` would reduce traffic but removes
  the site from an AI answer index.
- Homepage markup. Its size is ordinary section markup, not a stray data blob.
