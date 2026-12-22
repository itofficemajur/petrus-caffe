# Petrus Caffe — agent instructions

## Scope and conventions

- Work only in `petrus-caffe`. The adjacent `petrus-ordering` project is separate.
- Stack: Next.js App Router, strict TypeScript, Chakra UI v3, next-intl, Contentful and Vercel. Read README.md and docs/architecture.md before changes. Do not change the stack without a concrete reason.
- English is mandatory for maintained folder/file names, internal route keys, identifiers, comments, developer documentation, configuration descriptions and diagnostic messages. Use descriptive kebab-case names while preserving framework conventions.
- Visitor-facing text and public URL slugs remain localized. Brand names, locale codes, original assets and captured migration documents are source data; preserve their original filenames and provenance. Do not translate source evidence or user content to enforce development-language rules.
- Server Components are the default. Add `use client` only for interactions and UI providers. Do not introduce MUI, Tailwind or a parallel styling system.
- Keep the restaurant identity, real photographs and responsive behavior. Do not invent addresses, prices, reviews, opening hours or reservation behavior.

## Localization and routes

- Supported locales: sr, en, hu, de and ru. Serbian uses Latin script and is the default. Public page URLs always include a locale prefix.
- `/` always opens `/sr`, regardless of browser language or prior selections. Keep `localeDetection=false` and `localeCookie=false`. Language changes are manual.
- UI strings belong in src/messages with identical keys across all five languages. Business content will belong in Contentful. Use Intl/next-intl for dates, numbers and RSD, and fonts supporting Latin, Hungarian and Cyrillic characters.
- Use English internal routes: `/menu`, `/bar`, `/gallery`, `/contact`, `/order`, `/privacy-policy` and `/reservations`. Their translated public paths are defined centrally in src/i18n/pathnames.ts.
- Each known page must own src/app/[locale]/<internal-slug>/page.tsx and its own generateMetadata. The homepage uses src/app/[locale]/page.tsx. Do not restore a `[page]` dispatcher or central content-loading switch. `[...rest]` is only for 404s.
- getPageLocale in src/i18n/server.ts validates locale parameters. createPageMetadata in src/lib/seo/page-metadata.ts shares only SEO URL/robots handling. Titles, descriptions and content loading remain page-specific.
- Build public links through i18n Link/getPathname. Canonical, hreflang and sitemap entries must use translated public paths; do not concatenate a locale with an internal English key.
- Language switching must preserve the equivalent page, query string including repeated parameters, and hash. LanguageSwitcher uses getPathname with the Next router to preserve the untouched query/hash because the typed next-intl href object does not support a hash.
- Do not present machine translations as approved originals or silently substitute wrong-language business content. Preserve available captured translations and track completeness when connecting Contentful.

## Contentful

- Follow docs/architecture.md: structured models, strong validation and a friendly editing interface are required.
- Keep tokens on the server. Never use NEXT_PUBLIC credentials, log secrets or commit environment files.
- The Delivery adapter returns unknown data. Validate through model-specific Zod schemas and typed mappers before rendering, with pagination for collections.
- Add separate CMS server loading through the menu and bar pages. Do not introduce fake CMS functions, invented data or silent fallbacks. PendingPage is temporary presentation only.
- Distinguish missing configuration, missing content and API failures.
- Preview must validate an authenticated secret and allowed local redirect paths, enable Draft Mode, use the Preview API and bypass public caches. Never put drafts in the public cache.
- Validate webhook secrets before invalidating content. Changes to referenced entries/assets must also invalidate dependent pages.
- Version content-model migrations and start in development. Do not destructively change production models or delete content without authorization.
- Do not claim that CMS loading, preview, webhooks or deployment are complete until configured and verified.

## Chakra and styling

