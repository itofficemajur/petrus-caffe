import 'server-only';

import { unstable_rethrow } from 'next/navigation';
import { cache } from 'react';

import { getContentfulEntries } from '@/lib/contentful/client';
import { readContentfulSnapshot } from '@/lib/contentful/snapshot.server';

import { mapBar } from './map-bar';
import type { BarResult } from './types';

export const getBar = cache(async (): Promise<BarResult> => {
  if (process.env.NODE_ENV === 'production') {
    const result = mapBar(readContentfulSnapshot('bar'));
    if (result.status !== 'ready') {
      throw new Error('Build requires a published active bar');
    }

    return result;
  }
  if (!process.env.CONTENTFUL_SPACE_ID || !process.env.CONTENTFUL_DELIVERY_TOKEN) {
    return { status: 'configuration', data: null };
  }
  try {
    return mapBar(
      await getContentfulEntries('bar', 'sr', {
        'fields.active': 'true',
        include: '10',
        limit: '1000',
        locale: '*',
      }),
    );
  } catch (error) {
    unstable_rethrow(error);

    return { status: 'error', data: null };
  }
});
