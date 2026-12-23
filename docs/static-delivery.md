# Static delivery and infrastructure costs

## Findings and implementation

The previous local build prerendered 45 routes and **zero menu entry routes**.
The catch-all accepted arbitrary paths (`dynamicParams=true`) without
`generateStaticParams`. A one-hour Data Cache could reduce CMS requests but could
not pre-generate missing HTML/RSC. Hourly layout/page/sitemap revalidation also
required ongoing regeneration; stage no-store reads opted the shared shell out
of the Full Route Cache. Invalid paths, legitimate navigation, RSC requests and
prefetches could therefore reach rendering. Request counts alone do not identify
bots: production access logs were not available for attribution.

`npm run build` now runs `scripts/snapshot-contentful.mjs` first. It deletes the
previous snapshot, waits 30 seconds by default, fetches published active menu/bar
roots and paginated category/product/drinkGroup/drink collections with their
assets, and writes `.contentful-build/content.json`. Six Delivery requests are
needed when each collection fits one page; further pages add requests. Fetching
collections avoids the CMS include-depth limit. Existing model-specific Zod
mappers validate and normalize the snapshot before rendering. Missing roots,
unresolved published references, cycles, duplicate slugs and invalid fields fail
the build rather than publishing a fallback catalog. Generated CMS data is ignored
by Git and never placed in public assets. Tokens are never written to the snapshot.

Both the implicit children slot and parallel header slot generate the same finite
menu route set. Traversal includes every reachable active category/product with
its complete localized path, including noIndex entries, and skips incomplete
translations. Known regrouped legacy URLs are also prerendered as redirects.
`dynamicParams=false` rejects unlisted URLs without runtime CMS resolution.
The shared layout, menu page and sitemap use literal `revalidate=false`.
Cache Components remain disabled; installed Next 16.5.1 supports this configuration.
No force-static override hides accidental dynamic dependencies. The npm postbuild guard inspects the manifest and HTML/RSC files and fails if menu output is dynamic, incomplete, periodically revalidated or has fallback rendering.

All production-mode CMS reads use the snapshot; the Delivery adapter explicitly
rejects production runtime use. React memoization shares reads within renders;
there is no public hourly Data Cache or ISR dependency. The Full Route Cache
contains complete HTML/RSC. Next's client Router Cache still helps navigation;
menu/category/product/language links disable automatic prefetch to reduce
speculative requests. Header food links disable prefetch; other primary navigation
retains it. Accordion behavior and the compact localized navigation/current-entry
language index remain intact. The complete catalog stays on the server.

CMS photographs use Contentful's own responsive width/quality WebP transformations
with default aspect-ratio-preserving resizing and a 4000px cap. Local photographs retain Next's image optimizer.
Lightbox warming uses the identical loader to avoid duplicate transformations.
Menu/Bar variable fonts no longer preload; original WOFF2 files, font faces,
root font preloads and typography are preserved. The existing split Chakra
adapters, package-import optimization and per-request Emotion cache remain.

The proxy already excludes extension-bearing resources, API, `_next` and `_vercel`
requests. Locale negotiation and cookies are disabled. It remains necessary for
translated path rewrites and Serbian root redirect. Existing query-spam HTTP 410
handling is retained. No runtime CMS-based proxy registry was added: finite route
fallback rejection provides that protection without expanding proxy bundles.
Query parameters do not create a menu rendering dependency. Do not strip RSC
headers or `_rsc` parameters at the firewall: that can break client navigation.

## Environment contract

- Vercel Production: `CONTENTFUL_ENVIRONMENT=master`, a Delivery token restricted
  to master, `NEXT_PUBLIC_SITE_URL` set to the approved canonical origin (the current live site redirects to `https://www.petruscaffe.com`), Node 26, Next.js preset,
  build command **npm run build** (not `next build`), and correct repository root.
- Vercel Preview/Development: environment `stage`, separate stage-only token,
  preview origin and stage reservation settings. A mismatched environment fails.
