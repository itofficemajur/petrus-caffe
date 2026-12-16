# Outgoing transfer reduction

Measured on 2026-12-16 against baseline commit `8151be7` with local production builds.

## Data boundaries and consumers

| Previous consumer                                    | Final data source                                                                                                         |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Food drawer and menu sidebar (`MenuNavigation`)      | `MenuNavigationProvider`: current-language category IDs, titles, slugs, hierarchy and accordion behavior                  |
| `LanguageSwitcher`                                   | Compact category/product path translation index; retains equivalent deep links without foreign titles or business content |
| `MenuView`                                           | Server Component rendered by the menu entry route using the validated server-only menu graph                              |
| `CatalogImagePreloader` (`useMenu` and `BarContext`) | Removed; no replacement browser catalog fetch or background queue                                                         |
| Bar page                                             | `getBar()` in its Server Component; no shared Bar provider                                                                |

The shared layout calls `getMenuNavigation(locale)`. This reuses the existing validated
`getMenu()` Delivery loader on the server to build the projection; it does not ship that
complete graph to the browser. The layout no longer requests Bar. Menu validation, route
content, metadata and projection share React request memoization. The existing one-hour
production cache policy and stage/preview bypass policy are unchanged. Sitemap still
loads both sources for its original URL/image entries. No CMS content or model was changed.

Before the change, the direct homepage RSC response contained 601 serialized description
objects, 129 product-kind records and 88 Contentful image URL references. After the change
all three counts are zero. The remaining `price` translation label is UI copy, not a
catalog price. Full content is not moved into an automatic client request.

## Response sizes

Actual gzip response body bytes received over HTTP, not a recompression estimate. HTML
includes embedded Flight/RSC data. The separate RSC response is diagnostic and must not
be added again to the initial HTML transfer.

| Route                  | HTML before (B) | HTML after (B) | Reduction | RSC before (B) | RSC after (B) |
| ---------------------- | --------------: | -------------: | --------: | -------------: | ------------: |
| `/sr`                  |         115,482 |         40,925 |     64.6% |         97,773 |        24,975 |
| `/sr/jelovnik/dorucak` |         119,907 |         45,640 |     61.9% |        102,630 |        30,274 |
| `/sr/bar`              |         163,409 |         89,253 |     45.4% |        155,362 |        82,528 |
| `/sr/galerija`         |         112,345 |         37,949 |     66.2% |         94,887 |        22,081 |

## Clean homepage sessions

| Run | Transfer before (B) | Transfer after (B) | Requests before / after | Image requests before / after |
| --- | ------------------: | -----------------: | ----------------------: | ----------------------------: |
| 1   |           6,351,055 |          1,290,865 |                162 / 38 |                      139 / 15 |
| 2   |           6,350,969 |          1,290,865 |                162 / 38 |                      139 / 15 |

The mean homepage transfer fell from 6,351,012 B to 1,290,865 B (79.7%).

Both after sessions contain zero Contentful photo requests and zero image requests to
`/images/bar/`, `/images/gallery/`, `/images/contact/` or `/images/breakfast/`. Photographs
from `/images/home/` that are actually part of the homepage remain eligible for loading.
A desktop browser regression test checks the same absence for 15 seconds without input.

## Loading behavior

- The active route retains preload/high priority for its existing hero/LCP candidate.
- Menu photos retain high priority for the first featured photo, while later photos use native lazy loading.
- Bar drink/group photos, feature slides and reservation banners use lazy loading with responsive `sizes`.
- Gallery retains nine initial eager thumbnails and its existing scroll/focus loading for later rows.
- Menu lightbox warming remains tied to pointer/focus intent on the actual visible route.
- Slideshow timing, focus/hover pause, reduced motion, layout, content and local asset order remain unchanged.

## Reproduction and limits

Use Node 26.15.0, the same published CMS data and environment variables, and
`NEXT_PUBLIC_SITE_URL=https://www.petruscaffe.com` for the existing canonical tests.

```sh
npm run build
npm run start -- --hostname localhost --port 3103
node scripts/profile-transfer.mjs /tmp/petrus-transfer-before.json
# Run the same command against the changed production build:
node scripts/profile-transfer.mjs /tmp/petrus-transfer-after.json
```

The script uses installed Google Chrome, two new contexts per build, 390 × 844 viewport,
device scale 2, mobile/touch mode, disabled browser cache and no user interaction. It
waits exactly 15 seconds after the load event in both cases. No network or CPU throttling
is applied. The four gzip HTML/RSC requests run first; the browser totals then come from
`Network.loadingFinished.encodedDataLength`, including responses beyond HTML/images.
Do not compare these totals to a warm browser cache or a shorter observation window.

Outputs include JSON summaries, individual request/image URLs, response snapshots and
screenshots beside the chosen output path. Store baseline outputs outside `test-results`
when running Playwright afterward: Playwright clears that directory at suite startup.

Both measurements include two aborted local `/_vercel/insights/script.js` and
`/_vercel/speed-insights/script.js` requests; they count as requests with no completed
response bytes. These integrations and Firewall configuration are unchanged. These are
local production-build measurements, not a Vercel billing export or a measurement of its
managed CDN headers. Live Vercel billing/CDN behavior was not inspected.

## Verification

The production build and the format, ESLint and TypeScript checks pass. The complete
production-build test suite passed: **147 tests, 2.2 minutes**, using installed Google Chrome. Existing cache-policy, root redirect, invalid locale,
legacy spam 410, metadata, sitemap, reservation and responsive navigation checks remain.
New tests exercise the compact projection, unavailable translations, direct deep dish
entry and language switching with repeated query parameters/hash in every locale, and
idle homepage image requests.

## Changed files

- `README.md`
- `docs/architecture.md`
- `docs/image-seo.md`
- `docs/transfer-optimization.md`
- `scripts/profile-transfer.mjs`
- `src/app/[locale]/bar/page.tsx`
- `src/app/[locale]/layout.tsx`
- `src/app/[locale]/menu/[...segments]/page.tsx`
- `src/components/bar/bar-content.tsx`
- `src/components/bar/bar-provider.tsx` (removed)
- `src/components/layout/language-switcher.tsx`
- `src/components/menu/menu-navigation-provider.tsx`
- `src/components/menu/menu-navigation.tsx`
- `src/components/menu/menu-product-image.tsx`
- `src/components/menu/menu-provider.tsx` (removed)
- `src/components/menu/menu-view.tsx`
- `src/components/sections/marble-feature.tsx`
- `src/components/sections/reservation-banner.tsx`
- `src/components/shared/catalog-image-preloader.tsx` (removed)
- `src/components/shared/photo-slideshow.tsx`
- `src/lib/catalog/catalog.server.ts` (removed)
- `src/lib/media/preload-images.ts`
- `src/lib/menu/navigation.server.ts`
- `src/lib/menu/navigation.ts`
- `tests/catalog-routing.spec.ts`
- `tests/image-seo.spec.ts`
- `tests/menu-navigation-data.spec.ts`
