import localFont from 'next/font/local';

export const barSerif = localFont({
  src: '../../public/fonts/libre-baskerville-variable.woff2',
  weight: '400 700',
  preload: false,
  variable: '--font-petrus-bar-serif',
  display: 'swap',
  fallback: ['Georgia', 'Times New Roman'],
  adjustFontFallback: false,
});
