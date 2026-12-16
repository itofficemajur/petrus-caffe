# Architecture and CMS plan

The stack is Next.js App Router, strict TypeScript, Chakra UI v3, next-intl, Contentful and Vercel. All maintained development artifacts use English naming and prose; visitor-facing content and URLs remain localized.

Chakra supports the custom restaurant identity and accessible interactive primitives. Editors will use Contentful rather than a custom CMS administration application. MUI remains outside the chosen stack; the choice does not imply an automatic performance advantage.

## Current implementation

The project has home, gallery, contact, privacy and reservations content in five languages, a shared header/footer, accessible mobile drawers, localized/global 404s, robots and sitemap routes, local media and fonts, and a server-only Contentful Delivery adapter. The menu graph comes from Contentful; other implemented business pages retain explicit migration snapshots.

Each known page owns an async Server Component and `generateMetadata` in `src/app/[locale]`: the root page plus `menu`, `bar`, `gallery`, `contact`, `order`, `privacy-policy` and `reservations`. The catch-all route only renders 404s. Shared helpers validate locale parameters and generate canonical/hreflang metadata; page-specific loading stays in each page.

English internal route keys map to translated public URLs through `src/i18n/pathnames.ts`. The default entry is always `/sr`, with browser-language detection and locale cookies disabled. Manual language changes preserve the equivalent page, query string and hash.

All 40 existing public URLs are indexable and included in the sitemap at the owner's explicit request, including pending menu, bar and order content. Do not add nonexistent pages, spam URLs or external ordering services to the sitemap.

Validated Contentful menu mapping is implemented. Editor setup, authenticated preview, webhook invalidation and Vercel deployment remain incomplete. Do not describe these integrations as finished before configuring and verifying them.

## Content models

Every model needs a required internal name for editors. Localize fields only when their meaning depends on language.

| Model            | Fields and constraints                                                                                                                                                                    |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| siteSettings     | Singleton with brand, logo, telephone, email, address, coordinates, social links, navigation and opening-hours references. Validate confirmed data and URL/email formats.                 |
| openingHours     | Weekday, opening/closing time, closed state and date exceptions. Use Europe/Belgrade and support breaks and overnight hours.                                                              |
| page             | Stable ID, localized title/slug, SEO, restricted section references and translation status. Check localized slug uniqueness during migration or before publication.                       |
| heroSection      | Title, short description, photograph, accessible text and optional labeled CTA with an allowed URL.                                                                                       |
| textImageSection | Constrained Rich Text, photograph and layout selected from a closed set.                                                                                                                  |
| menuCategory     | Localized title/description, ordering and menu-item references.                                                                                                                           |
| menuItem         | Localized name/description, integer minor-unit price, RSD currency, photograph, availability and controlled allergen/dietary references. Price and allergens are shared across languages. |
| gallery          | Localized title and ordered image references.                                                                                                                                             |
| galleryImage     | Asset, localized alt/caption and usage rights. Explicitly identify decorative images.                                                                                                     |
| event            | Title, description, start/end time, time zone, photograph and optional CTA. Do not invent events.                                                                                         |
| seo              | Localized title/description, OG image and noIndex. Generate canonical URLs from validated application routes.                                                                             |

Build sections from restricted references, not arbitrary HTML, scripts or JSON layouts that editors must hand-maintain. Add length limits, allowed reference types, image dimensions/formats, meaningful help text and logical editor groups. Safely map only allowed Rich Text nodes.

## Localization and editorial workflow

Supported application locales are `sr`, `en`, `hu`, `de` and `ru`. The current Contentful locale map assumes the same codes; verify actual environment codes such as `en-US` before connecting. Serbian is the default. Confirm that the Contentful plan supports all required locales.

Do not silently substitute Serbian business content on indexed foreign-language pages. Track translation completeness per page and generate hreflang only for available translations. Shared facts such as prices and telephone numbers are not translated.

The editorial workflow is draft, locale-specific preview, content/data review and publication. Content should be editable without a deployment. Preserve the existing captured translations as migration inputs; do not present new machine translations as approved originals.

## Server data access

`src/lib/contentful/client.ts` returns unknown data. Add model-specific Zod schemas and typed mappers before rendering, with pagination for collections. Keep credentials on the server; never expose tokens through NEXT_PUBLIC variables, logs or committed environment files.

Add independent menu and bar loading through their respective server pages. Do not create a central page dispatcher, fake CMS stubs or silent fallback data. Distinguish missing configuration, missing content and API errors.

Preview must validate its secret and allowed local redirect paths, enable Draft Mode, use the Preview API and bypass public caching. Draft content must never enter the public cache. Consider Live Preview after the protected workflow works.

Webhook requests must validate their secret before invalidation. Changes to referenced entries/assets must invalidate dependent pages too. Verify the installed Next.js revalidateTag API before implementing handlers. Production Delivery fetches use hourly (3600-second) revalidation; stage, local development and Vercel Preview/Development use no-store.

