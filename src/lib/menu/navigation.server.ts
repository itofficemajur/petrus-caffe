import 'server-only';

import { cache } from 'react';

import type { Locale } from '@/i18n/routing';
import { getMenu } from '@/lib/menu/menu.server';
import { createMenuNavigation } from '@/lib/menu/navigation';

// Reuse the validated Delivery graph without serializing it across the client boundary.
export const getMenuNavigation = cache(async (locale: Locale) =>
  createMenuNavigation(await getMenu(), locale),
);
