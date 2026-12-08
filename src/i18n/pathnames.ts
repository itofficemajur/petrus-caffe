// Stable internal paths map to their public URLs in each language.
export const pathnames = {
  '/': '/',
  '/menu': { sr: '/jelovnik', en: '/menu', hu: '/etlap', de: '/speisekarte', ru: '/menyu' },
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

export type PagePath = keyof typeof pathnames;
export const pagePaths = Object.keys(pathnames) as PagePath[];

export function isPagePath(path: string): path is PagePath {
  return Object.hasOwn(pathnames, path);
}
