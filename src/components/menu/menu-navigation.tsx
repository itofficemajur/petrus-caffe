'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Suspense, useId, useState } from 'react';
import { FaChevronDown, FaChevronUp } from 'react-icons/fa';

import {
  Box,
  Button,
  Flex,
  Icon,
  Link,
  type SystemStyleObject,
  Text,
} from '@/components/ui/chakra';
import { menuCategoryLayout } from '@/content/menu-layout';
import { Link as LocaleLink } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import type { MenuNode } from '@/lib/menu/types';

import { useMenu } from './menu-provider';
import { useMenuRoute } from './use-menu-route';

export function MenuNavigation({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations('Menu');

  return (
    <Suspense fallback={<Text role="status">{t('loading')}</Text>}>
      <MenuNavigationContent onNavigate={onNavigate} />
    </Suspense>
  );
}
function MenuNavigationContent({ onNavigate }: { onNavigate?: () => void }) {
  const menu = useMenu();
  const t = useTranslations('Menu');

  return (
    <Box as="nav" aria-label={t('navigation')} sx={style.navigation.root}>
      {menu.status === 'ready' ? (
        menu.groups.map((node) => (
          <CategoryItem key={node.id} node={node} parent={[]} onNavigate={onNavigate} />
        ))
      ) : (
        <Text role="status">{t(menu.status)}</Text>
      )}
    </Box>
  );
}

function CategoryItem({
  node,
  parent,
  onNavigate,
}: {
  node: MenuNode;
  parent: string[];
  onNavigate?: () => void;
}) {
  const locale = useLocale() as Locale;
  const { pathname } = useMenuRoute();
  const t = useTranslations('Menu');
  const id = useId();
  const segments = [...parent, node.slugs[locale] ?? ''];
  const path = `/menu/${segments.join('/')}`;
  const active = pathname === path || pathname.startsWith(`${path}/`);
  const [expanded, setExpanded] = useState<boolean | null>(null);
  const [previousPath, setPreviousPath] = useState(pathname);
  if (previousPath !== pathname) {
    setPreviousPath(pathname);
    setExpanded(null);
  }
  const open = expanded ?? active;
  const children = menuCategoryLayout[node.id]?.inlineCategories
    ? []
    : node.items.filter((item) => item.kind === 'category');
  const accordionOnly = node.id === '3l53VNTZbLxu2CUguwMXn7' || node.slugs.sr === 'deserti';
  const title = node.titles[locale];
  const navigationTitle =
    locale === 'sr' && /^burgeri i klub$/i.test(title ?? '')
      ? title?.replace(/ i /i, ' & ')
      : title;
  if (!node.slugs[locale] || !node.titles[locale]) {
    return null;
  }

  return (
    <Box sx={style.navigation.item} data-active={active || undefined}>
      <Flex sx={style.navigation.row}>
        {accordionOnly ? (
          <Button
            type="button"
            sx={style.navigation.groupTrigger}
            data-active={active || undefined}
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setExpanded(!open)}
          >
            {navigationTitle}
            <Icon sx={style.navigation.groupIcon} aria-hidden="true" asChild>
              {open ? <FaChevronUp /> : <FaChevronDown />}
            </Icon>
          </Button>
        ) : (
          <Link asChild sx={style.navigation.link} data-active={active || undefined}>
            <LocaleLink
              href={{ pathname: '/menu/[...segments]', params: { segments } }}
              aria-current={pathname === path ? 'page' : undefined}
              onClick={onNavigate}
            >
              {navigationTitle}
            </LocaleLink>
          </Link>
        )}
        {children.length > 0 && !accordionOnly && (
          <Button
            type="button"
            sx={style.navigation.toggle}
            aria-label={t('toggle', { title: navigationTitle ?? '' })}
            data-active={active || undefined}
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setExpanded(!open)}
          >
            <Icon asChild>{open ? <FaChevronUp /> : <FaChevronDown />}</Icon>
          </Button>
        )}
      </Flex>
      {children.length > 0 && (
        <Box id={id} hidden={!open} sx={style.navigation.children}>
          {children.map((child) => (
            <CategoryItem key={child.id} node={child} parent={segments} onNavigate={onNavigate} />
          ))}
        </Box>
      )}
    </Box>
  );
}

const style = {
  navigation: {
    root: {
      width: '100%',
      fontFamily: 'var(--font-petrus-menu-serif), var(--font-petrus-serif), Georgia, serif',
      textAlign: 'center',
    },
    item: { width: '100%' },
    row: { alignItems: 'center', position: 'relative' },
    link: {
      flex: '1',
      minWidth: '0',
      padding: '8px',
      fontSize: '16px',
      fontWeight: '400',
      lineHeight: '16px',
      textTransform: 'uppercase',
      overflowWrap: 'anywhere',
      '&[data-active]': { color: 'shell.gold' },
      _hover: { color: 'shell.gold' },
    },
    groupTrigger: {
      width: '100%',
      position: 'relative',
      padding: '6px 8px 6px 20px',
      minHeight: '28px',
      fontFamily: 'inherit',
      fontSize: '16px',
      lineHeight: '16px',
      fontWeight: '400',
      textTransform: 'uppercase',
      color: 'inherit',
      '&[data-active]': { color: 'shell.gold' },
      _hover: { color: 'shell.gold' },
    },
    groupIcon: {
      position: 'absolute',
      right: '9px',
      top: '50%',
      boxSize: '12px',
      transform: 'translateY(-50%)',
    },
    toggle: {
      position: 'absolute',
      right: '0',
      top: '50%',
      transform: 'translateY(-50%)',
      minWidth: '44px',
      minHeight: '44px',
      color: 'shell.text',
      '& svg': { width: '12px', height: '12px' },
      '&[data-active]': { color: 'shell.gold' },
    },
    children: {
      paddingBlock: '2px',
      '& a': { fontSize: '14px', lineHeight: '14px', padding: '7px 8px' },
    },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
