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

The homepage retains Ken Burns zoom, 10-second fade transitions and scroll reveals. Slides support manual controls, hover/focus pause, offscreen/hidden-tab suspension and reduced motion. The footer remains visible on mobile as requested by the owner, even though the original site hid it. Reservation actions link to the dedicated localized reservations page. Its eight-field form reproduces the original layout; email submission now uses the server-side Brevo integration described in reservation-email.md; reservation confirmation still requires the restaurant. The hidden original new-offerings section remains excluded.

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

## Breakfast UI

The breakfast category uses `BreakfastContent` with the original full-width 25%/75%
menu layout and reusable `MenuSidebar`. The sidebar shares the existing CMS category
navigation and mobile drawer; it retains local background artwork, gold dividers,
active links and expandable child categories. The shared `src/app/[locale]/menu/layout.tsx` owns this wrapper for the menu index, every category depth and every product route. Child pages render only their content; the dynamic entry layout retains direct-URL validation and HTTP 404 behavior.

As explicitly requested by the owner, only the egg dish and its three groups of
additions are hardcoded from the original five-language snapshot in
`src/content/breakfast.json`. Original service notices and section headings are
preserved there too. All other products, descriptions, availability and prices
come from Contentful. Source/CMS offer discrepancies are intentionally left for
later CMS editing. The initial breakfast UI migration did not write or publish CMS entries; subsequent owner-authorized hierarchy changes are documented below.

`src/content/breakfast-layout.ts` contains presentation metadata keyed by existing
entry IDs: section membership, featured-card selection and alternating photo order. Product photographs now come exclusively from Contentful; historical local captures are retained only as source evidence.
Unmapped products remain visible in the breakfast section. New categories/products
continue to use CMS navigation and localized product links.

Source HTML, structured extraction, desktop/mobile references and measurements are
in `migration/source/breakfast`; asset provenance is in `migration/breakfast-assets.json`.
`scripts/capture-breakfast.mjs` captures the script-free reference, and
`scripts/extract-breakfast.mjs` extracts the original translations and photographs.
Captured WordPress scripts are never executed or included in the application.

## Complete menu category UI

`scripts/capture-menu-pages.mjs` captures every category linked from the production
food sidebar, including the continuous dessert page and Asian Bistro. Original HTML,
CSS, structured widgets, and representative script-free desktop/mobile measurements
are in `migration/source/menu`. Product photograph requests are blocked during these
reference captures; no new product photographs are downloaded or added to Contentful.

Every existing category now uses `MenuCategoryContent` under the shared route layout.
Photo card categories follow the original alternating 45%/55% geometry, 300px desktop
and 240px mobile crops, overlapping bordered text panels and serif typography.
Sides, salads and sauces retain their original dotted-leader price lists. Pancakes
preserve their mixture of featured cards and filling lists. Soup view controls switch
between alternating cards and a responsive grid. The shared `MenuProductCard` is also
used by breakfast. All product images come exclusively from the validated Contentful
image field; the previous local breakfast photo fallback has been removed. Desktop
cards reserve the photograph area until the owner supplies an image; mobile omits
empty image areas. The hardcoded egg dish and additions remain as previously authorized.

`MenuProductImage` opens CMS photographs in an accessible Chakra dialog. It provides
full-image viewing, a further zoom toggle, Escape/outside dismissal, focus trapping,
scroll locking and focus restoration. It does not create or upload CMS media.

At the owner's explicit request, the stage CMS hierarchy was updated and published:
`Deserti` contains the four existing dessert categories, while `Asian Bistro` contains
existing ramen/noodles products plus the new `Bao Buns` subgroup. Existing miso/kai
ramen references were moved out of soups, and the duck noodles reference was moved
out of pasta. Bao Buns is empty pending the owner's missing products. Root navigation
order now follows production. No products were deleted and no product names, prices,
availability or images were changed. Before/after references and created IDs are in
`migration/dessert-hierarchy.json` and `migration/asian-hierarchy.json`.

The sidebar exposes the CMS category tree as expandable groups, with gold active
ancestors and the current category. Previous local dessert category URLs and the
moved ramen/noodles product URLs redirect permanently to their new CMS paths.

## Bar feature photographs and temporary CMS cache removal

The owner requested the exact production photographs in the three promotional blocks
below the Bar hero. `scripts/capture-bar-feature-assets.mjs` extracts the original
Elementor slide order and background URLs without executing WordPress scripts, downloads
seven decorative photographs, and records provenance in `migration/bar-feature-assets.json`.
Raw HTML/CSS and widget settings are in `migration/source/bar/features`. Captured production
widgets used 10-second autoplay; the owner's explicit 3-second timing takes precedence.
`src/content/bar-media.ts` binds the 3/2/2 photographs to existing CMS group IDs.
`MarbleFeature` and `PhotoSlideshow` are reused without changing their animation or pause
behavior. The CMS hero and all product photograph fields remain independent.

At the owner's request, Contentful fetches now use `no-store`, the shared locale layout
is dynamic with zero revalidation, and the sitemap is dynamic too. The former page-level
static-rendering restrictions are removed because every page shares CMS menu navigation.
Development HMR fetch caching is disabled in Next configuration. React memoization still
shares a single menu/Bar read within each request. Full refreshes read published Delivery
content again; client navigation intentionally retains the mounted shared catalog until
refresh. Draft preview and automatic CMS push updates are not implemented.
