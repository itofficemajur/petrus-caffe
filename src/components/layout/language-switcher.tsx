'use client';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';

import { Flex, Link, type SystemStyleObject, VisuallyHidden } from '@/components/ui/chakra';
import { getPathname, Link as LocaleLink, usePathname } from '@/i18n/navigation';
import { isPagePath } from '@/i18n/pathnames';
import { type Locale, localeLabels } from '@/i18n/routing';

const languages: { locale: Locale; flag: string }[] = [
  { locale: 'en', flag: 'en_GB' },
  { locale: 'de', flag: 'de_DE' },
  { locale: 'hu', flag: 'hu_HU' },
  { locale: 'ru', flag: 'ru_RU' },
  { locale: 'sr', flag: 'sr_RS' },
];
export function LanguageSwitcher({ onNavigate }: { onNavigate?: () => void }) {
  const current = useLocale();
  const currentPath = usePathname();
  const pathname = isPagePath(currentPath) ? currentPath : '/';
  const router = useRouter();
  const t = useTranslations('Shell');

  return (
    <Flex as="nav" sx={style.languages.root} aria-label={t('languages')}>
      {languages.map(({ locale, flag }) => (
        <Link key={locale} asChild sx={style.languages.link}>
          <LocaleLink
            href={pathname}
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
                `${getPathname({ locale, href: pathname })}${window.location.search}${window.location.hash}`,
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