- Read docs/theme.md. Use Chakra primitives from @/components/ui/chakra: Box, Flex, Grid, Text, Heading, Link, Button, IconButton, Drawer and other library components.
- Do not author native div/span/p/a/button/nav/section/header/footer/main/h1–h6/address/br elements or hand-drawn SVG icons. Preserve semantic HTML through as/asChild, such as Box as="header" or Heading as="h1".
- Every UI file owns a semantic const style object, for example style.header.container and style.header.button. Reference it using sx={style.header.button}. No inline objects, style/css props, authored CSS/CSS Modules, separate .styles.ts files or visual class-name APIs.
- Chakra v3 renamed sx to css. The typed adapter in src/components/ui/chakra.tsx forwards refs/asChild/props and maps sx to css. Do not downgrade Chakra, use v2 APIs or forward sx to the DOM.
- Preserve optimized Next images and localized links through Box/Link asChild. Keep image dimensions, sizes and accessibility intact.
- Use react-icons with Chakra Icon. Original logos and decorative graphics remain image assets. Necessary native document html/head/body, metadata tags and EmotionRegistry's technical style insertion are exceptions to the UI rule.
- Keep raw HEX values in src/theme/palette.ts. Components use semantic tokens or generated variables. Preserve the captured header/footer palette and overlays; other palette values remain provisional. Do not add dark mode without an agreed design.
- The central system in src/theme/index.ts controls colors, fonts, spacing, focus, global reset and keyframes. Do not restore defaultSystem in the provider.
- Check src/theme/recipes.ts before copying shared styles. Use Chakra v3 defineRecipe/theme.recipes for component variants and textStyles for typography. Do not use v2 defineStyleConfig/extendTheme.
- Activate recipes with unstyled={false} and variant/size props. Local style objects keep placement and specific differences; do not duplicate recipe styles or move page layouts into globalCss.
- Register keyframes in the theme and reference their names from sx. Do not put unsupported inline @keyframes in component style objects.
- Hover transitions use 0.3s ease. Preserve smooth scrolling, focus visibility and prefers-reduced-motion exceptions.
- Run npm run theme:typegen after changing tokens, recipes or keyframes. Verify interactive states and contrast.

## Shared layout and navigation

- The locale layout owns the header/footer and a single main#main-content. Do not duplicate them in individual pages.
- Mobile food navigation opens a left Chakra Drawer; site navigation opens a right drawer. Preserve focus trapping, Escape, focus restoration, scroll lock and closing after navigation or desktop resize.
- Original logos, mobile artwork and flags are local assets in public/images/home. Confirmed contact/opening-hours/social data live in src/config/site.ts until validated Contentful settings replace them.
- Use SocialLinks or SocialLink from src/components/shared/social-links.tsx rather than duplicating icons. Group variants are footer/contact; individual platforms are instagram/facebook. URLs live only in restaurant.social.
- The order links in the header, footer and mobile menu use restaurant.orderUrl, the confirmed external service.
- Sitemap entries come from indexablePaths. At the owner's explicit request all eight existing local pages are indexable in five languages: 40 public URLs, including pending content. Do not include external services, 404s, spam URLs or invented lastmod timestamps.
- Unknown pages return HTTP 404 and noindex with the shared shell. Keep the localized catch-all and global-not-found behavior. dynamicParams=false on the locale layout preserves the global 404 for invalid first segments.

## Migrated pages and performance

