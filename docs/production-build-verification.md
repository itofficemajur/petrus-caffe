# Production static-artifact verification fix

## Root cause

The verifier assumed every menu URL had a physical file at
`.next/server/app/<locale>/menu/<segments>.html`. That is the conventional
self-hosted build layout, not the layout used when Next 16.5.1 builds with a
deployment adapter.

In `next/dist/export/worker.js`, `useScopedBuildArtifacts` is enabled when
`adapterPath` is set for a normal production build. Next writes HTML, RSC and
metadata beneath `.next/server/route-cache/APP_PAGE/<source-owner>/$/<URL>`.
The opaque source-owner namespace separates the main page from parallel slots.
The official Vercel adapter uses that same canonical source selection and cache
key to find the prerendered response before packaging it for deployment.

Consequently, setting only `VERCEL_ENV=production` does not reproduce Vercel's
output layout. A deployment-adapter build is required. The previous stage-only
verification missed this difference. No Contentful data or static-rendering
configuration needs to change to fix the failure.

## Reproduction with published master

The failure was reproduced locally with Node 26.15.0, installed Next 16.5.1,
`VERCEL=1`, `VERCEL_ENV=production`, `NOW_BUILDER=1`, `CI=1`,
`CONTENTFUL_ENVIRONMENT=master`, and the canonical origin
`https://www.petruscaffe.com`.

The official `@next-community/adapter-vercel@0.1.0-beta.49` and its normally
Vercel-supplied `@vercel/build-utils@15.14.0` were installed only in `/tmp`.
`NEXT_ADAPTER_PATH` selected that temporary adapter. No application dependencies,
lockfile, committed adapter configuration or external services were changed.
This is a local build/package reproduction, not a deployment or a claim about
the exact adapter version used by the failed hosted build.

The unmodified verifier failed with the identical error:

```text
ENOENT: no such file or directory, stat '.next/server/app/de/menu/asian-bistro.html'
```

The affected master entry is the active category `mxGI3xdrjoiElRJspGeWs`, reached
through `asian-bistro`, with the German title `ASIATISCHES BISTRO` and five child
references. It is a genuine content page, not a legacy redirect or a missing URL.
Its canonical owner is `/[locale]/menu/[...segments]/page`.

Both the conventional master build and adapter master build produced:

- HTTP status 200, `routeType=page`, `response=complete`, `compute=static`.
- `initialRevalidateSeconds=false` and catch-all `fallback=false`.
- 229,567 bytes of HTML and 77,818 bytes of full-route RSC for the affected page.
- 149 genuine menu pages and 44 legitimate legacy redirects per locale: 745
  content pages plus 220 redirects across all five languages.

In adapter mode those files exist under the source-scoped `route-cache` path,
while the path assumed by the old verifier does not exist. The adapter also
packages the page and full-route RSC as `.next/output/functions/...` prerender
fallback artifacts. These files are present before npm postbuild runs.

## Correct verification

`scripts/lib/static-artifacts.ts` reads the **built** configuration from
`.next/required-server-files.json` to select the conventional or adapter layout.
It uses the installed Next version's `createAppPageEntryLookup`,
`getRouteCacheKey` and `normalizePagePath` utilities, matching Next's own adapter
implementation. It does not duplicate the namespace algorithm, scan arbitrary
HTML for a matching suffix or accept a parallel header slot as page output.

For every generated menu response the verifier requires:

- Complete static page classification, no periodic revalidation and no fallback.
- Canonical page ownership and matching cache key in `.meta`.
- No postponed rendering state.
- Nonempty HTML **and** full-route RSC at the correct source-owned path.
- HTML byte size matching the prerender manifest when provided.
- Status 200 for content, or a valid internal redirect response. Every redirect
  must point to generated menu content in the same locale.

Missing files still fail the build. Redirects do not bypass HTML/RSC checks.
The existing snapshot inclusion checks for all Node.js runtime traces remain.
The snapshot lifecycle, route generation, `dynamicParams=false`,
`revalidate=false`, production CMS-fetch prohibition, canonical/alternate URLs,
localized slugs and existing redirect implementation are unchanged.

The published graph coverage test still traverses the validated menu independently
of the manifest and requires every reachable localized content page to exist and
have status 200. The HTTP test now checks redirect status and Location explicitly,
then checks the destination, rather than merely following redirects silently.

## Verification

Eleven focused regression cases cover both layouts, redirects, missing HTML/RSC/
metadata despite header-slot artifacts, incorrect ownership, postponed rendering,
fallback output, invalid redirects, empty HTML and dynamic classification.

Production builds and all-five-language HTTP/SEO checks are recorded after the
final verification run below. No production deployment or merge is performed.

### Recorded results

| Check                                                               | Result                                                                                      |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Conventional master build before the fix                            | Passed with the old verifier; affected HTML/RSC existed under server/app                    |
| Official-adapter master build before the fix                        | Reproduced the exact reported ENOENT after Next and adapter packaging completed             |
| Complete official-adapter master build after the fix                | Passed npm prebuild, Next build, Vercel packaging and npm postbuild                         |
| Complete conventional master build after the fix                    | Passed the same lifecycle using conventional artifacts                                      |
| Static coverage in both corrected builds                            | 745 content pages and 220 redirects; 149 content pages plus 44 redirects per locale         |
| Runtime snapshot packaging                                          | All 14 application runtime traces include the snapshot in both builds                       |
| Actual artifact removal checks                                      | Removing the affected master HTML or RSC caused verification to fail; restoring them passed |
| Production master HTTP / routing / SEO / artifact regression checks | 60 passed in 24.4 seconds                                                                   |

The 60 checks include all 965 menu URLs, raw redirect status/Location and valid
destinations, every reachable published localized menu node, all five languages,
query/hash-preserving language switching, canonical/hreflang and JSON-LD metadata,
root locale redirect, invalid locales, invalid menu paths and existing HTTP 410
spam protections. The 11 adversarial artifact cases are included in that total.

The final local `.next` output and ignored snapshot use master with production
settings. Local development remains configured to use stage. No route components,
CMS loaders, static parameter generation, locale mapping, metadata generation,
Contentful content, application dependencies or lockfile were changed.

Changed files:

- `scripts/verify-static-delivery.mjs`: resolve owned artifacts and distinguish
  content from validated redirects without weakening snapshot checks.
- `scripts/lib/static-artifacts.ts`: shared, strict conventional/adapter artifact
  reader based on the installed Next implementation.
- `tests/static-delivery.spec.ts`: graph coverage and explicit HTTP redirects.
- `tests/static-artifacts.spec.ts`: positive and adversarial artifact fixtures.
- `docs/production-build-verification.md` and `docs/static-delivery.md`: diagnosis,
  reproduction, measured results and correction of the earlier stage-only scope.
