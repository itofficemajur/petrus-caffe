import { pagePaths } from '@/i18n/pathnames';

// Transcribed from the owner-supplied header/footer screenshots.
// Replace with validated Contentful siteSettings when the CMS is connected.
export const restaurant = {
  name: 'Petrus Caffe Gallery Bar',
  reservations: {
    sender: 'rezervacije@petruscaffe.com',
    production: 'rezervacije@petruscaffe.com',
    stage: 'igorbezanovic@gmail.com',
  },
  phone: '+381 66 323 424',
  phoneHref: 'tel:+38166323424',
  orderUrl: 'https://order.site/restoran-petrus/en/srb/novi_sad/restaurant/restoran-petrus-sf',
  email: 'petrus@petruscaffe.com',
  directionsUrl:
    'https://www.google.com/maps/dir/?api=1&destination=Petrus+Caffe%2C+Modene%2C+Novi+Sad%2C+Serbia',
  street: 'Trg slobode 4',
  city: '21000 Novi Sad',
  social: {
    instagram: 'https://www.instagram.com/petrus_ns/',
    facebook: 'https://www.facebook.com/petrusgastrobar/',
  },
  hours: { week: '08:00 – 00:00', weekend: '08:00 – 01:00' },
} as const;

export const menuEntryHref = {
  pathname: '/menu/[...segments]' as const,
  params: { segments: ['dorucak'] },
};

export const navigation = [
  { key: 'food', href: '/menu' },
  { key: 'bar', href: '/bar' },
  { key: 'gallery', href: '/gallery' },
  { key: 'contact', href: '/contact' },
  { key: 'order', href: '/order' },
] as const;

export const indexablePaths = pagePaths.filter((path) => path !== '/menu');

export function getSiteUrl() {
  const deploymentUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined;
  const url = new URL(process.env.NEXT_PUBLIC_SITE_URL || deploymentUrl || 'http://localhost:3000');
  if (!['https:', 'http:'].includes(url.protocol)) {
    throw new Error('Invalid site URL protocol');
  }

  return url.origin;
}

export const siteConfig = {
  baseUrl: getSiteUrl(),
  allowIndexing: true,
} as const;
