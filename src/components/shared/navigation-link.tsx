'use client';

import type { ComponentProps } from 'react';

import { menuEntryHref } from '@/config/site';
import { Link as LocaleLink, usePathname } from '@/i18n/navigation';
import type { PagePath } from '@/i18n/pathnames';

type NavigationLinkProps = Omit<ComponentProps<typeof LocaleLink>, 'href' | 'aria-current'> & {
  href: PagePath;
};

// Parent Chakra links own presentation; this component only supplies route state.
export function NavigationLink({ href, ...props }: NavigationLinkProps) {
  const pathname = usePathname();
  const isCurrent = pathname === href || (href !== '/' && pathname.startsWith(`${href}/`));

  return (
    <LocaleLink
      prefetch={href === '/menu' ? false : undefined}
      {...props}
      href={href === '/menu' ? menuEntryHref : href}
      aria-current={isCurrent ? 'page' : undefined}
    />
  );
}
