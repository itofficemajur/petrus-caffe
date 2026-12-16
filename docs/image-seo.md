# Photograph SEO and delivery

Local photographs retain their original migration filenames, order and provenance.
`src/content/photo-descriptions.json` contains descriptions prepared from a visual review
of the photographs in Serbian, English, Hungarian, German and Russian. These new
translations are included for editorial review. `getPhotoDescription` maps the original
filename to its description and fails explicitly when a new informative photo lacks copy.
The gallery receives only the current language's descriptions; slides receive one
specific description per photograph. Decorative textures, emblems and banners keep empty
alt text. Hidden slides remain hidden from assistive technology through their parent.

The gallery still initially mounts nine eager thumbnails and loads later rows on scroll
or keyboard focus. Its full set of 20 original image URLs is included under every
localized gallery URL in the existing sitemap. Home, contact and Bar images are also
included under their respective pages. Menu image entries exclude explicitly hidden
photographs. Existing page URLs, canonical links, hreflang, redirects and spam handling
are preserved.

Home, Bar, gallery and contact metadata supply a representative original photograph,
localized image description and real dimensions to `createPageMetadata`. Open Graph and
Twitter use the same image. Existing localized page descriptions remain unchanged.

## Menu photo descriptions in Contentful

Optional `imageAltSR`, `imageAltEN`, `imageAltHU`, `imageAltDE` and `imageAltRU` fields on
`category` and `product` follow the existing explicit-language field convention. The
Delivery mapper validates them, and the visible image, lightbox and social metadata
prefer the current language's photo description. A missing or blank description uses
the translated entry title. A generic asset description is never substituted from a
different language.

The additive migration is `scripts/contentful-migrations/01-add-image-descriptions.cjs`.
It adds optional short-text fields with a 300-character maximum and editor help text.
It is prepared for review and has not been applied to any Contentful environment.
Apply it first in stage using an authenticated Contentful CLI, then populate descriptions
from the actual product photos and review them before applying it in production:

```sh
contentful space migration --space-id "$CONTENTFUL_SPACE_ID" --environment-id stage scripts/contentful-migrations/01-add-image-descriptions.cjs
```

This repository does not require Management credentials at runtime. Existing content,
menu descriptions and prices do not change when this optional feature is absent.

## Loading and measurement

The shared shell no longer mounts `CatalogImagePreloader`, `MenuProvider` or `BarProvider`.
It sends a compact navigation projection instead of the complete catalog. Opening a static
page does not warm photographs from unrelated routes. Hero images retain preload/high
priority. Below-the-fold menu/Bar photographs, feature slides and reservation banners use
native lazy loading with their responsive sizes. Gallery behavior remains nine initial eager
thumbnails followed by scroll/focus loading. Menu lightbox images still warm on pointer/focus
intent and load eagerly when opened. Feature slides mount their first image initially and prepare the next within 400px of
the viewport. Playback waits for decoded images and retains the outgoing image during
the crossfade. Slideshow timing, pause behavior and reduced motion are unchanged. These choices follow the owner's request to reduce outgoing transfer.

The emblem keeps its existing SVG structure and embeds an RGBA-identical lossless WebP.
The marble texture uses lighter encoding at the same 2560×2560 resolution. See
[decorative media and route payload measurements](media-transfer-optimization.md) for
reproduction commands, visual comparisons and current HTTP/browser results.

See [transfer measurements](transfer-optimization.md) for before/after gzip responses and
complete browser transfer measurements. The older image profiling script below remains
available for narrower LCP/image diagnostics.

Measure a running production build with installed Google Chrome:

```sh
npm run start -- --hostname localhost --port 3103
node scripts/profile-images.mjs test-results/image-performance.json
```

`IMAGE_PROFILE_URL` overrides the server URL. The script measures two fresh mobile
browser contexts per route (`/sr` and `/sr/bar`), 390 × 844 viewport at device scale 2,
disabled browser cache, 80 ms latency, 200 KB/s download and fourfold CPU throttling.
It records the last observed LCP and completed resource transfers initiated by image
elements eight seconds after DOMContentLoaded. This transfer metric excludes preload-link
resources and is not total image/page weight or field Core Web Vitals.
Compare runs with the same browser, server conditions and settings; small local LCP
samples are diagnostic and cannot establish a production ranking benefit.

## New image filenames

For new assets use short, descriptive English kebab-case filenames, such as
`petrus-bar-counter.webp` or `petrus-outdoor-seating.webp`. Describe only the photographed
content; avoid keyword lists, serial-only names, dates and invented dish ingredients.
Use one stable source URL for the same photo across languages and translate its alt
text instead of duplicating the binary five times. Supply its real pixel dimensions.
Do not rename captured originals or break their existing public URLs for filename SEO.

References: [Google image SEO](https://developers.google.com/search/docs/appearance/google-images),
[Contentful migrations](https://www.contentful.com/developers/docs/tutorials/cli/scripting-migrations/).
