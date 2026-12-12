import 'server-only';

import { unstable_rethrow } from 'next/navigation';
import { cache } from 'react';

import { getContentfulEntries } from '@/lib/contentful/client';

import { mapMenu } from './map-menu';
import type { MenuResult } from './types';

// Deduplicate layout, page and metadata reads within one request; cross-request caching follows the CMS environment policy.
export const getMenu = cache(async (): Promise<MenuResult> => {
  if (!process.env.CONTENTFUL_SPACE_ID || !process.env.CONTENTFUL_DELIVERY_TOKEN) {
    return { status: 'configuration', groups: [] };
  }
  try {
    return mapMenu(
      await getContentfulEntries('menu', 'sr', {
        'fields.active': 'true',
        include: '10',
        limit: '1000',
        locale: '*',
      }),
    );
  } catch (error) {
    unstable_rethrow(error);

    // Provider responses and credentials must never reach visitors or logs.
    return { status: 'error', groups: [] };
  }
});
