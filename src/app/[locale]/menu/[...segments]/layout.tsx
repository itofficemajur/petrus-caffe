import { notFound, permanentRedirect } from 'next/navigation';

import { getPathname } from '@/i18n/navigation';
import { getPageLocale } from '@/i18n/server';
import { findLegacyMenuPath } from '@/lib/menu/legacy-paths';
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
    const legacyPath = findLegacyMenuPath(menu.groups, segments, locale);
    if (legacyPath) {
      permanentRedirect(
        getPathname({
          locale,
          href: { pathname: '/menu/[...segments]', params: { segments: legacyPath } },
        }),
      );
    }
    notFound();
  }

  return children;
}
