# Chakra UI and styling

Use Chakra UI v3 with English names for files, identifiers, comments and developer-facing configuration. UI content and public paths remain localized. Do not add authored CSS, CSS Modules or CSS imports under `src`.

## File-local styles

```tsx
import { Box, Button, type SystemStyleObject } from '@/components/ui/chakra';

export function Example() {
  return (
    <Box sx={style.card.container}>
      <Button sx={style.card.button}>...</Button>
    </Box>
  );
}

const style = {
  card: {
    container: { background: 'bg.panel', color: 'fg', padding: '24px' },
    button: {
      background: 'action',
      color: 'action.contrast',
      padding: '12px 24px',
      _hover: { background: 'action.hover' },
    },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
```

Each UI file owns a semantic `const style` object. Reference its entries through `sx`; do not inline objects in JSX, use `style`/`css` props, introduce visual class names or create separate `.styles.ts` files. State and responsive styling belong in the same object. Behavioral props such as `as`, `asChild`, drawer placement and accessibility attributes stay on the component.

## Chakra v3 sx adapter

Chakra v3 renamed `sx` to `css`. `src/components/ui/chakra.tsx` exposes the real Chakra components through a typed adapter that maps project `sx` props to `css`. It forwards refs, events and `asChild` without passing `sx` to the DOM. Do not downgrade Chakra or introduce v2 APIs.

Custom Link, Button and Heading primitives default to unstyled rendering to preserve the migrated design. Enable shared recipes with `unstyled={false}`. `ListRoot` and `ListItem` are named exports so Server Components can reference them across the client boundary. Drawer compound slots are used inside the client-side mobile drawer component.

Preserve next-intl navigation through Chakra Link `asChild`. Style optimized Next images through Box `asChild`; keep their dimensions, fill behavior and sizes. Use react-icons through Chakra Icon rather than manually drawing SVG icons. Original logos and decorative SVG assets remain images.

## Theme, palette and recipes

`src/theme/index.ts` owns global document rules, tokens, semantic colors, typography, keyframes and recipe registration. Reset, focus, selection, smooth scrolling and reduced motion belong in `globalCss`, not page layout selectors. Component-specific layouts remain local.

Raw HEX colors belong in `src/theme/palette.ts`. Components use semantic tokens or generated `--petrus-*` variables. Preserve the dark header, green footer, gold accents and captured overlay colors. General controls use action tokens. Do not introduce a dark mode or change the palette without an agreed design.

Headings use local Libre Baskerville (400/700), with Georgia/Times New Roman fallback for Cyrillic; body text uses Arial. The font license is in `public/fonts`.

`src/theme/recipes.ts` defines shared `defineRecipe` variants, registered under `theme.recipes`. This is the v3 equivalent of v2 `defineStyleConfig` and `extendTheme.components`.

- Link variants: `feature`, `reservation`, `footerAction` and `primaryAction`.
- Button variants: `outline` and `solid`, with `sm` and `md` sizes.
- Shared typography: `featureTitle`, `contactSectionTitle` and `contactParagraph` text styles.
- Interaction duration: `interaction`, set to 0.3 seconds with ease timing.

For example, use `<Link unstyled={false} variant="feature" sx={style.feature.action}>` or `<Button unstyled={false} variant="solid" size="md">`. Keep navigation actions as links even when styled as buttons. Local objects should only add placement and page-specific differences; do not duplicate recipes.

## Animation and SSR

Register keyframes in the theme and reference their names from local styles. Do not put unsupported inline `@keyframes` inside `sx`. Hover transitions use 0.3s ease and respect reduced-motion preferences.

`ReservationBanner` owns its styles and transform-only scroll timeline. Preserve the static mobile/unsupported-browser fallback and reduced-motion exception. Never restore fixed backgrounds or per-frame React scroll updates.

The necessary native elements are document `html`/`head`/`body`, metadata tags and EmotionRegistry's technical SSR style insertion. These are not replacements for Chakra UI primitives. Next font output and original captured migration CSS are also external/generated artifacts, not authored application CSS.

Keep the per-request Emotion cache and Webpack flags. Do not share a server cache across requests or suppress hydration warnings.

## Verification

After token, recipe or keyframe changes, run `npm run theme:typegen`. Run `npm run fix`, `npm run check` and `npm run build` before delivery; run relevant browser tests after UI changes. ESLint rejects native UI tags, inline style/css objects and CSS imports.

References:

- https://chakra-ui.com/docs/get-started/migration
- https://chakra-ui.com/docs/get-started/frameworks/next-app
- https://chakra-ui.com/docs/theming/recipes

## Route-specific adapters and fonts

Keep core primitives and Drawer in `@/components/ui/chakra`. Import Dialog from
`@/components/ui/chakra-dialog` in gallery/menu photo components, and reservation controls
(DatePicker, NumberInput, fields, Popover and RadioGroup) from
`@/components/ui/chakra-reservations`. Do not re-export those controls through the core
client adapter: that would put their runtimes back into the homepage chunks. All adapters
use `with-sx.ts` for the same css/ref/props forwarding and keep file-local styles.

Local Libre Baskerville fonts use losslessly converted WOFF2 assets. Root headings retain
their static 400/700 faces; the header reuses root 400. Variable normal and italic faces
remain scoped to Bar/menu. Keep the original TTFs and OFL license for regeneration.
See [homepage measurements](homepage-optimization.md) for conversion checks and bundle evidence.
