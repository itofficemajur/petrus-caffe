import type { ImageLoaderProps } from 'next/image';

// Contentful handles resizing at its own CDN; local images retain Next's optimizer.
export function contentfulImageLoader({ src, width, quality }: ImageLoaderProps): string {
  const url = new URL(src);
  if (url.protocol !== 'https:' || url.hostname !== 'images.ctfassets.net') {
    throw new Error('Expected a validated Contentful image URL');
  }
  url.searchParams.set('w', String(Math.min(width, 4000)));
  url.searchParams.set('q', String(quality ?? 75));
  url.searchParams.set('fm', 'webp');

  return url.href;
}
