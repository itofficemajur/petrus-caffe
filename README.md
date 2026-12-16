# Petrus Caffe

Restaurant website built with Next.js App Router, TypeScript, Chakra UI v3, next-intl and Contentful. The deployment target is Vercel.

## Development conventions

Use English for all maintained folder and file names, identifiers, comments, developer documentation, configuration descriptions and diagnostic messages. Use kebab-case for ordinary files and folders, preserving framework conventions such as `[locale]`, `[...rest]` and `page.tsx`.

Visitor-facing content and public URLs remain localized. Locale identifiers, brand names, original captured documents and original media filenames are source data, not English naming violations. Do not translate captured assets or rewrite migration evidence to satisfy a naming convention.

## Local development

Use Node 26 (`.nvmrc`). Run `npm ci`, copy `.env.example` to `.env.local`, and run `npm run dev`.

Opening `/` always redirects to `/sr`. Browser-language detection and locale cookies are disabled. Visitors select a language manually; `/sr`, `/en`, `/hu`, `/de` and `/ru` remain directly accessible.

The home, contact and privacy pages use explicit migration snapshots in `src/content`. The menu loads its active reference graph from Contentful; Bar renders its complete Contentful offer as one continuous page; the order page retains localized pending content. Authenticated preview, webhook invalidation and production deployment have not been completed. See docs/architecture.md for the menu data flow and environment configuration.

## Separate server pages and translated URLs

Each page owns its Server Component and `generateMetadata`:

```text
src/app/[locale]/
  page.tsx
  menu/page.tsx
  bar/page.tsx
  gallery/page.tsx
  contact/page.tsx
  order/page.tsx
  privacy-policy/page.tsx
```

The `[...rest]` route only handles unknown URLs. Do not restore a shared `[page]` dispatcher. The parent layout generates the five locale parameters.

`getPageLocale` in `src/i18n/server.ts` validates locale parameters. `createPageMetadata` in `src/lib/seo/page-metadata.ts` shares canonical, hreflang and robots handling. Titles, descriptions and content loading belong to each individual page. The locale layout projects the validated menu into localized category navigation. Its server-rendered `@header` slot supplies only the current menu entry’s equivalent language paths on deep menu routes. Complete menu content stays in server-rendered menu routes; Bar loads its own graph through its server page. No catalog graphs or background image preloader are mounted in the shared client shell.

English internal route keys are defined in `src/i18n/pathnames.ts`. next-intl rewrites translated public URLs to these internal routes. For example, internal `/contact` maps to `/sr/kontakt`, `/en/contact`, `/hu/kapcsolat`, `/de/kontakt` and `/ru/kontakty`.

Navigation, metadata and sitemap use this map. Language switching preserves the full query string, including repeated parameters, and the hash. `LanguageSwitcher` uses `getPathname` with the Next router because the typed next-intl href object does not accept a hash.

All eight local pages are included in the sitemap in all five languages, as explicitly requested by the owner: 40 static URLs, plus active menu groups, subgroups and products in every available language. Unknown routes remain HTTP 404 with noindex. The order links in the header, footer and mobile menu use the confirmed external order.site URL; that external URL is not included in our sitemap.

## Layout and shared components

The locale layout owns the header, footer and single `main#main-content`. The mobile header opens the food drawer on the left and navigation drawer on the right. Preserve focus trapping, Escape handling, focus restoration, scroll locking and closing on navigation or desktop resize.

Use `SocialLinks` from `src/components/shared/social-links.tsx` for grouped icons, or `SocialLink` for an individual platform. Their URLs live in `restaurant.social` in `src/config/site.ts`.

Use the independent `ReservationBanner` from `src/components/sections/reservation-banner.tsx` on localized server pages:

```tsx
import { ReservationBanner } from '@/components/sections/reservation-banner';

<ReservationBanner />;
```

The optional `imageSrc` changes the photograph. The component owns its local styles and translated link to the reservations page. Desktop parallax uses a transform-only CSS scroll timeline. Mobile devices, reduced-motion preferences and unsupported browsers use a static image. Do not restore `background-attachment: fixed` or introduce scroll hijacking.

## Styling and formatting

Read [docs/theme.md](docs/theme.md). UI components use Chakra primitives through `@/components/ui/chakra`, with file-local semantic `const style` objects and `sx={style.header.button}` references. The adapter maps `sx` to Chakra v3 `css`. There are no authored application CSS files. Global rules, tokens and keyframes live in the theme; shared component variants use recipes.

