'use client';

import { useParams } from 'next/navigation';

import { usePathname } from '@/i18n/navigation';

// next-intl exposes the internal route template for named dynamic paths.
export function useMenuRoute() {
  const pathname = usePathname();
  const params = useParams<{ segments?: string[] }>();
  const isMenu = pathname === '/menu' || pathname.startsWith('/menu/');
  const segments = isMenu ? (params.segments ?? []) : [];

  return {
    isMenu,
    segments,
    pathname: isMenu ? `/menu${segments.length ? `/${segments.join('/')}` : ''}` : pathname,
  };
}
