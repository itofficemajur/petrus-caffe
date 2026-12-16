# Homepage fonts, JavaScript and navigation optimization

Measured on 2026-12-16 against clean local `main` commit `46eca9b`.

## Production setup

Both variants were built with Node 26.15.0, Next.js 16.5.1, Webpack,
`CONTENTFUL_ENVIRONMENT=master VERCEL_ENV=production` and
`NEXT_PUBLIC_SITE_URL=https://www.petruscaffe.com`. Existing local Delivery credentials
were used without printing them or changing `.env.local`. CMS content was not edited.
Both builds prerender the locale homepages; the accepted `/sr` manifest retains
`initialRevalidateSeconds: 3600`. Category/product ISR, cache policy, SEO, sitemap, root
308 and legacy spam 410 behavior are unchanged. Firewall, Analytics and Speed Insights
are outside the change.

## Measurements

Wire sizes below include response headers as reported by Chrome CDP. Each value is the
mean of two new browser contexts, browser cache disabled, DPR 2, no throttling, no input
during the same 15 seconds after the load event. Viewports: mobile 390 × 844, desktop
1440 × 1000. JavaScript totals include automatically prefetched route chunks during that
window; they are not limited to scripts needed to render the first screen.

| Metric                                  | Mobile before | Mobile after | Desktop before | Desktop after |
| --------------------------------------- | ------------: | -----------: | -------------: | ------------: |
| Font requests                           |             3 |            2 |              3 |             3 |
| Font transfer (B)                       |       190,174 |       75,624 |        190,174 |       139,932 |
| Script requests                         |            17 |           15 |             22 |            20 |
| Script transfer (B)                     |       328,399 |      272,004 |        380,672 |       381,783 |
| Menu prefetch requests                  |             0 |            0 |              2 |             2 |
| Menu prefetch transfer (B)              |             0 |            0 |          3,519 |         3,518 |
| Total requests                          |            41 |           38 |             61 |            60 |
| Total transfer (B)                      |     1,313,505 |    1,141,895 |    2,149,936.5 |     2,100,786 |
| First menu click to usable content (ms) |         744.2 |        758.3 |          342.6 |         334.6 |
| Transfers during first menu click (B)   |     191,829.5 |      241,751 |      239,109.5 |       224,720 |
| Requests during first menu click        |            28 |           29 |             33 |            33 |

Mobile idle transfer fell by 171,610 B (13.1%), fonts by 114,550 B (60.2%) and scripts
by 56,395 B (17.2%). Desktop total transfer fell by about 49,151 B (2.3%). Desktop
script transfer after the full idle window is 1,111 B higher: existing automatic prefetch
still downloads contact, gallery and reservation route chunks. Those routes retain
their ready-to-use behavior. The route split is retained for its measured mobile/shared
entrypoint savings; it is not claimed to reduce all desktop idle JavaScript.

The mobile first-click transfer is about 49.9 KB higher because the menu variable font
is now loaded with the menu instead of by the homepage header. The menu still uses its
original variable face, including weight 600. Idle-plus-click transfer is lower overall.
There is no new catalog fetch or image preloader.

"Usable" means the breakfast page and heading are visible and its RSD prices are present.
On mobile, the food drawer is opened first; timing starts at the breakfast link click.
On desktop it starts at the header menu link click. Click-transfer totals are sampled
two seconds after the usable-content condition in both variants. These small local samples are
diagnostic, not field performance guarantees.

### Individual click samples

| Viewport | Before (ms)  | After (ms)   |
| -------- | ------------ | ------------ |
| 390px    | 751.3, 737.1 | 776.8, 739.7 |
| 1440px   | 350.7, 334.5 | 339.3, 329.9 |

### Gzip HTML body sizes

These are actual compressed HTTP body bytes from `scripts/profile-transfer.mjs`; the
homepage still has the earlier catalog-payload savings.

| Route                  | Before (B) | After (B) |
| ---------------------- | ---------: | --------: |
| `/sr`                  |     39,790 |    39,576 |
| `/sr/jelovnik/dorucak` |     45,649 |    45,524 |
| `/sr/bar`              |     88,710 |    88,657 |
| `/sr/galerija`         |     37,903 |    37,788 |

