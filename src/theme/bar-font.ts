import localFont from 'next/font/local';

export const barSerif = localFont({
  src: '../../public/fonts/libre-baskerville-variable.ttf',
  weight: '400 700',
  variable: '--font-petrus-bar-serif',
  display: 'swap',
  fallback: ['Georgia', 'Times New Roman'],
  adjustFontFallback: false,
});
