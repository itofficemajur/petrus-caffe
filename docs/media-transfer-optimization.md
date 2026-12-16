# Decorative media and route payload optimization

Measured locally on 2026-12-16 against clean `main` commit `7220dee`, using the same
Contentful master graph, Node 26.15.0, Webpack production builds and production origin.
No credentials or environment files were changed. Values are bytes, not KiB.

## Method

Build both variants with the locally configured Delivery token:

```sh
CONTENTFUL_ENVIRONMENT=master VERCEL_ENV=production NEXT_PUBLIC_SITE_URL=https://www.petruscaffe.com npm run build
CONTENTFUL_ENVIRONMENT=master VERCEL_ENV=production NEXT_PUBLIC_SITE_URL=https://www.petruscaffe.com npm run start -- --hostname localhost --port 3103
TRANSFER_PROFILE_ROUTES=/sr,/sr/bar TRANSFER_SCROLL_WAIT_MS=10000 node scripts/profile-transfer.mjs /tmp/petrus-media/transfer.json
node scripts/profile-homepage.mjs /tmp/petrus-media/home.json
```

Each variant had two fresh Chrome contexts per route, 390×844 viewport, DPR 2,
disabled browser cache and a 15-second idle wait after load. A separate 10-second
phase scrolled to the first slideshow. Homepage navigation also had two desktop
sessions at 1440×1000, DPR 2. HTTP response measurements use actual gzip response
bodies. Browser transfer uses CDP `encodedDataLength`, including response headers.
The local Analytics and Speed Insights scripts abort with zero received bytes in both
variants; their code and configuration are unchanged. These measurements do not
predict live Vercel billing or include its production analytics responses.

## Assets

| HTTP response body    |  Before |   After |          Saved |
| --------------------- | ------: | ------: | -------------: |
| Emblem SVG, gzip      | 107,666 |  48,958 | 58,708 (54.5%) |
| Marble WebP, identity | 155,296 | 114,132 | 41,164 (26.5%) |

The emblem replaces only its embedded data URI. PNG 105,695 bytes becomes lossless
WebP 46,238 bytes with `exact: true`, including RGB values under fully transparent
pixels. Decoded 734×860 RGBA buffers are identical, SHA-256
`71e999da46943a862c11554dcdff55dc39b429fe6e20fde8680722960aa51ebb`.
The remainder of the SVG is byte-identical. Its URL, masks, filters, dimensions,
existing animation and single-request loading are preserved.

The marble remains 2560×2560 with the existing repeat, overlay and CSS sizing.
Quality-60 WebP encoding removes 41,164 bytes. This is lossy: raw-channel RMSE is
1.7083/255 (PSNR 43.48 dB). A 1280px alternative was rejected after comparison;
same-resolution encoding better preserves fine texture and avoids changing tile scale.

Chrome and WebKit 27.2 screenshots compared both assets at mobile and desktop
sizes, DPR 2, with motion disabled for repeatability. The marble was also compared
across a tile boundary with the existing white overlay. Rendered panel RMSE was
0.55–0.69/255, with no visible new seam or change in color/scale. Visual review
accepted the same-resolution result. WebKit emblem crops and Chrome desktop crops
were pixel-identical. Chrome mobile showed small scaled-edge antialias differences
(RMSE 0.313/255), despite identical decoded source pixels; appearance was unchanged.
This was WebKit testing, not a separate run in the Safari application.

To reproduce from originals saved before editing:

```sh
node scripts/optimize-decorative-media.mjs /tmp/petrus-media/emblem-before.svg /tmp/petrus-media/marble-before.webp
node scripts/compare-media.mjs /tmp/petrus-media
```

The optimizer verifies RGBA equality and unchanged SVG structure before writing.
Always use the originals, since repeated lossy texture encoding would degrade it.
The comparison script writes before/after/1280px screenshots and numerical differences.

## Initial browser loading

