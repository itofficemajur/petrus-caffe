import localFont from 'next/font/local';

export const petrusSerif = localFont({
  src: [
    { path: '../../public/fonts/libre-baskerville-400.ttf', weight: '400', style: 'normal' },
    { path: '../../public/fonts/libre-baskerville-700.ttf', weight: '700', style: 'normal' },
  ],
  variable: '--font-petrus-serif',
  display: 'swap',
  fallback: ['Georgia', 'Times New Roman'],
  adjustFontFallback: false,
});
