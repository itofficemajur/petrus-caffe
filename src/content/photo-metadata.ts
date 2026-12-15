import descriptions from '@/content/photo-descriptions.json';
import type { Locale } from '@/i18n/routing';

// Original migration filenames and public URLs remain stable.
export function getPhotoDescription(src: string, locale: Locale): string {
  const filename = src.slice(src.lastIndexOf('/') + 1);
  const copy = descriptions[filename as keyof typeof descriptions];
  if (!copy) {
    throw new Error(`Missing local photo description: ${filename}`);
  }

  return copy[locale];
}
