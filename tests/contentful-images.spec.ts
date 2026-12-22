import { expect, test } from '@playwright/test';

import { contentfulImageLoader } from '../src/lib/media/contentful-image-loader';

test('Contentful images resize at their own CDN without exceeding the service limit', () => {
  const url = new URL(
    contentfulImageLoader({
      src: 'https://images.ctfassets.net/space/photo/image.jpg',
      width: 640,
    }),
  );
  expect(url.searchParams.get('w')).toBe('640');
  expect(url.searchParams.get('fm')).toBe('webp');
  expect(url.searchParams.get('q')).toBe('75');
  expect(
    new URL(contentfulImageLoader({ src: url.href, width: 6000, quality: 85 })).searchParams.get(
      'w',
    ),
  ).toBe('4000');
  expect(() =>
    contentfulImageLoader({ src: 'https://example.com/image.jpg', width: 640 }),
  ).toThrow();
});
