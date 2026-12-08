# Migrating petruscaffe.com to Next.js

## Scope

Transfer the existing design, confirmed content, photographs, navigation and available menu PDFs. Keep Next.js/TypeScript, Chakra, Serbian by default and all five languages. Contentful will eventually own business content. Do not copy the WordPress/PHP runtime, plugins or third-party scripts without separate review.

English naming applies to maintained code and documentation. Localized public URLs, original media names and captured HTML/CSS are source data and must retain their provenance.

## Captured content

The source site became available again and returned HTTP 200 during the December 7, 2026 migration work. The homepage was inspected in Chrome at desktop (1440 × 1000) and mobile (390 × 844) sizes. DOM/style inventories, original HTML/CSS and screenshots live in `migration/source`.

The homepage includes the original hero, gold emblem, introduction, alternating food/bar/ambience sections with three photographs each and reservation banner. Logo, mobile icons, flags, ornaments and photographs are local in `public/images/home`. Local Libre Baskerville fonts and their OFL license live in `public/fonts`. Provenance is recorded in `migration/home-assets.json` and `migration/manifest.json`.

Existing content from `/`, `/en/`, `/hu/`, `/de/` and `/ru/` was extracted into `src/content/home.json`. These are explicit migration snapshots rather than CMS error fallbacks. The original wording and translations are preserved for editorial review; Contentful does not yet manage them.

The contact page has snapshots in `src/content/contact.json`, original sources in `migration/source/contact`, and images/provenance in `public/images/contact` and `migration/contact-assets.json`. It includes the original map, contact details, restaurant introduction, history and legend. The captured source contains no contact form.

The privacy page preserves all existing language versions in `src/content/privacy.json`, with original HTML in `migration/source/privacy`. Its presentation was redesigned using the Petrus palette, readable sections and stable table-of-contents anchors. Do not invent policy clauses or revision dates.

The homepage retains Ken Burns zoom, 10-second fade transitions and scroll reveals. Slides support manual controls, hover/focus pause, offscreen/hidden-tab suspension and reduced motion. The footer remains visible on mobile as requested by the owner, even though the original site hid it. Reservation actions link to the dedicated localized reservations page. Its eight-field form reproduces the original layout; email or booking submission remains unconnected and reports that no request was sent. The hidden original new-offerings section remains excluded.

No WordPress JS, PHP, plugin code or arbitrary captured HTML is included in the application. Ignore goods.php and suspicious item/query URLs.

## Capture tools

Run tools from the project root. Python tools require Python 3; browser tools use Playwright and installed Chrome. Network access is required for fresh captures.

- `scripts/capture-wordpress.py`: capture up to 40 public same-domain pages, save source HTML/text, download supported uploads into `public/legacy`, and write `migration/manifest.json`. Downloaded HTML/PHP/JS is not executed; SVG requires manual review.
- `scripts/inspect-home.mjs`: inspect Chrome DOM/computed styles, inventory resources and capture responsive screenshots.
- `scripts/download-home-assets.py`: download inventoried homepage resources and record original URLs.
- `scripts/extract-home-content.py`: extract known homepage sections from the five captured HTML documents into plain text.
- `scripts/capture-contact.mjs`: capture all five original contact translations and download referenced photographs/textures.
- `scripts/capture-privacy.mjs`: capture all five privacy versions, retaining text blocks, lists and inline links without injecting source HTML.

The general capture script replaces its manifest on a new run. Preserve existing provenance before a broader import. External CSS backgrounds, video, scripted galleries and API-only content may require additional capture work. Captures are references, not automatically synchronized content.

## Remaining migration work

1. Inventory remaining pages, historical URLs, menus, galleries, forms and external services.
2. Verify original colors, typography, dimensions and responsive behavior before implementation.
3. Review assets, render local photographs through next/image and transfer confirmed content without the WordPress runtime.
4. Build structured Contentful models and a repeatable import with asset/reference links and translation status.
5. Maintain English internal routes and translated public URLs. Add appropriate permanent historical redirects when mapping old URLs; do not redirect every missing page to the homepage.
6. Transfer SEO and confirmed business details. Connect real forms or external services without simulated success responses.
7. Compare desktop/mobile layouts and verify navigation, PDFs, localization, accessibility and production builds before a separate deployment.

If the public source becomes unavailable, use a public-site ZIP or a WordPress content export with uploads and desktop/mobile screenshots. Screenshots alone do not provide readable menu text or full-resolution images. Do not request passwords in chat.

## Scroll performance

The original reservation `background-attachment: fixed` caused continuous painting. It was replaced with a local next/image layer animated by a transform-only CSS scroll timeline, without JavaScript scroll handlers or React renders per frame. Mobile, reduced-motion and unsupported-browser cases show a static photograph. The image is not fetched twice as both an original CSS background and an optimized image.

`scripts/profile-scroll.mjs` measures 240 scrolling frames in local production Chrome and compares the current implementation with a temporarily restored fixed background, without changing application source. Traces/results are ignored under `test-results/scroll-profile`.

The recorded local A/B run observed 0 paint operations with the new parallax and 482 with the old fixed background. The longest sampled frame interval was 17 ms versus 83 ms. These are diagnostic headless Chrome observations, not universal device FPS guarantees.