| Route/session | Total requests before → after | Image requests before → after | Transfer before → after |           Saved |
| ------------- | ----------------------------: | ----------------------------: | ----------------------: | --------------: |
| `/sr`, 1      |                       38 → 38 |                       15 → 12 |     1,141,926 → 890,662 | 251,264 (22.0%) |
| `/sr`, 2      |                       38 → 38 |                       15 → 12 |     1,141,904 → 890,662 | 251,242 (22.0%) |
| `/sr/bar`, 1  |                       39 → 39 |                       13 → 10 |     1,080,774 → 883,400 | 197,374 (18.3%) |
| `/sr/bar`, 2  |                       39 → 39 |                       13 → 10 |     1,080,763 → 883,400 | 197,363 (18.3%) |

Before, native lazy loading fetched all food and bar feature slides near the top,
including opacity-zero images. After, only the first image is mounted initially.
A 400px proximity observer mounts the next image; subsequent slides prepare in order
as playback advances. The first food section is near enough on mobile to prepare its
second image. Three other idle image requests are deferred on each route:

- Home: `HRANA-HP-3.webp`, `BAR-HP-2.jpg`, `kokteli-3-parallax-img.webp`, about 144,808 CDP bytes.
- Bar: cocktail slides 2/3 and wine slide 2, about 149,490 CDP bytes.

These are deferred transfers, not permanent savings if the visitor views the sections.
First images retain native lazy loading and responsive sizes. The hero preload and
priority are unchanged. The former global preloader remains absent.

The header slot adds small JS entry chunks: mobile initial scripts rise from 15 requests /
272,004 bytes to 17 / 277,133 bytes. Three saved image requests are offset by additional
route/prefetch requests, so the total request count does not fall. The net transfer
reduction above already includes this cost.

Desktop homepage idle transfer fell from 2,100,824 / 2,100,806 to 1,688,605 /
1,688,605 bytes (19.6%). Total requests rose from 60 to 64; this change primarily
reduces transferred bytes.

## Scroll and slow loading

The following are **additional** requests/bytes during the 10-second scroll phase:

| Route/session | Requests before → after | Images before → after | Transfer before → after |
| ------------- | ----------------------: | --------------------: | ----------------------: |
| `/sr`, 1      |                   6 → 6 |                 4 → 4 |       308,646 → 253,536 |
| `/sr`, 2      |                   6 → 6 |                 4 → 4 |       308,637 → 253,534 |
| `/sr/bar`, 1  |                   2 → 5 |                 2 → 5 |       171,255 → 320,735 |
| `/sr/bar`, 2  |                   2 → 5 |                 2 → 5 |       171,251 → 320,735 |

Bar deliberately shifts approximately 149KB from idle loading into the scroll phase.
Each phase sampled about 600 animation frames: zero blank active frames before or
after, and constant slideshow dimensions 195×447.3125 CSS pixels. Slow-loading tests
hold the next cocktail response for seven seconds. Playback must keep the decoded
first image until the next has decoded, retain the outgoing image through the 1.8s
fade and keep section geometry constant. The original three-second interval, five-second
zoom, source order and hover/focus/tab/reduced-motion pauses are preserved. A separate
WebKit playback check also confirmed that the next decoded frame becomes active.

## HTML and standalone RSC

| Route                                            | gzip HTML before → after |    HTML saved | gzip diagnostic RSC before → after |
| ------------------------------------------------ | -----------------------: | ------------: | ---------------------------------: |
| `/sr`                                            |          39,581 → 33,207 | 6,374 (16.1%) |                    19,490 → 12,893 |
| `/sr/bar`                                        |          88,661 → 81,864 |  6,797 (7.7%) |                    47,445 → 40,273 |
| `/sr/jelovnik/dorucak`                           |          45,525 → 38,162 | 7,363 (16.2%) |                    30,125 → 25,540 |
| `/sr/galerija`                                   |          37,793 → 30,279 | 7,514 (19.9%) |                    18,886 → 11,349 |
| `/sr/jelovnik/asian-bistro/ljutkasti-miso-ramen` |          39,993 → 32,266 | 7,727 (19.3%) |                    23,649 → 19,308 |

RSC is a separate diagnostic request and must not be added to initial HTML, which
already embeds RSC data. Byte differences include changed slideshow SSR and route
boundaries; they are not a pure isolated navigation DTO measurement.

