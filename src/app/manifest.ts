import type { MetadataRoute } from 'next';

import { palette } from '@/theme/palette';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Petrus Caffe Gallery Bar',
    short_name: 'Petrus',
    id: '/',
    start_url: '/sr',
    scope: '/',
    lang: 'sr',
    display: 'browser',
    background_color: palette.shell.header,
    theme_color: palette.shell.header,
    icons: [192, 512].map((size) => ({
      src: `/favicon-${size}x${size}.png`,
      sizes: `${size}x${size}`,
      type: 'image/png',
      purpose: 'any',
    })),
  };
}
