'use client';

import { createContext, use, useContext } from 'react';

import type { MenuResult } from '@/lib/menu/types';

const unavailableMenu = Promise.resolve<MenuResult>({ status: 'missing', groups: [] });
const MenuContext = createContext<Promise<MenuResult>>(unavailableMenu);
export function MenuProvider({
  value,
  children,
}: {
  value: Promise<MenuResult>;
  children: React.ReactNode;
}) {
  return <MenuContext.Provider value={value}>{children}</MenuContext.Provider>;
}
export function useMenu() {
  return use(useContext(MenuContext));
}