- Local `npm run dev` always reads stage with no-store on refresh.
- Local `npm run build` uses the explicitly configured environment, default stage,
  permitting production-mode verification without silently selecting master.
- Preview deployments are static and require a rebuild for CMS updates. This
  avoids unsupported environment expressions in route configuration exports.
- Never promote a stage-built preview artifact directly to production; rebuild
  on main with production variables. Runtime environment checks cannot replace
  rebuilding HTML that already contains stage content.

Do not cache `.contentful-build` independently or bypass npm prebuild. Failed CMS
fetches remove the old snapshot and stop the build. Reusing Vercel dependency/build
caches is safe because prebuild fetches fresh inputs independently of Next's Data
Cache. A snapshot freezes one build's inputs but is not a transactional CMS export;
avoid editing the graph midway through a production build.

## Manual deploy-hook setup

No external configuration, deployment or firewall change has been performed.

1. In Vercel Project Settings → Git, confirm Production Branch **main**. Under
   Deploy Hooks create `Contentful master publish`, branch **main**. Keep the URL
   private in Contentful webhook settings or an approved secret store. Never put
   it in source, browser variables, documentation, logs or client code.
2. In Contentful Settings → Webhooks create a POST webhook to that private URL.
   Select only Entry.publish, Entry.unpublish, Entry.delete. Do not select save,
   auto_save, create, draft edits or wildcard events. Use the filters below.
3. The current implemented content type IDs are menu, category, product, bar,
   drinkGroup and drink. Add siteSettings/openingHours only if those actual models
   exist and feed this application; current restaurant settings are source code.
   Never include newsletter/subscriber content types.
4. Create a separate asset webhook for Asset.publish, Asset.unpublish, Asset.delete
   with environment=master and an explicit ID allowlist of referenced menu/bar
   assets. Assets have no content type. Maintain this list when editors add new
   photographs. If master contains exclusively this site's relevant media, an
   environment-only asset hook is a simpler documented choice; otherwise it
   rebuilds unnecessarily for unrelated media. A static ID list requires ongoing
   editor maintenance and cannot automatically discover new references.
5. For stage automation create a second Vercel hook for the actual stage branch
   and duplicate the entry/asset hooks with environment=stage, stage-only tokens
   and preview variables. Do not point a stage webhook at the main hook.

Entry filter configuration (Contentful Management API shape; URL omitted):

```json
{
  "topics": ["Entry.publish", "Entry.unpublish", "Entry.delete"],
  "filters": [
    { "equals": [{ "doc": "sys.environment.sys.id" }, "master"] },
    {
      "in": [
        { "doc": "sys.contentType.sys.id" },
        ["menu", "category", "product", "bar", "drinkGroup", "drink"]
      ]
    }
  ]
}
```

For the asset hook use the same environment filter and an `in` filter on `sys.id`
containing real referenced asset IDs. Explicit environment filters also matter for
environment aliases. Test publish, unpublish and delete deliveries in stage first,
including their tombstone payload filters. Remove references before unpublishing
or deleting linked content; unresolved active references intentionally fail builds
and leave the previous deployment live.

Contentful Delivery propagation is eventually consistent. The configurable
`CONTENTFUL_BUILD_DELAY_SECONDS` (0–300, default 30) reduces the race but does not
prove a particular event version reached the CDN. Verify the published result;
retrigger if needed. A strict event-version guarantee needs an authenticated
receiver that polls for the expected publishedVersion, which is not implemented.

Direct deploy hooks do not provide application-level event deduplication or
batching. Duplicate deliveries and bulk publishes can trigger redundant builds.
For a large editorial batch, temporarily disable the Contentful hooks, finish
publishing, wait for Delivery propagation, trigger one rebuild privately and
re-enable hooks. No additional queue, database or paid relay is introduced.