## Fonts and typography

All four original TTFs were converted without subsetting. The original files and OFL
license remain as source/provenance. The converter checks the full glyph order and cmap,
decomposed outlines of every glyph, horizontal metrics, vertical metrics, OpenType
layout/variation/name tables and HarfBuzz shaping at 400, 500, 600 and 700.

| Source                             | TTF (B) | WOFF2 (B) | Glyphs |
| ---------------------------------- | ------: | --------: | -----: |
| `libre-baskerville-400.ttf`        | 106,728 |    37,080 |    849 |
| `libre-baskerville-700.ttf`        | 106,752 |    37,944 |    849 |
| `libre-baskerville-italic-400.ttf` | 109,748 |    39,540 |    849 |
| `libre-baskerville-variable.ttf`   | 171,900 |    64,008 |    861 |

The root keeps the separate regular/bold faces and their critical preload. The header
now uses the already-loaded regular root face at weight 400 instead of loading a separate
variable face. Its 789 encoded outlines and metrics match the original variable face at 400. Bar/menu retain their variable face, and menu retains italic; all now use WOFF2.

Full consolidation into one variable face was rejected. Although 400 matches, 385 of
789 encoded outlines at 700 differ slightly from the original static bold face. Changing
root static weight selection to a variable range would also affect intermediate weights.

Serbian and Hungarian diacritics remain covered. The originals have no Cyrillic coverage;
the existing Georgia / Times New Roman fallback is preserved, rather than introducing
another typeface. Chrome confirms Georgia renders the Russian heading.

Across all five locales at both viewport widths, the stabilized text, computed weights,
element geometry and text-line rectangles match the baseline exactly (font-family IDs
generated by Next/font are excluded from that comparison). The header screenshot crops
also match pixel-for-pixel in all ten cases (74px mobile header, 90px desktop header).

The unchanged OFL license SHA-256 is `3624eddd4c8f8a908130a417ae7cd089c9da69899c4e0ca1a5217d0a6fae16fd`.

## Webpack report and route boundaries

`WEBPACK_REPORT_DIR` opts into a client Webpack stats export; no analyzer dependency,
minifier option or tree-shaking setting is added. The report contains assets, chunk IDs,
module membership and reasons, without source bodies or environment values.

The summary matches the modules to scripts actually requested in the mobile idle session:

| Metric                                               |  Before | After |
| ---------------------------------------------------- | ------: | ----: |
| Modules in requested chunks                          |     730 |   561 |
| Matching optional-widget/core-adapter modules        |     111 |     6 |
| Matching module source size, before minification (B) | 326,785 | 3,781 |

The old common `chakra.tsx` wrapper referenced DatePicker, NumberInput, Popover, RadioGroup
and Dialog on every route. Reservations now import `chakra-reservations.tsx`; gallery and
menu photo dialogs import `chakra-dialog.tsx`. Both share the unchanged sx/ref forwarding
logic in `with-sx.ts`. Drawer remains in the common adapter so mobile navigation is ready.
The six remaining matches are the core adapter and small anatomy/style declarations,
not the calendar/number-input runtime machines. Modules such as
`@zag-js/date-picker/dist/date-picker.machine.mjs` and the calendar runtime are absent
from requested mobile homepage chunks after the split.

The dialogs and calendar are loaded with their routes, not dynamically on the first
control click. No click-time lazy placeholder or altered interaction flow is introduced.

## Prefetch experiment

Mobile makes no menu requests before interaction, so its navigation was left unchanged.
Desktop makes two small RSC requests totaling about 3.5 KB. A separate production build
disabled prefetch only on the header menu link. It eliminated those two requests and
reduced idle transfer by about 3.4 KB, but first-click samples were 408.1 / 335.0 ms
(371.6 ms mean), versus 339.3 / 329.9 ms (334.6 ms mean) with the accepted font/import
changes and original prefetch. The sample did not establish equivalent navigation speed
for that small saving, so the prefetch change was reverted. No link prefetch behavior
changes are included in the final source or accepted build.

