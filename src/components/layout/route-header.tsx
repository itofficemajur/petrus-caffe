import { setRequestLocale } from 'next-intl/server';

import { Header } from '@/components/layout/header';
import { getPageLocale } from '@/i18n/server';
import { getMenu } from '@/lib/menu/menu.server';
import { createMenuRouteTranslations } from '@/lib/menu/navigation';

export default async function RouteHeader({
  params,
}: {
  params: Promise<{ locale: string; segments?: string[] }>;
}) {
  const locale = await getPageLocale(params);
  setRequestLocale(locale);
  const { segments } = await params;
  const translations = segments?.length
    ? createMenuRouteTranslations(await getMenu(), segments, locale)
    : undefined;

  return <Header menuTranslations={translations} />;
}
