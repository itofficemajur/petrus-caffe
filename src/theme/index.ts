import { createSystem, defaultConfig, defineConfig } from '@chakra-ui/react';

import { palette } from './palette';
import { buttonRecipe, linkRecipe } from './recipes';

const colors = {
  brand: Object.fromEntries(Object.entries(palette.brand).map(([key, value]) => [key, { value }])),
  neutral: Object.fromEntries(
    Object.entries(palette.neutral).map(([key, value]) => [key, { value }]),
  ),
  accent: Object.fromEntries(
    Object.entries(palette.accent).map(([key, value]) => [key, { value }]),
  ),
  shell: Object.fromEntries(Object.entries(palette.shell).map(([key, value]) => [key, { value }])),
  feedback: Object.fromEntries(
    Object.entries(palette.feedback).map(([key, value]) => [key, { value }]),
  ),
};
const style = {
  document: {
    '*': { boxSizing: 'border-box' },
    html: { colorScheme: 'light', scrollBehavior: 'smooth', scrollPaddingTop: '112px' },
    body: { margin: 0, bg: 'bg', color: 'fg', fontFamily: 'body' },
    'button, a, input, select, textarea, summary, [role="button"]': {
      transition:
        'color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, opacity 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease',
    },
    a: { textDecoration: 'none', textUnderlineOffset: '5px' },
    button: { cursor: 'pointer' },
    p: { lineHeight: 1.7 },
    '::selection': { bg: 'brand.muted', color: 'brand.fg' },
    ':focus-visible': {
      outline: '2px solid',
      outlineColor: 'brand.focusRing',
      outlineOffset: '4px',
    },
    '@media (prefers-reduced-motion: reduce)': {
      html: { scrollBehavior: 'auto !important' },
      '*, *::before, *::after': {
        scrollBehavior: 'auto !important',
        transitionDuration: '0.01ms !important',
        animationDuration: '0.01ms !important',
        animationIterationCount: '1 !important',
      },
    },
  },
  animations: {
    petrusHeroZoom: { from: { transform: 'scale(1)' }, to: { transform: 'scale(1.1)' } },
    petrusPhotoZoom: { from: { transform: 'scale(1.05)' }, to: { transform: 'scale(1)' } },
    petrusEmblemAppear: { from: { opacity: 0 }, to: { opacity: 1 } },
    petrusReservationParallax: {
      from: { transform: 'translateY(-100vh)' },
      to: { transform: 'translateY(var(--reservation-height))' },
    },
  },
};
const config = defineConfig({
  cssVarsPrefix: 'petrus',
  conditions: {
    hover: [
      '@media (min-width: 1200px) and (hover: hover) and (pointer: fine)',
      '&:is(:hover, [data-hover]):not(:disabled, [data-disabled])',
    ],
    groupHover: [
      '@media (min-width: 1200px) and (hover: hover) and (pointer: fine)',
      '.group:is(:hover, [data-hover]):not(:disabled, [data-disabled]) &',
    ],
    peerHover: [
      '@media (min-width: 1200px) and (hover: hover) and (pointer: fine)',
      '.peer:is(:hover, [data-hover]):not(:disabled, [data-disabled]) ~ &',
    ],
  },
  globalCss: style.document,
  theme: {
    keyframes: style.animations,
    layerStyles: {
      reservationField: {
        value: {
          display: 'block',
          width: '100%',
          minWidth: '0',
          height: '40px',
          minHeight: '40px',
          padding: '8px 44px 8px 16px',
          border: '1px solid {colors.shell.text}',
          borderRadius: '0',
          bg: 'shell.footer',
          color: 'shell.text',
          fontFamily: 'heading',
          fontSize: '12px',
          fontWeight: '400',
          lineHeight: '1.4',
          _placeholder: { color: 'shell.text', opacity: '0.6' },
          _focus: { borderColor: 'shell.hover' },
          '@media (max-width: 640px)': { fontSize: '10px' },
        },
      },
    },
    textStyles: {
      contactSectionTitle: {
        value: {
          fontFamily: 'heading',
          fontSize: '40px',
          fontWeight: '400',
          lineHeight: '1.2',
          letterSpacing: '5px',
          '@media (max-width: 640px)': { fontSize: '30px' },
        },
      },
      contactParagraph: {
        value: {
          fontSize: '16px',
          fontWeight: '400',
          lineHeight: '1.5',
          marginBottom: '14.4px',
          '@media (max-width: 1024px)': { fontSize: '15px' },
          '@media (max-width: 640px)': { fontSize: '14px' },
        },
      },
      featureTitle: {
        value: {
          fontFamily: 'inherit',
          fontWeight: '400',
          fontSize: '40px',
          lineHeight: '1.2',
          letterSpacing: '5px',
          '@media (max-width: 1024px)': { fontSize: '25px' },
          '@media (max-width: 640px)': {
            fontSize: '16px',
            letterSpacing: '2px',
            overflowWrap: 'break-word',
          },
        },
      },
    },
    tokens: {
      colors,
      durations: { interaction: { value: '0.3s' } },
      fonts: {
        body: { value: 'Arial, "Helvetica Neue", sans-serif' },
        heading: { value: 'var(--font-petrus-serif), Georgia, "Times New Roman", serif' },
      },
      radii: { control: { value: '0.5rem' }, panel: { value: '1rem' } },
      spacing: {
        gutter: { value: 'clamp(1.25rem, 4vw, 3rem)' },
        section: { value: 'clamp(4rem, 8vw, 7rem)' },
      },
      sizes: { content: { value: '75rem' } },
    },
    semanticTokens: {
      colors: {
        bg: {
          DEFAULT: { value: '{colors.neutral.canvas}' },
          panel: { value: '{colors.neutral.surface}' },
          subtle: { value: '{colors.neutral.subtle}' },
        },
        fg: {
          DEFAULT: { value: '{colors.neutral.text}' },
          muted: { value: '{colors.neutral.muted}' },
          error: { value: '{colors.feedback.error}' },
          success: { value: '{colors.feedback.success}' },
          warning: { value: '{colors.feedback.warning}' },
        },
        border: { DEFAULT: { value: '{colors.neutral.border}' } },
        brand: {
          solid: { value: '{colors.brand.700}' },
          contrast: { value: '{colors.neutral.surface}' },
          fg: { value: '{colors.brand.800}' },
          subtle: { value: '{colors.brand.50}' },
          muted: { value: '{colors.brand.100}' },
          emphasized: { value: '{colors.brand.200}' },
          focusRing: { value: '{colors.brand.600}' },
        },
        action: {
          DEFAULT: { value: '{colors.brand.700}' },
          hover: { value: '{colors.brand.800}' },
          active: { value: '{colors.brand.900}' },
          contrast: { value: '{colors.neutral.surface}' },
        },
        accent: {
          fg: { value: '{colors.accent.solid}' },
          subtle: { value: '{colors.accent.soft}' },
        },
      },
    },
    recipes: { button: buttonRecipe, link: linkRecipe },
  },
});
export const system = createSystem(defaultConfig, config);
