import { defineRecipe } from '@chakra-ui/react';

const style = {
  footerAction: {
    hover: { borderColor: 'shell.footer', background: 'shell.gold', color: 'shell.footer' },
  },
};

export const linkRecipe = defineRecipe({
  base: { display: 'inline', alignItems: 'normal', gap: '0', borderRadius: '0' },
  variants: {
    variant: {
      feature: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '60px',
        padding: '14px 36px',
        border: '1px solid {colors.shell.footer}',
        fontSize: '20px',
        fontWeight: '700',
        lineHeight: '1.5',
        letterSpacing: '5px',
        textTransform: 'uppercase',
        color: 'shell.footer',
        '@media (max-width: 640px)': {
          minHeight: '38px',
          padding: '8px 12px',
          fontSize: '10px',
          letterSpacing: '2px',
          maxWidth: '100%',
          overflowWrap: 'anywhere',
          textAlign: 'center',
        },
        _hover: {
          background: 'shell.footer',
          color: 'shell.text',
        },
      },
      reservation: {
        border: '1px solid {colors.shell.text}',
        background: 'shell.reservationOverlay',
        color: 'shell.text',
        padding: '15px 40px',
        fontSize: '20px',
        letterSpacing: '5px',
        textTransform: 'uppercase',
        transition: 'background-color 0.3s ease, border-color 0.3s ease, color 0.3s ease',
        '@media (max-width: 640px)': {
          fontSize: '14px',
          padding: '15px 24px',
          letterSpacing: '4px',
        },
        _hover: {
          background: 'shell.footer',
          color: 'shell.hover',
          borderColor: 'shell.hover',
        },
      },
      footerAction: {
        border: '1px solid currentColor',
        background: 'transparent',
        color: 'shell.text',
        padding: '10px 20px',
        display: 'inline-block',
        fontSize: '15px',
        fontWeight: '400',
        lineHeight: '15px',
        letterSpacing: '5px',
        _hover: style.footerAction.hover,
        '&[aria-current="page"]': {
          color: 'shell.gold',
          _hover: style.footerAction.hover,
        },
      },
      primaryAction: {
        display: 'inline-flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '46px',
        padding: '12px 24px',
        color: 'action.contrast',
        background: 'action',
        border: '1px solid {colors.action}',
        _hover: {
          background: 'action.hover',
          color: 'action.contrast',
        },
      },
    },
  },
});

export const buttonRecipe = defineRecipe({
  base: {
    borderRadius: '0',
    fontFamily: 'heading',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: '0.14em',
    transitionDuration: 'interaction',
    transitionTimingFunction: 'ease',
  },
  variants: {
    size: {
      sm: { minHeight: '40px', height: 'auto', px: '4', py: '2', fontSize: 'sm' },
      md: { minHeight: '46px', height: 'auto', px: '6', py: '3', fontSize: 'md' },
    },
    variant: {
      outline: {
        borderColor: 'action',
        color: 'action',
        bg: 'transparent',
        _hover: { bg: 'action', color: 'action.contrast' },
      },
      solid: {
        bg: 'action',
        color: 'action.contrast',
        borderColor: 'action',
        _hover: { bg: 'action.hover', borderColor: 'action.hover' },
      },
    },
  },
  defaultVariants: { size: 'md', variant: 'outline', colorPalette: 'brand' },
});
