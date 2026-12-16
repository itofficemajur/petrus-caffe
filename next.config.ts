import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import type { NextConfig } from 'next';
import type { webpack as Webpack } from 'next/dist/compiled/webpack/webpack';
import createNextIntlPlugin from 'next-intl/plugin';

const config: NextConfig = {
  webpack(config, { isServer }) {
    const outputDirectory = process.env.WEBPACK_REPORT_DIR;
    if (outputDirectory && !isServer) {
      config.plugins.push({
        apply(compiler: Webpack.Compiler) {
          compiler.hooks.done.tap('ClientModuleReport', (stats: Webpack.Stats) => {
            mkdirSync(outputDirectory, { recursive: true });
            writeFileSync(
              join(outputDirectory, 'client-stats.json'),
              JSON.stringify(
                stats.toJson({
                  all: false,
                  assets: true,
                  chunks: true,
                  chunkModules: true,
                  modules: true,
                  nestedModules: true,
                  reasons: true,
                  ids: true,
                  source: false,
                }),
              ),
            );
          });
        },
      });
    }

    return config;
  },
  images: { remotePatterns: [{ protocol: 'https', hostname: 'images.ctfassets.net' }] },
  experimental: {
    globalNotFound: true,
    optimizePackageImports: ['@chakra-ui/react'],
    serverComponentsHmrCache: false,
  },
};
export default createNextIntlPlugin('./src/i18n/request.ts')(config);