## Implementation and deployment sequence

1. Select and verify the development Contentful environment, locale codes, permissions and plan limits.
2. Create versioned content-model/editor migrations with grouped fields, validation, help text and controlled references. Start in development; do not destructively change production models or delete content without authorization.
3. Import confirmed snapshots and assets, then implement schemas, mappers, pagination and published-content loading per locale.
4. Implement authenticated draft preview, followed by a validated webhook covering linked entries and assets.
5. Configure Vercel with Node 26 and separate Preview/Production variables and CMS environments. Use `petrus-caffe` as Root Directory for a parent repository, or the root for this repository alone.
6. Verify responsive layouts, keyboard access, preview isolation, five-language SEO, all public URLs and refresh after content publication. Deploy only when the destination project and domain are defined.

Architecture references:

- https://chakra-ui.com/docs/get-started/frameworks/next-app
- https://next-intl.dev/docs/routing/setup
- https://www.contentful.com/developers/docs/tutorials/general/setting-locales/

## Reference-based menu

The implemented menu uses `menu.groups` and recursive `category.menuItems` references to
`category` or `product`. Reference arrays alone define membership and ordering. There are no
position fields or reverse product/category relationships. Only entries with `active=true`
are visible; `available=false` products remain visible with an availability label.

The locale layout uses `getMenuNavigation(locale)` on every initial route. It reuses
`getMenu()` on the server and projects only current-language category names, slugs,
hierarchy. `MenuNavigationProvider` shares that projection with the food navigation.
The locale layout renders its header through the server-owned `@header` parallel slot.
On a deep menu route, `RouteHeader` resolves only the current entry’s equivalent paths
from the same cached graph and passes them to the language switchers. Static routes
receive no product path index. Matching static and menu slot pages preserve correct
server-rendered language links and replace route-specific props during soft navigation.
The projection contains no prices, descriptions, assets or foreign-language titles. Layout projection, route validation
and metadata reuse the same React-cached server loader. `MenuView` is a Server Component;
complete content is rendered by the menu route, with only individual image props crossing
interactive client boundaries. No browser catalog fetch replaces the removed providers.
One Delivery request with `include=10` supplies the graph for all five
languages. Production Contentful requests use `cache: 'force-cache'` with `next.revalidate = 3600`; stage and preview requests use `cache: 'no-store'`. The shared locale layout keeps `revalidate = 3600` as the production ceiling; uncached CMS fetches disable the full route cache for consuming routes. No browser Contentful requests or
per-category fetches are made. Delivery reference depth is limited to ten; unresolved
references, cycles, duplicate sibling slugs and ambiguous active menus produce an error
state rather than a partial menu. Authentication for preview/webhook invalidation remains
outside this implementation.

Development always uses `stage`. Builds use `CONTENTFUL_ENVIRONMENT`, then the existing
`CONTENTFUL_ENVIRONMENT_ID` alias, then `stage`. `CONTENTFUL_SPACE_ID` and
`CONTENTFUL_DELIVERY_TOKEN` are required server credentials. Management credentials are not
used. Changing credentials requires restarting development/rebuilding prerendered output.

Explicit `titleSR/EN/HU/DE/RU`, `descriptionSR/EN/HU/DE/RU` and `slugSR/EN/HU/DE/RU`
fields use the single Contentful field locale configured for these models (`locale=*`
avoids API locale fallbacks). Missing translated titles/slugs do not become generated
slugs or business content in another language. Language switching follows entry IDs to
the equivalent localized product slug and preserves query parameters/hash. If a translation
is unavailable, it opens the target language's menu index.

Public routes keep locale prefixes and translated menu bases (`jelovnik`, `menu`, `etlap`,
`speisekarte`, `menyu`). Any referenced category depth and products beneath those categories
are handled by `menu/[...segments]`. Category URL segments always use `category.slug`.
The sitemap includes the original 40 static URLs and every active, reachable menu category
and product in each available language, with full parent paths and reciprocal hreflang
alternates. Missing translations and `noIndex` entries are excluded. It reuses the shared
menu loader and follows its environment-specific caching policy. CMS errors fail the request rather than emitting an incomplete sitemap. Entry routes have their own canonical/hreflang
metadata and respect product `noIndex`/`noFollow`. No invented last-modified dates are added.

## Continuous Bar page

The Bar route calls `getBar()` on the server. Static pages no longer start a Bar load,
and the shared shell has no `BarProvider` or full `MenuProvider`. The sitemap still reads
both validated sources to preserve its existing menu and image entries. React request
memoization, `include=10`, explicit language fields and environment-specific Delivery caching
remain unchanged. There is no request per category or beverage, and Delivery credentials
stay on the server. See `docs/transfer-optimization.md` for measurements and the consumer map.

