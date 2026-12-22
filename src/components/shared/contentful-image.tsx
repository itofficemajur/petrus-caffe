'use client';

import Image, { type ImageProps } from 'next/image';

import { contentfulImageLoader } from '@/lib/media/contentful-image-loader';

export function ContentfulImage({ alt, ...props }: Omit<ImageProps, 'loader'>) {
  return <Image alt={alt} {...props} loader={contentfulImageLoader} />;
}