- Read docs/wordpress-migration.md. Preserve the confirmed source homepage and do not restore a technical placeholder.
- src/content/home.json contains the original five-language homepage snapshot. Import it into structured models when connecting Contentful; it is not a silent fallback for CMS errors.
- Photograph/slideshow order lives in src/content/home-media.ts and provenance in migration/home-assets.json. Do not hotlink WordPress photographs.
- Preserve manual slideshow controls, hover/focus pause, intersection/visibility optimization and reduced motion.
- Keep dev/build --webpack flags because of the confirmed Emotion/Turbopack hydration issue. Do not hide errors with suppressHydrationWarning. Reference: https://chakra-ui.com/docs/get-started/frameworks/next-app#hydration-errors-turbopack.
- Provider must stay inside the per-request EmotionRegistry. Preserve Emotion's -global markers and never share the server cache between requests.
- Do not restore background-attachment: fixed: it paints on every scroll frame. ReservationBanner owns a transform-only CSS scroll timeline with static mobile/unsupported-browser and reduced-motion fallbacks. Do not introduce scroll hijacking, per-frame React renders or a dependency on HomeMotion.
- Reuse ReservationBanner from src/components/sections/reservation-banner.tsx on multiple pages rather than copying its markup or adding home-specific global styles.
- Contact uses src/components/contact/contact-page.tsx and original translations/SEO in src/content/contact.json. Do not restore its placeholder. The source has no form; email delivery is not connected. The original public Google Maps iframe is rendered through Chakra Frame.
- Privacy uses src/components/privacy/privacy-page.tsx and original translations in src/content/privacy.json. Do not restore a placeholder, rewrite legal clauses or invent revision dates. Its UI strings use the Privacy namespace in all five locales. Keep stable section IDs across language changes.
- Captured HTML/CSS, original media, font licenses and generated files are reference/external artifacts. Never execute captured WordPress scripts or inject arbitrary source HTML into the app.

## Quality and delivery