The Bar Server Component renders every reachable active `drinkGroup` and `drink` through
ordered `groups`/`menuItems` references, with all three top-level sections on one page.
There are no category routes, pagination, tabs or accordions. Prices use localized RSD
formatting; descriptions and quantity/unit fields are rendered when present. Unavailable
active drinks remain labeled. Invalid graphs fail explicitly rather than rendering a
partial offer. Missing translations do not become business content in another language.

`bar.heroImage` is an optional image Asset link, described by the versioned migration in
`migrations/2026-12-09-bar-hero.cjs` and already applied to stage through Contentful MCP.
The original local bar photograph is now a published Contentful asset linked to Bar.
The page reads that reference, uses next/image with preload and high fetch priority, and
reserves a fixed responsive hero height. Optional images below it use lazy loading.
No WordPress images or scripts are loaded at runtime.

Reference provenance and capture limitations are recorded in `migration/bar-assets.json`.
The public cached reference supplied SR/EN/HU/DE introductory text; RU retains original
homepage Bar copy. The owner supplied saved production HTML and styles. Script-free measurements and
responsive reference screenshots live in `migration/source/bar/saved`, generated by
`scripts/inspect-saved-bar.mjs`. The page follows the 90vh hero, centered introduction,
alternating photo/marble feature panels and continuous serif price lists. Feature links
scroll to stable same-page anchors. The Bar-only variable Libre Baskerville font and
original outline ornament preserve the captured typography without changing the shell.
The three promotional blocks now use the seven original production photographs, captured in
`migration/bar-feature-assets.json` and stored locally in `public/images/bar`.
`src/content/bar-media.ts` maps the original photo sequences to CMS group IDs. `MarbleFeature`
uses the shared `PhotoSlideshow`, with the owner-requested 3-second interval, existing fade
and gentle zoom-out, hover/focus pause, visibility suspension and reduced-motion behavior.
The hero remains a separate CMS asset. No product photograph is replaced by these
presentation assets. The existing mixed HU/DE/RU CMS labels remain as authorized by the owner.

The production Bar offer uses independent left/right stacks rather than balanced CSS
columns. `src/content/bar-layout.ts` contains presentation metadata keyed by CMS entry IDs:
column boundaries, wide bands and plain subheadings. It contains no offer names, prices or
drink lists. Ordered Contentful references remain authoritative; a wide child starts a new
band below both columns. Mobile stacks the complete left column before the right column.
Wine varieties and coffee subheadings have no ornamental divider. Wine serving sizes appear
beside the title; other servings appear below it, derived from structured CMS fields or
existing legacy serving text without modifying the stored drink content.

The owner approved publishing the corrected stage hierarchy against the supplied production
screenshots. `migration/bar-production-hierarchy.json` records the reference changes and
before-state; `migration/bar-production-published.json` records created IDs and publications.
By-the-glass wines are separate from bottles, and white/rose/red blends belong to their
respective categories. The owner-confirmed cocktail import supersedes the initial draft signature collection.
`migration/cocktail-import.json` records the 41 approved cocktails in six ordered groups.
Missing drinks are created in stage; existing entries are reused. Entries omitted from the
approved offer are detached from its references and retained in the CMS. Only supplied Serbian
descriptions are updated; new other-language descriptions remain absent pending approved copy.
Cocktail proper names are shared across locales, and existing translations are preserved.
`migration/cocktail-before.json` and `migration/cocktail-published.json` record the before-state
and published IDs. The earlier missing-cocktail audit is retained as resolved migration history.

The optional numeric `drink.priceAlternative` stores the second price for a paired offer.
`migrations/2026-12-09-drink-alternative-price.cjs` adds it without replacing the base price.
The Bar mapper validates both prices as finite, nonnegative numbers; rendering joins the CMS
values with a slash and one RSD suffix. No offer names, recipes or prices are hardcoded in the
application. Menu reads are memoized within each request; Bar loading is scoped to its route and sitemap. Cross-request catalog caching is enabled for one hour in production and disabled for stage, local development and Vercel Preview/Development.

### Shared photo and marble feature sections

`MarbleFeature` in `src/components/sections/marble-feature.tsx` renders Home and Bar promotional sections using the original Home marble texture, overlay, typography, spacing and feature-link recipe. Callers supply a unique heading ID, title, one or more text paragraphs, a nonempty image list, image alternative text, optional action and image position. Multiple images use the shared `PhotoSlideshow`; a single image stays server-rendered. Actions distinguish localized page routes, same-page anchors and external destinations (with optional new-tab behavior). The heading level is configurable; Home enables its existing reveal animation through the `reveal` prop.

### Menu entry route

The owner removed the standalone menu index. `menuEntryHref` in `src/config/site.ts`
points to `/menu/[...segments]` with the breakfast category slug. `NavigationLink`
retains `/menu` as its active-state key while resolving its public destination to
breakfast. Home promotional links and language fallback use the same destination.
The localized menu base permanently redirects to breakfast and is excluded from the
static sitemap entries. Category/product sitemap entries remain CMS-driven.
