'use client';

import { getImageProps } from 'next/image';

import { contentfulImageLoader } from './contentful-image-loader';

export type PreloadImageTarget =
  | { src: string; fill: true; sizes: string; unoptimized?: boolean }
  | { src: string; width: number; height: number; sizes?: string; unoptimized?: boolean };

const IMAGE_TIMEOUT_MS = 12000;
const warmedKeys = new Set<string>();
const inFlightKeys = new Set<string>();

function resolveTargetProps(target: PreloadImageTarget) {
  const { props } = getImageProps(
    'fill' in target
      ? {
          src: target.src,
          loader: target.src.startsWith('https://images.ctfassets.net/')
            ? contentfulImageLoader
            : undefined,
          fill: true,
          sizes: target.sizes,
          unoptimized: target.unoptimized,
          alt: '',
        }
      : {
          src: target.src,
          loader: target.src.startsWith('https://images.ctfassets.net/')
            ? contentfulImageLoader
            : undefined,
          width: target.width,
          height: target.height,
          sizes: target.sizes,
          unoptimized: target.unoptimized,
          alt: '',
        },
  );
  const key = `${props.src}|${props.srcSet ?? ''}|${props.sizes ?? ''}`;

  return { props, key };
}

export function warmImage(
  target: PreloadImageTarget,
  priority: 'low' | 'auto' = 'low',
): Promise<void> {
  if (typeof window === 'undefined' || !target.src) {
    return Promise.resolve();
  }
  const { props, key } = resolveTargetProps(target);
  if (warmedKeys.has(key) || inFlightKeys.has(key)) {
    return Promise.resolve();
  }
  inFlightKeys.add(key);

  return new Promise<void>((resolve) => {
    const img = new window.Image();
    let settled = false;
    const finish = (success: boolean) => {
      if (settled) {
        return;
      }
      settled = true;
      window.clearTimeout(timer);
      inFlightKeys.delete(key);
      if (success) {
        warmedKeys.add(key);
      }
      resolve();
    };
    const timer = window.setTimeout(() => finish(false), IMAGE_TIMEOUT_MS);
    const decodeAndFinish = () => {
      if (typeof img.decode === 'function') {
        void img
          .decode()
          .catch(() => undefined)
          .finally(() => finish(true));
      } else {
        finish(true);
      }
    };

    img.decoding = 'async';
    if (priority === 'low' && 'fetchPriority' in img) {
      img.fetchPriority = 'low';
    }
    img.onload = decodeAndFinish;
    img.onerror = () => finish(false);

    // Match Next.js attribute ordering so Safari does not fetch `src` before `srcset`/`sizes`.
    if (props.sizes) {
      img.sizes = props.sizes;
    }
    if (props.srcSet) {
      img.srcset = props.srcSet;
    }
    img.src = props.src;

    if (img.complete && img.naturalWidth > 0) {
      decodeAndFinish();
    }
  });
}
