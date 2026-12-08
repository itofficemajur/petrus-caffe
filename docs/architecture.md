# Architecture and CMS plan

The stack is Next.js App Router, strict TypeScript, Chakra UI v3, next-intl, Contentful and Vercel. All maintained development artifacts use English naming and prose; visitor-facing content and URLs remain localized.

Chakra supports the custom restaurant identity and accessible interactive primitives. Editors will use Contentful rather than a custom CMS administration application. MUI remains outside the chosen stack; the choice does not imply an automatic performance advantage.

## Current implementation

The project has home, gallery, contact, privacy and reservations content in five languages, a shared header/footer, accessible mobile drawers, localized/global 404s, robots and sitemap routes, local media and fonts, and a server-only Contentful Delivery adapter. Content currently comes from explicit migration snapshots, not from Contentful.

Each known page owns an async Server Component and `generateMetadata` in `src/app/[locale]`: the root page plus `menu`, `bar`, `gallery`, `contact`, `order`, `privacy-policy` and `reservations`. The catch-all route only renders 404s. Shared helpers validate locale parameters and generate canonical/hreflang metadata; page-specific loading stays in each page.

English internal route keys map to translated public URLs through `src/i18n/pathnames.ts`. The default entry is always `/sr`, with browser-language detection and locale cookies disabled. Manual language changes preserve the equivalent page, query string and hash.

All 40 existing public URLs are indexable and included in the sitemap at the owner's explicit request, including pending menu, bar and order content. Do not add nonexistent pages, spam URLs or external ordering services to the sitemap.

The Contentful editor setup, validated content mapping, authenticated preview, webhook invalidation and Vercel deployment remain incomplete. Do not describe these integrations as finished before configuring and verifying them.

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

Webhook requests must validate their secret before invalidation. Changes to referenced entries/assets must invalidate dependent pages too. Verify the installed Next.js revalidateTag API before implementing handlers. The existing 300-second Delivery cache is a fallback, not a substitute for correct invalidation.

## Implementation and deployment sequence

1. Select and verify the development Contentful environment, locale codes, permissions and plan limits.
2. Create versioned content-model/editor migrations with grouped fields, validation, help text and controlled references. Start in development; do not destructively change production models or delete content without authorization.
3. Import confirmed snapshots and assets, then implement schemas, mappers, pagination and published-content loading per locale.
4. Implement authenticated draft preview, followed by a validated webhook covering linked entries and assets.
5. Configure Vercel with Node 22 and separate Preview/Production variables and CMS environments. Use `petrus-caffe` as Root Directory for a parent repository, or the root for this repository alone.
6. Verify responsive layouts, keyboard access, preview isolation, five-language SEO, all public URLs and refresh after content publication. Deploy only when the destination project and domain are defined.

Architecture references:

- https://chakra-ui.com/docs/get-started/frameworks/next-app
- https://next-intl.dev/docs/routing/setup
- https://www.contentful.com/developers/docs/tutorials/general/setting-locales/
