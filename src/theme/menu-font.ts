import localFont from 'next/font/local';

export const menuSerif = localFont({
  src: [
    {
      path: '../../public/fonts/libre-baskerville-variable.woff2',
      weight: '400 700',
      style: 'normal',
    },
    {
      path: '../../public/fonts/libre-baskerville-italic-400.woff2',
      weight: '400',
      style: 'italic',
    },
  ],
  variable: '--font-petrus-menu-serif',
  preload: false,
  display: 'swap',
  fallback: ['Georgia', 'Times New Roman'],
  adjustFontFallback: false,
});