## Control responsiveness

Two fresh mobile contexts per variant, direct route entry and reduced motion for stable
control measurement. Numbers include Playwright click/wait overhead.

| Control              | Before mean (ms) | After mean (ms) |
| -------------------- | ---------------: | --------------: |
| Gallery lightbox     |            281.5 |           259.5 |
| Reservation calendar |            343.1 |           323.0 |

The mobile food drawer was visible in 168.0 ms before and 186.4 ms after on average.

## Validation

- `npm run fix`, `npm run check` (format, ESLint, TypeScript), production Webpack build.
- Complete suite on `master` / `production`: **147 passed**, including navigation in five languages, deep links, repeated query/hash language switching, gallery keyboard/lightbox behavior, reservations/calendar, metadata, sitemap, 308, 410 and cache policy.
- Bar tests now check the selected cache policy instead of unconditionally assuming stage `no-store`; application cache code is unchanged.
- Glyph, shaping, metric and OpenType-table conversion assertions passed for all four fonts.
- Ten typography/layout comparisons and ten header pixel comparisons passed.

No required local check remained blocked. Vercel edge/billing and real-user/slow-network
measurements were not performed; the requested measurements use the local production
build. The two aborted local Analytics/Speed Insights script requests remain in both
request counts with no completed response bytes, and those integrations are unchanged.

## Reproduction

Keep baseline and after outputs outside `test-results`, which Playwright clears. Apply
the same optional stats hook when generating the baseline module report. With the same
master Delivery token available locally:

```sh
CONTENTFUL_ENVIRONMENT=master VERCEL_ENV=production NEXT_PUBLIC_SITE_URL=https://www.petruscaffe.com WEBPACK_REPORT_DIR=/tmp/petrus/webpack npm run build
CONTENTFUL_ENVIRONMENT=master VERCEL_ENV=production NEXT_PUBLIC_SITE_URL=https://www.petruscaffe.com npm run start -- --hostname localhost --port 3103
node scripts/profile-transfer.mjs /tmp/petrus/transfer.json
node scripts/profile-homepage.mjs /tmp/petrus/home.json
node scripts/profile-typography.mjs /tmp/petrus/type.json
node scripts/profile-controls.mjs /tmp/petrus/controls.json
node scripts/summarize-webpack.mjs /tmp/petrus/webpack/client-stats.json /tmp/petrus/home.json /tmp/petrus/webpack-summary.json
```

For font regeneration, use an isolated Python environment with `fonttools[woff]==4.69.1`,
`brotli==1.2.1` and `uharfbuzz==0.57.0`, then run `python scripts/convert-fonts.py`.
The scripts record URLs, request counts, wire bytes and JSON/screenshot evidence without
printing credentials.

## Changed files

- `README.md`
- `docs/homepage-optimization.md`
- `docs/theme.md`
- `next.config.ts`
- `public/fonts/libre-baskerville-400.woff2`
- `public/fonts/libre-baskerville-700.woff2`
- `public/fonts/libre-baskerville-italic-400.woff2`
- `public/fonts/libre-baskerville-variable.woff2`
- `scripts/convert-fonts.py`
- `scripts/profile-controls.mjs`
- `scripts/profile-homepage.mjs`
- `scripts/profile-typography.mjs`
- `scripts/summarize-webpack.mjs`
- `src/components/gallery/gallery-grid.tsx`
- `src/components/layout/header.tsx`
- `src/components/menu/menu-product-image.tsx`
- `src/components/reservations/reservation-date-picker.tsx`
- `src/components/reservations/reservation-form.tsx`
- `src/components/reservations/reservation-time-picker.tsx`
- `src/components/ui/chakra-dialog.tsx`
- `src/components/ui/chakra-reservations.tsx`
- `src/components/ui/chakra.tsx`
- `src/components/ui/with-sx.ts`
- `src/theme/bar-font.ts`
- `src/theme/fonts.ts`
- `src/theme/menu-font.ts`
- `tests/bar.spec.ts`
