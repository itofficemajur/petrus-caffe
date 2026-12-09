import { notFound } from 'next/navigation';

import { getPageLocale } from '@/i18n/server';
import { getMenu } from '@/lib/menu/menu.server';
import { resolveMenu } from '@/lib/menu/types';

// Validate direct URLs before rendering the entry so invalid paths retain HTTP 404.
export default async function MenuEntryLayout({
  params,
  children,
}: {
  params: Promise<{ locale: string; segments: string[] }>;
  children: React.ReactNode;
}) {
  const locale = await getPageLocale(params);
  const { segments } = await params;
  const menu = await getMenu();
  if (menu.status === 'ready' && !resolveMenu(menu.groups, segments, locale)) {
    notFound();
  }

  return children;
}
