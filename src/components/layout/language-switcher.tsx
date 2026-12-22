'use client';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Suspense } from 'react';

import { useMenuRoute } from '@/components/menu/use-menu-route';
import { Flex, Link, type SystemStyleObject, VisuallyHidden } from '@/components/ui/chakra';
import { menuEntryHref } from '@/config/site';
import { getPathname, Link as LocaleLink, usePathname } from '@/i18n/navigation';
import { isPagePath } from '@/i18n/pathnames';
import { type Locale, localeLabels } from '@/i18n/routing';
import type { MenuRouteTranslations } from '@/lib/menu/navigation';

const languages: { locale: Locale; flag: string }[] = [
  { locale: 'en', flag: 'en_GB' },
  { locale: 'de', flag: 'de_DE' },
  { locale: 'hu', flag: 'hu_HU' },
  { locale: 'ru', flag: 'ru_RU' },
  { locale: 'sr', flag: 'sr_RS' },
];
export function LanguageSwitcher({
  onNavigate,
  desktop = false,
  menuTranslations,
}: {
  onNavigate?: () => void;
  desktop?: boolean;
  menuTranslations?: MenuRouteTranslations;
}) {
  return (
    <Suspense fallback={null}>
      <LanguageSwitcherContent
        onNavigate={onNavigate}
        desktop={desktop}
        menuTranslations={menuTranslations}
      />
    </Suspense>
  );
}
function LanguageSwitcherContent({
  onNavigate,
  desktop,
  menuTranslations,
}: {
  onNavigate?: () => void;
  desktop: boolean;
  menuTranslations?: MenuRouteTranslations;
}) {
  const current = useLocale() as Locale;
  const currentPath = usePathname();
  const pathname = isPagePath(currentPath) ? currentPath : '/';
  const menuRoute = useMenuRoute();
  const isMenuEntry = menuRoute.isMenu && menuRoute.segments.length > 0;
  const translations =
    isMenuEntry && menuTranslations?.sourcePath === menuRoute.segments.join('/')
      ? menuTranslations.paths
      : undefined;
  function languageHref(locale: Locale) {
    const segments = translations?.[locale];
    if (segments?.length) {
      return { pathname: '/menu/[...segments]' as const, params: { segments } };
    }

    return isMenuEntry || pathname === '/menu' ? menuEntryHref : pathname;
  }
  const router = useRouter();
  const t = useTranslations('Shell');

  return (
    <Flex
      as="nav"
      sx={desktop ? style.languages.desktop : style.languages.root}
      aria-label={t('languages')}
    >
      {languages.map(({ locale, flag }) => (
        <Link key={locale} asChild sx={style.languages.link}>
          <LocaleLink
            prefetch={false}
            href={languageHref(locale)}
            locale={locale}
            hrefLang={locale}
            lang={locale}
            aria-label={localeLabels[locale]}
            title={localeLabels[locale]}
            aria-current={current === locale ? 'true' : undefined}
            onClick={(event) => {
              if (
                event.button !== 0 ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
              ) {
                return;
              }
              event.preventDefault();
              router.replace(
                `${getPathname({ locale, href: languageHref(locale) })}${window.location.search}${window.location.hash}`,
                { scroll: false },
              );
              onNavigate?.();
            }}
          >
            <Image
              src={`/images/home/${flag}.png`}
              width={18}
              height={12}
              alt=""
              aria-hidden="true"
              unoptimized
            />
            <VisuallyHidden>{localeLabels[locale]}</VisuallyHidden>
          </LocaleLink>
        </Link>
      ))}
    </Flex>
  );
}

const style = {
  languages: {
    desktop: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '10px',
      width: '100%',
      '& > a': { flex: '1', minWidth: '0' },
    },
    root: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '8px',
    },
    link: {
      minWidth: '32px',
      minHeight: '44px',
      display: 'inline-flex',
      justifyContent: 'center',
      alignItems: 'center',
      borderBottom: '1px solid transparent',
      '&[aria-current]': {
        borderBottomColor: 'var(--petrus-colors-shell-gold)',
      },
      _hover: {
        transform: 'translateY(-2px)',
      },
    },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
