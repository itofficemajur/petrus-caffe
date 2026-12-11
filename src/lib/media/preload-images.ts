'use client';

import { getImageProps } from 'next/image';

export type PreloadImageTarget =
  | { src: string; fill: true; sizes: string; unoptimized?: boolean }
  | { src: string; width: number; height: number; sizes?: string; unoptimized?: boolean };

type QueueEntry = { target: PreloadImageTarget; key: string };

const CONCURRENCY = 4;
const IMAGE_TIMEOUT_MS = 12000;

const warmedKeys = new Set<string>();
const inFlightKeys = new Set<string>();
const queuedKeys = new Set<string>();
const pendingQueue: QueueEntry[] = [];
let activeWorkers = 0;

function resolveTargetProps(target: PreloadImageTarget) {
  const { props } = getImageProps(
    'fill' in target
      ? {
          src: target.src,
          fill: true,
          sizes: target.sizes,
          unoptimized: target.unoptimized,
          alt: '',
        }
      : {
          src: target.src,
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

function shouldSkipBackgroundPreload(): boolean {
  if (typeof navigator === 'undefined') {
    return true;
  }
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  if (nav.connection?.saveData) {
    return true;
  }
  const type = nav.connection?.effectiveType;

  return type === '2g' || type === 'slow-2g';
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

async function runWorker() {
  while (pendingQueue.length > 0) {
    const next = pendingQueue.shift();
    if (!next) {
      continue;
    }
    queuedKeys.delete(next.key);
    await warmImage(next.target, 'low');
  }
}

export function enqueueWarmImages(targets: readonly PreloadImageTarget[]) {
  if (typeof window === 'undefined' || shouldSkipBackgroundPreload()) {
    return;
  }
  for (const target of targets) {
    if (!target.src) {
      continue;
    }
    const { key } = resolveTargetProps(target);
    if (warmedKeys.has(key) || inFlightKeys.has(key) || queuedKeys.has(key)) {
      continue;
    }
    queuedKeys.add(key);
    pendingQueue.push({ target, key });
  }
  while (activeWorkers < CONCURRENCY && pendingQueue.length > 0) {
    activeWorkers += 1;
    void runWorker().finally(() => {
      activeWorkers -= 1;
    });
  }
}

export function scheduleAfterLoad(callback: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => undefined;
  }
  let cancelled = false;
  let started = false;
  let idleId: number | undefined;
  let idleTimerId: number | undefined;
  let fallbackTimerId: number | undefined;

  const trigger = () => {
    if (cancelled || started) {
      return;
    }
    started = true;
    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(
        () => {
          if (!cancelled) {
            callback();
          }
        },
        { timeout: 300 },
      );
    } else {
      idleTimerId = window.setTimeout(() => {
        if (!cancelled) {
          callback();
        }
      }, 0);
    }
  };

  if (document.readyState === 'complete') {
    trigger();
  } else {
    window.addEventListener('load', trigger, { once: true });
    // Avoid blocking background warming if a lazy third-party embed delays window load.
    fallbackTimerId = window.setTimeout(trigger, 1500);
  }

  return () => {
    cancelled = true;
    window.removeEventListener('load', trigger);
    if (fallbackTimerId !== undefined) {
      window.clearTimeout(fallbackTimerId);
    }
    if (idleId !== undefined && typeof window.cancelIdleCallback === 'function') {
      window.cancelIdleCallback(idleId);
    }
    if (idleTimerId !== undefined) {
      window.clearTimeout(idleTimerId);
    }
  };
}
