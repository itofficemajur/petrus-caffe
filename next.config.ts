import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const config: NextConfig = {
  images: { remotePatterns: [{ protocol: 'https', hostname: 'images.ctfassets.net' }] },
  experimental: {
    globalNotFound: true,
    optimizePackageImports: ['@chakra-ui/react'],
    serverComponentsHmrCache: false,
  },
};
export default createNextIntlPlugin('./src/i18n/request.ts')(config);
