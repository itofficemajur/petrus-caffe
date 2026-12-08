import type { MetadataRoute } from 'next';

import { siteConfig } from '@/config/site';

export default function robots(): MetadataRoute.Robots {
  if (!siteConfig.allowIndexing) {
    return { rules: { userAgent: '*', disallow: '/' } };
  }

  return {
    // Next.js scripts, styles and optimized images must remain crawlable for rendering.
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/admin/'] },
    sitemap: `${siteConfig.baseUrl}/sitemap.xml`,
  };
}