References: [Vercel deploy hooks](https://vercel.com/docs/deploy-hooks),
[Contentful filters](https://www.contentful.com/developers/docs/extensibility/webhooks/filters/),
[Delivery propagation](https://www.contentful.com/help/faq/webhooks/),
[webhook delivery and duplicates](https://www.contentful.com/developers/docs/extensibility/webhooks/overview/).

## Remaining runtime and optional cost controls

The reservation POST API must validate submissions, run BotID checks and deliver
through Brevo. Its no-store behavior remains. No email is sent by static build
verification. The localized unknown-page catch-all may still run to render a 404;
its catalog reads are deployment-local, never CMS requests. Local images may
invoke Vercel Image Optimization on transformation misses. Locale proxy execution
is still needed on public navigation. Analytics and Speed Insights remain enabled;
BotID remains scoped to reservation POST. Review paid Observability retention and
sampling in Vercel separately; no dashboard setting was changed. Removing either
analytics service reduces visibility and requires an explicit product decision.
The contact map is already lazy loaded; gallery originals load on lightbox use.

Review production logs before applying firewall rules. Group by path, status,
user agent, IP, query keys, RSC/prefetch headers, deployment and cache status.
Measure invalid menu paths versus known routes, repeated random slugs and
legacy WordPress probes. Inspect cache misses separately from total invocations.

Recommended firewall candidates for review: block confirmed unused `/wp-admin`,
`/wp-login.php`, `/xmlrpc.php`, `/goods.php` probes; preserve any approved historical
redirects/uploads. Reject the already-confirmed `items/NUMBER.shtml` query spam
upstream where possible. Rate-limit persistent invalid-path abuse only after
observing normal traffic. Use Vercel's verified-bot identity rather than trusting
user-agent strings; preserve Googlebot, Bingbot and OAI-SearchBot. Do not apply
broad country blocks, universal query rejection or blanket bot challenges.
No production firewall rule is created by this change.

## Measurement protocol

The baseline was an existing local build, not a controlled fresh build under the
same CMS environment; it had 45 prerendered routes, zero menu entries and
1,784,899 total emitted client JavaScript bytes. Total emitted JS is not per-page
transfer. Record final manifest counts, route HTML/RSC sizes, client asset sizes
and elapsed build time from the new build below. No before measurements exist
for comparable HTML/RSC, images, fonts, requests per page or build duration.

After an approved deployment repeat GETs for each representative localized URL
and inspect `x-vercel-cache`, `cache-control`, `age` and encoded `content-length`.
Check both HTML and actual browser RSC requests; do not invent an RSC URL/header
combination that the router does not use. Local `next start` cannot establish
Vercel CDN HIT behavior, origin transfer or billing savings. Compare a matched
24-hour production period after rollout with the reported 124k invocations/day,
controlling for traffic and crawlers. Public menu rendering invocations and CMS
requests should approach zero for generated routes; proxy, APIs, 404s and image
processing remain. No percentage or dollar savings can be claimed yet.

## Recorded verification

Two consecutive read-only GETs to the existing live breakfast URL returned HTTP
200, `x-vercel-cache: MISS`, `age: 0`, and
`cache-control: private, no-cache, no-store, max-age=0, must-revalidate`.
Neither response supplied content-length. This is evidence of the deployed page
being uncached; it does not establish why individual visitors/bots requested it.
These are **before-deployment** observations, not results from the new code. Verify the live deployment SHA and production Contentful environment in Vercel: no-store behavior can reflect deployed code or environment configuration that differs from the local repository.

The final Node 26 production-mode local build contained 1,010 prerendered routes, including
965 menu routes (193 per locale): 745 content pages and 220 HTTP 308 legacy
redirects. Every menu entry had `compute=static`, `response=complete`,
`initialRevalidateSeconds=false`; the catch-all's fallback was false. Bar, home
and sitemap were also complete static outputs. The snapshot is included in server
file tracing and no CMS credential variable names appeared in emitted client JS.

Representative final local artifact sizes (raw / gzip bytes; these are files,
not observed CDN transfer sizes):

| Route                             |             HTML |              RSC |
| --------------------------------- | ---------------: | ---------------: |
| Serbian home                      | 188,915 / 32,690 |  59,762 / 12,813 |
| Serbian breakfast                 | 241,903 / 37,644 |  87,384 / 15,016 |
| Serbian English-breakfast product | 187,689 / 31,428 |  58,417 / 11,775 |
| Serbian Bar                       | 920,587 / 80,799 | 572,279 / 40,480 |

Bar still has a large RSC payload because it renders the whole published offer.
Further section-scoped server rendering/serialization review is an opportunity;
no invented before/after reduction is claimed. Chakra's repeated styled markup
also accounts for substantial HTML. Retaining the design and existing architecture
was prioritized over an unrelated styling rewrite.

A representative English-breakfast CMS photograph measured 45,440 bytes in its
original WebP and 30,560 bytes at 640px/quality75 WebP (32.7% less than the original).
The transformed response was HTTP 200 image/webp, 640×427, with max-age=31536000.
This does not measure savings relative to the previous Next optimizer, which
already resized images; the main change is moving transformation delivery away
from Vercel. Responsive widths, lazy loading and local image optimization remain.

| Metric                      | Before                                               | After / status                                                    |
| --------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------- |
| Function invocations        | Owner-reported ~124k/day                             | Requires post-rollout billing observation                         |
| Fluid CPU / memory          | Owner-reported $3.86 / $0.44                         | Requires comparable deployed traffic                              |
| Fast Data / Origin Transfer | Owner-reported $2.49 / $0.53                         | Requires comparable deployed traffic                              |
| CDN requests per page       | Not measured                                         | Prefetch disabled on catalog/language links; no claimed count     |
| Total emitted client JS     | 1,784,899 bytes                                      | 1,786,380 bytes (+1,481); total assets are not per-page transfer  |
| HTML / RSC                  | Comparable baseline unavailable                      | Representative artifact sizes above                               |
| Font transfer               | Not measured                                         | WOFF2 retained; scoped variable preloads disabled                 |
| Image transfer              | No matched page baseline                             | Representative original/transformed comparison above              |
| Runtime Contentful requests | Live route uncached; exact request count unavailable | Zero by production adapter guard and static snapshot architecture |
| Prerendered routes          | 45; zero menu entries                                | 1,010; 965 menu entries including 220 redirects                   |
| Build duration              | Comparable baseline unavailable                      | 129 seconds including the 30-second propagation wait              |

Environment mismatch checks rejected production+stage, preview+master and
development+master before any CMS access. The initial optimization verification used stage only. Subsequent read-only master
and adapter-mode checks are recorded in production-build-verification.md. CMS
content has not been modified.

The final build emitted 548,609 gzip bytes across all client JavaScript assets.
The small JavaScript increase comes with the explicit CMS image-loader boundary;
no client-bundle reduction is claimed. The observed live menu preloaded four font
files; the new output preloads two root WOFF2 faces (75,024 bytes). Scoped variable
faces remain available through CSS, so a lower preload count is not a measured
reduction in total font transfer.

## Changed files

The following files implement or document this change. `next-env.d.ts` was
regenerated by Next for production build types. The old hourly-cache test was
replaced with CDN image verification; static artifact and complete URL coverage
are checked in static-delivery.spec.ts. No dependencies were added or upgraded.

```text
.env.example
.gitignore
.prettierignore
AGENTS.md
README.md
docs/architecture.md
docs/static-delivery.md
eslint.config.mjs
next-env.d.ts
package.json
scripts/snapshot-contentful.mjs
scripts/verify-static-delivery.mjs
src/app/[locale]/@header/menu/[...segments]/page.tsx
src/app/[locale]/layout.tsx
src/app/[locale]/menu/[...segments]/page.tsx
src/app/sitemap.ts
src/components/bar/bar-content.tsx
src/components/layout/language-switcher.tsx
src/components/menu/menu-category-content.tsx
src/components/menu/menu-navigation.tsx
src/components/menu/menu-product-card.tsx
src/components/menu/menu-product-detail.tsx
src/components/menu/menu-product-image.tsx
src/components/menu/menu-view.tsx
src/components/shared/contentful-image.tsx
src/components/shared/navigation-link.tsx
src/lib/bar/bar.server.ts
src/lib/contentful/cache-policy.ts
src/lib/contentful/client.ts
src/lib/contentful/snapshot.server.ts
src/lib/media/contentful-image-loader.ts
src/lib/media/preload-images.ts
src/lib/menu/legacy-paths.ts
src/lib/menu/menu.server.ts
src/lib/menu/static-params.server.ts
src/theme/bar-font.ts
src/theme/menu-font.ts
tests/bar.spec.ts
tests/contentful-cache.spec.ts
tests/contentful-images.spec.ts
tests/static-delivery.spec.ts
tests/seo.spec.ts
```

## Initial optimization checks

- `npm run fix` and `npm run check`: formatting, ESLint and strict TypeScript.
- Complete Node 26 production-mode build and postbuild static-output guard passed
  in 129 seconds, using fresh published **stage** content.
- Full Playwright run: 144 tests passed; five existing homepage canonical tests
  failed because they hardcoded the production domain. Those tests now check the
  configured sitemap origin and all five passed on the focused rerun. Thus all
  149 checks are covered across the full run and focused rerun, with no remaining
  failure. No application canonical configuration was changed to satisfy a test.
- Every one of the 965 generated menu URLs was requested successfully in
  production mode, including automatic following of known 308 redirects. Invalid
  menu paths returned 404; existing spam 410s and invalid locale behavior passed.
- All five languages passed layout, mobile drawer, menu image/lightbox,
  language-switch query/hash, Bar, reservation validation/mocked delivery and SEO
  checks. No real reservation email was sent.
- Two local breakfast HTML GETs returned `x-nextjs-cache: HIT`,
  `Cache-Control: s-maxage=31536000` and `Content-Length: 241903`.
- A real browser navigation from breakfast to soups returned an RSC HTTP 200,
  `x-nextjs-cache: HIT`, `Cache-Control: s-maxage=31536000` and 59,779 decoded body
  bytes. No content-length, age or x-vercel-cache was present for that local RSC
  response; these are not Vercel CDN measurements.
- An illustrative fresh desktop breakfast visit (1440×1000, observed 500ms after
  fonts were ready) made 64 browser requests, including 16 RSC requests and zero
  Contentful Delivery requests. Primary navigation still prefetches intentionally;
  this is a local sample, not a CDN billing count or a before/after reduction.
- Desktop/mobile screenshots were inspected and saved to the ignored
  `test-results/cost-audit` directory with the browser cache observations.

Production rollout, master-content verification, deploy-hook configuration,
verified-bot firewall review and a matched post-rollout billing comparison remain
manual. Neither production nor external service settings were modified.

## Runtime snapshot packaging

`next.config.ts` explicitly includes `.contentful-build/content.json` through
`outputFileTracingIncludes` for every application server route (`/*`). This keeps
the deployment snapshot in Node.js function packages even when automatic tracing
would omit it. Files are resolved from the Next.js project root, matching the
server loader's `process.cwd()` path. The snapshot stays outside public assets.

The postbuild guard resolves each `.next/server/app/**/*.nft.json` file's entries
and requires the exact snapshot file in every application runtime server trace.
Fully static outputs are excluded from this check because Next intentionally
skips custom tracing includes for files that need no runtime function. Missing
or empty snapshot output, missing traces or an omitted file fail the build.
This covers runtime localized 404s and other Node.js handlers. Edge/proxy runtimes
do not use this filesystem loader; they must not import the snapshot module.
Actual Vercel package execution still requires an approved deployment smoke check.

## Deployment-adapter artifact layout

The earlier artifact checks assumed the conventional self-hosted file layout.
Vercel adapter builds use source-scoped `route-cache` artifacts instead. The
verifier now resolves canonical page ownership and reads the matching build
layout while retaining mandatory HTML/RSC, static-classification and snapshot
packaging checks. See [production build verification](production-build-verification.md)
for the master-data reproduction and regression coverage.
