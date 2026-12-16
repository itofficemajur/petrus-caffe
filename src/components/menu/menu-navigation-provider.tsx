'use client';

import { createContext, use, useContext } from 'react';

import type { MenuNavigationResult } from '@/lib/menu/navigation';

const unavailableNavigation = Promise.resolve<MenuNavigationResult>({
  status: 'missing',
  groups: [],
  translations: {},
});
const MenuNavigationContext = createContext(unavailableNavigation);

export function MenuNavigationProvider({
  value,
  children,
}: {
  value: Promise<MenuNavigationResult>;
  children: React.ReactNode;
}) {
  return <MenuNavigationContext.Provider value={value}>{children}</MenuNavigationContext.Provider>;
}

export function useMenuNavigation() {
  return use(useContext(MenuNavigationContext));
}