The shared navigation DTO now contains only current-language category names/slugs,
IDs, hierarchy and accordion behavior. It no longer serializes all product/category
path equivalents. The server `@header` parallel slot resolves only the current entry's
paths through the existing React-cached, validated `getMenu()` graph. Explicit home,
static sibling and deep menu slot routes keep SSR links and soft navigation aligned.
There is no automatic browser catalog request or second graph download. A source-path
guard prevents stale translations from being used for a different entry.

## Navigation and preserved behavior

| Homepage navigation                           | Before sessions 1 / 2 | After sessions 1 / 2 |
| --------------------------------------------- | --------------------: | -------------------: |
| Mobile idle menu prefetch requests / bytes    |                 0 / 0 |                0 / 0 |
| Desktop idle menu prefetch requests           |                 2 / 2 |                2 / 2 |
| Desktop idle menu prefetch bytes              |         3,523 / 3,521 |        3,611 / 3,611 |
| Mobile drawer usable, ms                      |             234 / 168 |            214 / 158 |
| Mobile first category usable after click, ms  |         1,267 / 1,250 |          1,297 / 718 |
| Desktop first category usable after click, ms |             576 / 525 |            345 / 333 |

Link prefetch settings are unchanged. Two sessions show no consistent navigation
regression; these localhost timings are diagnostics, not production latency promises.
Fonts are unchanged: mobile 2 requests / 75,624 bytes; desktop 3 / 139,932 bytes.

Title, description, Open Graph/Twitter, canonical, hreflang and robots metadata were
compared between saved before/after HTML for all five measured routes and match.
Production prerender output retains the homepage and Bar one-hour revalidation;
menu categories/products retain their existing dynamic behavior and cache policy.
Root 308, legacy spam 410, sitemap and reservation behavior remain covered by tests.

## Review scope

Changed assets: `public/images/home/petrus-emblem.svg`, `Marble-Seamless-Texture.webp`.

Changed runtime files: locale layout; new `@header/{page,default,[...rest]/page,menu/[...segments]/page}`
slot files; `layout/{route-header,header,language-switcher,mobile-drawers}`;
`menu/menu-navigation-provider`; `sections/marble-feature`; `shared/photo-slideshow`;
`lib/menu/navigation`. No font, prefetch policy, CMS adapter, cache, SEO, Analytics,
Speed Insights or firewall configuration changes.

Diagnostics: `profile-transfer.mjs`, `optimize-decorative-media.mjs`, `compare-media.mjs`.
Tests: menu navigation projection, catalog routing, slideshow loading and image SEO.
Documentation: this report, README, architecture and image SEO notes.

Raw profiles, HTTP snapshots, image comparisons and logs are saved locally in
`/tmp/petrus-round3`; they are not committed. No deployment or live Vercel measurement
was performed. No real reservation email was sent.

## Completed validation

- `npm run fix` and `npm run check`: passed (formatting, ESLint, TypeScript).
- `CONTENTFUL_ENVIRONMENT=master VERCEL_ENV=production npm run build`: passed with the configured production site origin. Homepage and Bar retain 3600-second ISR.
- Full production `npm run test:e2e`: **151 passed**, including all five languages, mobile drawers, deep entry language switching with repeated query parameters/hash, missing-translation projection, SSR streamed links, SEO/sitemap, reservations/calendar, cache rules, 308/410 and slow slideshow behavior.
- Chrome/WebKit asset comparison and WebKit slideshow playback: passed with the rendering differences documented above.
- Additional deep-menu → Bar → English soft navigation: correct `/en/bar` language target; unknown routes remain 404.
- Before/after metadata snapshot comparison: unchanged on homepage, Bar, gallery, breakfast and the measured direct product route.
- `git diff --check`: passed. Changes remain local and uncommitted for owner review/merge.

The first full test pass exposed two assertions that assumed stable positional image
locators and language links inside the initial closing header tag. Tests now snapshot
image attributes together and inspect streamed server HTML; the subsequent complete
151-test run passed. No runtime behavior was changed to accommodate those assertions.
