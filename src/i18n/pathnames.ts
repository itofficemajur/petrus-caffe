// Stable internal paths map to their public URLs in each language.
export const pathnames = {
  '/': '/',
  '/menu': { sr: '/jelovnik', en: '/menu', hu: '/etlap', de: '/speisekarte', ru: '/menyu' },
  '/menu/[...segments]': {
    sr: '/jelovnik/[...segments]',
    en: '/menu/[...segments]',
    hu: '/etlap/[...segments]',
    de: '/speisekarte/[...segments]',
    ru: '/menyu/[...segments]',
  },
  '/bar': '/bar',
  '/gallery': { sr: '/galerija', en: '/gallery', hu: '/galeria', de: '/galerie', ru: '/galereya' },
  '/contact': { sr: '/kontakt', en: '/contact', hu: '/kapcsolat', de: '/kontakt', ru: '/kontakty' },
  '/reservations': {
    sr: '/rezervacije',
    en: '/reservations',
    hu: '/asztalfoglalas',
    de: '/reservierungen',
    ru: '/bronirovanie',
  },
  '/order': { sr: '/poruci', en: '/order', hu: '/rendeles', de: '/bestellen', ru: '/zakaz' },
  '/privacy-policy': {
    sr: '/politika-privatnosti',
    en: '/privacy-policy',
    hu: '/adatvedelmi-tajekoztato',
    de: '/datenschutz',
    ru: '/politika-konfidentsialnosti',
  },
} as const;

export type PagePath = Exclude<keyof typeof pathnames, '/menu/[...segments]'>;
export const pagePaths = Object.keys(pathnames).filter(
  (path) => !path.includes('[...'),
) as PagePath[];

export function isPagePath(path: string): path is PagePath {
  return pagePaths.includes(path as PagePath);
}