- Preserve semantic structure, keyboard access, visible focus, contrast, reduced motion and meaningful alt text. Target WCAG 2.2 AA.
- Optimize photographs through next/image with explicit dimensions/sizes and minimal client JavaScript.
- Use the existing Prettier/ESLint settings. Keep readable multiline JSX, clear names, small cohesive functions and braces on all control-flow branches. Avoid dense statements and deeply nested ternaries. Comments explain reasons or constraints, not obvious code.
- Prettier handles formatting; ESLint checks quality and import ordering. Do not add eslint-plugin-prettier or conflicting formatting rules. Python scripts keep four-space indentation.
- Before delivery run npm run fix, npm run check and npm run build. For layout/routing/UI behavior run relevant npm run test:e2e checks across all five languages, root redirection and invalid locales. Do not add tests that only mirror low-impact implementation details.
- Browser tests use installed Google Chrome. Bind the test server to localhost and use localhost as baseURL. Next 16 normalizes explicit 127.0.0.1 rewrite hosts to localhost, causing a localized-route redirect loop (#94745). Do not remove translated paths to hide this issue.
- Use roles/data-component/data-slot in browser tests rather than generated Emotion classes.
- Vercel Root Directory is petrus-caffe for the parent repository, or the root for this repository alone. Separate Preview/Production credentials. Set a real NEXT_PUBLIC_SITE_URL before deployment.
- Localized SEO includes metadata, canonical, hreflang, sitemap, robots and eventually Restaurant JSON-LD from validated business data. Do not invent schema facts.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

- Keep siteConfig.allowIndexing=true unless the owner changes that instruction. All existing public pages remain indexable. robots.txt, sitemap and canonical/hreflang URLs must share this app's configured origin (NEXT_PUBLIC_SITE_URL, then VERCEL_URL, then localhost). Do not restore a hardcoded legacy-domain fallback or block /_next/ rendering assets. Do not claim that local robots changes have modified the live WordPress site or search-engine indexes.

- Internal header, footer and mobile-drawer navigation uses NavigationLink from src/components/shared/navigation-link.tsx. It compares locale-independent internal paths and supplies aria-current="page". Parent Chakra style objects render current links with shell.gold. Preserve external ordering/telephone behavior and do not mark external actions as current local pages.

- Gallery is implemented in src/components/gallery with 20 local original photographs and five-language SEO in src/content/gallery.json. Preserve source order, 3/2/1 responsive columns, 10px gaps, 3:2 crops and the accessible lightbox. Keep keyboard/Escape/swipe controls, zoom/fullscreen, focus restoration and local media. Do not restore its placeholder or hotlink WordPress assets.
- Footer desktop typography and geometry follow measured source values recorded in migration/source/gallery: 18px headings, 14px contact, 15px hours, 14.4px navigation, 12px copyright, equal columns and an 80% logo. Preserve its measured ornaments/spacing, active gold links, mobile visibility and readable tablet/mobile stacking.

- Gallery initially mounts exactly nine eager thumbnails. IntersectionObserver loads subsequent responsive rows only as they enter the viewport; preserve reserved 3:2 geometry, centered opacity/scale reveal, keyboard loading and reduced-motion/unsupported-browser fallbacks. Gallery overlay uses a deliberate 0.5s ease transition.

- Reservations owns src/app/[locale]/reservations/page.tsx, source content in src/content/reservations.json and UI in src/components/reservations. Preserve localized URLs, local background, source grid/spacing and all four localized reservation entry points. Telephone contact links remain tel links. The form sends through the validated server-side Brevo integration in docs/reservation-email.md. Use rezervacije@petruscaffe.com as sender; stage sends to Igor and production to the reservations inbox. Show success only after Brevo acknowledges the request, and never imply booking confirmation. Live inbox delivery requires configured Brevo credentials and a verified sender. ReservationBanner showAction=false is used for the final decorative photograph on this page.

- Footer ornaments match the original 20px square image viewport, with 10px/7px/8px gaps for contact/hours/navigation. Footer social icons use the original Font Awesome glyphs inside 25px viewports; retain 50px click targets. Address links in footer/contact use restaurant.directionsUrl, opening Google Maps directions to the named Petrus Caffe listing in Modene, Novi Sad in a new tab with noopener noreferrer. Keep the destination centralized and preserve existing displayed source addresses.

- Reservation fields use ReservationDatePicker (Chakra DatePicker, localized calendar with ISO form value) and ReservationTimePicker (Chakra Popover/RadioGroup, 24-hour HH:mm with explicit confirm/cancel). Preserve full-field click, keyboard navigation, Escape/outside dismissal, focus return, native required validation, manual entry and mobile viewport fitting. Serbian calendar uses sr-Latn-RS. Do not restore browser-native date/time popups or invent availability rules.

- All reservation fields share the reservationField layer style in src/theme/index.ts: identical padding, 40px control height, square corners, typography and gold focus borders. Keep per-file sx objects referencing the layer style, with only genuine differences such as textarea height or open-state borders. Guest count uses Chakra NumberInput with gold Lucide steppers, positive integer validation and a minimum of one; do not restore browser-native spinner widgets.

- Homepage hero retains the source's 90% viewport height and centered cover photograph. At the owner's request, center the ornament horizontally and vertically within the hero and scale it fluidly with viewport width and height, capped at 400px. Keep it contained on short and landscape screens. This supersedes the original captured width-relative offsets and fixed breakpoint sizes. The hero has no visible text overlay; its accessible H1 follows the localized full restaurant SEO title.

- Production builds use a fresh ignored server-only Contentful snapshot, generated by npm prebuild. Public menu routes and both parallel slots use finite generateStaticParams, dynamicParams=false and no periodic revalidation. Vercel Production requires master; Preview/Development requires stage. Preview deployments also require rebuilds for published changes; local next dev reads stage with no-store. Do not restore runtime CMS fetching or hourly ISR. See docs/static-delivery.md.
- Bar promotional blocks use the seven original local photographs in `src/content/bar-media.ts`, with provenance in `migration/bar-feature-assets.json`. Preserve their 3/2/2 source order and reuse `MarbleFeature`/`PhotoSlideshow` with the owner's 3-second timing and existing small zoom, pause and reduced-motion behavior. Do not replace these with repeated hero imagery. Product photograph fields remain separate CMS content.
- All public menu entry links (header, footer, mobile navigation and home feature) open the shared `menuEntryHref` breakfast category directly. `/menu` is only a localized permanent redirect to breakfast and is excluded from `indexablePaths`; do not restore a standalone menu index. Keep the header's food item active throughout the menu subtree.
