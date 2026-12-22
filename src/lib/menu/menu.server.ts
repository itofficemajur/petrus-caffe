import 'server-only';

import { unstable_rethrow } from 'next/navigation';
import { cache } from 'react';

import { getContentfulEntries } from '@/lib/contentful/client';
import { readContentfulSnapshot } from '@/lib/contentful/snapshot.server';

import { mapMenu } from './map-menu';
import type { MenuResult } from './types';

// Share validated build data between layout, page and metadata within a render.
export const getMenu = cache(async (): Promise<MenuResult> => {
  if (process.env.NODE_ENV === 'production') {
    const result = mapMenu(readContentfulSnapshot('menu'));
    if (result.status !== 'ready') {
      throw new Error('Build requires a published active menu');
    }

    return result;
  }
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
