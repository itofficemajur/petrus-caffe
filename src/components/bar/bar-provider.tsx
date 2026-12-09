'use client';

import { createContext } from 'react';

import type { BarResult } from '@/lib/bar/types';

const unavailableBar = Promise.resolve<BarResult>({ status: 'missing', data: null });
export const BarContext = createContext<Promise<BarResult>>(unavailableBar);

export function BarProvider({
  value,
  children,
}: {
  value: Promise<BarResult>;
  children: React.ReactNode;
}) {
  return <BarContext.Provider value={value}>{children}</BarContext.Provider>;
}