Prettier uses two-space indentation, a 100-character print width, single quotes in JavaScript/TypeScript and semicolons. ESLint checks Next.js, React and TypeScript conventions, sorts imports and requires braces for control-flow branches. Python scripts keep four-space indentation and are outside Prettier's scope.

- `npm run fix`: apply ESLint fixes and Prettier formatting.
- `npm run check`: check formatting, ESLint and TypeScript.
- `npm run build`: create the production build.
- `npm run test:e2e`: run browser tests using installed Google Chrome.
- `npm run theme:typegen`: regenerate Chakra token and recipe types.

VS Code settings and extension recommendations are in `.vscode`. Generated output, lockfiles, original assets and captured migration sources are excluded from formatting.

Dev and build use `--webpack` because of the confirmed Emotion/Turbopack hydration incompatibility. Keep the per-request `EmotionRegistry`; do not mask hydration errors with `suppressHydrationWarning`.

Browser tests cover content, all 40 public URLs, canonical/hreflang metadata, sitemap, language switching, drawers, responsive layouts, 404s and reduced motion. Screenshots and traces are written to ignored `test-results/` output. The test server uses `localhost` for both its bind hostname and base URL to avoid the Next.js loopback rewrite issue [#94745](https://github.com/vercel/next.js/issues/94745).

## Migrated content

Home content is stored in `src/content/home.json`, with photographs and slideshow order in `src/content/home-media.ts`. Local images and fonts do not depend on the WordPress host. Capture evidence and asset provenance live in `migration/`.

Contact content and original SEO data are in `src/content/contact.json`. The page includes the bar photograph, contact links, original grayscale Google Maps embed, restaurant description, history, legend and shared reservation banner. The external map requires access to Google services. The captured source has no contact form; email delivery remains unimplemented. Telephone, social and mailto links work without simulating a successful form submission.

Privacy content is in `src/content/privacy.json`, preserving the original policy and existing translations. Do not invent legal clauses, retention periods or revision dates. Its design uses green and gold accents, a light reading surface and stable section anchors that survive language switching.

Capture commands:

```sh
python3 scripts/capture-wordpress.py
node scripts/capture-contact.mjs
node scripts/capture-privacy.mjs
```

Read [docs/wordpress-migration.md](docs/wordpress-migration.md) before recapturing. Captured HTML/CSS is reference material, never application runtime code.

## Icons

The original favicon is `/wp-content/uploads/2020/09/Petrus-favicon-400x400.png` on petruscaffe.com. Its SHA-256 matches the captured local asset. `npm run icons:generate` creates ICO frames (16/32/48), PNG icons (16/32/48/96/192/512) and an opaque 180-pixel Apple Touch icon. The 512-pixel version scales the 400-pixel original and does not add detail.

`src/config/icons.ts` defines metadata shared across all locales. `/manifest.webmanifest` provides 192/512 icons and a `/sr` start URL; it does not implement offline functionality. Global 404 pages also expose icon links. Icons are public, excluded from locale routing and allowed for crawlers. Search-result appearance requires deployment and recrawling. Do not submit the site to external webmaster services without the owner's request.

## Contentful and deployment

### CMS caching

Production Contentful Delivery responses use `force-cache` with a 3600-second
revalidation interval. The `stage` CMS environment, local development and Vercel
Preview/Development use `no-store`, including when running a production build.
Outside Vercel, `NODE_ENV=production` with a non-stage CMS environment enables
hourly caching. The shared locale layout, menu pages and sitemap retain their
hourly revalidation ceiling; uncached CMS fetches opt consuming routes out of
the full route cache on stage.
React request memoization deduplicates catalog reads within one request. Published
changes become available after cache revalidation; the shared navigation refreshes
on a full page load while server pages follow the same environment-specific Delivery cache policy. Authenticated preview and webhook invalidation remain unimplemented.

Credentials must remain in server-only environment variables. The Delivery adapter is `src/lib/contentful/client.ts`; locale mapping is in `src/i18n/routing.ts`. Validate Contentful responses with model-specific Zod schemas before rendering. Read [docs/architecture.md](docs/architecture.md) for the CMS plan and editor requirements.

For Vercel, use the Next.js preset, Node 26 and `npm run build`. Configure environment variables separately for Preview and Production and set the correct `NEXT_PUBLIC_SITE_URL`. Use root directory `petrus-caffe` when deploying the parent repository, or the repository root when deploying this project alone.

Project instructions are in [AGENTS.md](AGENTS.md).

## Crawling and sitemap origin

`siteConfig` in src/config/site.ts keeps `allowIndexing: true` as requested: all 40 public pages remain indexable. The robots route allows public crawling, excludes only /api/ and /admin/, leaves Next.js rendering assets available, and advertises this application's /sitemap.xml. Sitemap entries and canonical/hreflang metadata use the same base URL.

Set NEXT_PUBLIC_SITE_URL to the actual URL serving this Next.js application. Without it, Vercel builds use their VERCEL_URL; local builds use http://localhost:3000. There is no hardcoded fallback to the legacy WordPress domain. Do not use the old live domain for a separate new deployment unless that domain is already serving the new app. Environment changes affecting static metadata require a rebuild/redeployment.

This code does not replace the old site's public robots.txt while WordPress still serves that domain. When the new app takes over the production domain, its robots.txt and generated sitemap replace those endpoints. Search engines discover the advertised sitemap after deployment and recrawling; do not claim that local edits have already changed their index.

## Migrated gallery and measured footer

Gallery content is stored in src/content/gallery.json with 20 original photographs in public/images/gallery. The capture script preserves source order and image dimensions; provenance is in migration/gallery-assets.json. Capture commands are node scripts/capture-gallery.mjs and node scripts/inspect-gallery.mjs. Existing source-language headings and SEO were retained.

The gallery follows the original 3/2/1-column grid, 10px gaps, 3:2 crops, background color, heading spacing and shared reservation banner. Its Chakra Dialog lightbox provides keyboard navigation, wraparound controls, zoom, fullscreen, copy/download sharing, mobile swipe, scroll locking and focus restoration. Full-resolution images load on opening rather than fetching every original at page entry. No WordPress script or remote image dependency is included.

Footer desktop geometry was measured against the source at 1440px and 1920px: four equal columns, 80%-width logo, headings 18px, contact 14px, hours 15px, navigation 14.4px, copyright 12px, source letter spacing and proportional padding. Source CSS/measurements are in migration/source/gallery. The footer remains visible on mobile with a readable stacked layout, preserving the owner's earlier request rather than copying the original hidden-mobile footer. Tablet layout retains two readable columns. Active navigation and confirmed external links remain intact.

## Reservations

Reservations uses a dedicated server page and src/content/reservations.json with source text and SEO in all five languages. Public paths are /sr/rezervacije, /en/reservations, /hu/asztalfoglalas, /de/reservierungen and /ru/bronirovanie. Header, footer, mobile navigation and ReservationBanner all link to the equivalent localized page. The patterned background is local; the final photograph reuses ReservationBanner without a self-link.

The eight-field Chakra form preserves the source layout and labels, with a localized Chakra calendar, a 24-hour time popover and local required/email/positive guest-count validation. Submission posts to `/api/reservations` for validated server-side Brevo email delivery. Configure `BREVO_API_KEY` and `RESERVATIONS_ENV` as described in [docs/reservation-email.md](docs/reservation-email.md). The sender is `rezervacije@petruscaffe.com`; stage notifies Igor and production notifies the restaurant. Missing configuration or failed delivery displays a telephone alternative. A sent request still requires confirmation by the restaurant. Captured HTML/CSS and asset provenance remain in migration/source/reservations and migration/reservations-assets.json. Two obvious source translation errors (Russian date label and a mixed-script Hungarian option) are corrected in the local snapshot.

Reservation date/time controls are implemented in reservation-date-picker.tsx and reservation-time-picker.tsx. Clicking anywhere in either field opens its picker; Arrow Down also opens it from the keyboard. The calendar uses Serbian Latin and localized month/day names, month/year navigation and today/clear actions. A hidden date input preserves ISO YYYY-MM-DD while the visible date is locale-formatted. The time popover offers all hours/minutes with radio-group keyboard controls, explicit confirmation/cancel and editable validated HH:mm input. No availability or opening-hour restrictions are implied. Styles stay in local sx objects, and popovers are portaled to avoid clipping by page sections.

## Structured data and social metadata

Every public static page emits localized title/description, canonical/hreflang and Open Graph/Twitter metadata. Menu entry pages use their CMS photograph when available and the original local food photograph otherwise. The XML sitemap includes reachable translated dish URLs and CMS image URLs, excluding `noIndex` entries.

The shared layout emits Restaurant and WebSite JSON-LD using confirmed contact/address/social data. Dish pages emit MenuItem, factual RSD offers and BreadcrumbList structured data. Missing prices, photos and availability are omitted rather than invented. JSON-LD is escaped for safe script embedding. These changes require deployment before they appear at the public domain; structured data does not guarantee a particular search-result appearance.

Transfer measurements, provider consumers and verification are documented in [docs/transfer-optimization.md](docs/transfer-optimization.md).

Font, bundle and menu prefetch measurements are documented in [docs/homepage-optimization.md](docs/homepage-optimization.md).
