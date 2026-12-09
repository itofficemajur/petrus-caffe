import type { Locale } from '@/i18n/routing';

export type BarImage = { url: string; width: number; height: number };
export type BarNode = {
  id: string;
  kind: 'group' | 'drink';
  titles: Partial<Record<Locale, string>>;
  descriptions: Partial<Record<Locale, string>>;
  price?: number;
  priceAlternative?: number;
  quantity?: string | number;
  unit?: string;
  available?: boolean;
  image?: BarImage;
  items: BarNode[];
};
export type BarData = { heroImage?: BarImage; groups: BarNode[] };
export type BarResult =
  | { status: 'ready'; data: BarData }
  | { status: 'configuration' | 'missing' | 'error'; data: null };
