import 'server-only';

import { cache } from 'react';

import { getBar } from '@/lib/bar/bar.server';
import { getMenu } from '@/lib/menu/menu.server';

// Start both graphs together, while letting each consumer resolve independently.
export const getCatalog = cache(() => ({ menu: getMenu(), bar: getBar() }));
