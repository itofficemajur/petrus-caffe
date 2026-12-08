'use client';
import createCache from '@emotion/cache';
import { CacheProvider } from '@emotion/react';
import { useServerInsertedHTML } from 'next/navigation';
import { useState } from 'react';

// Collect styles per request and insert them in the head before streamed content.
// Global styles keep Emotion's -global marker so the client can hydrate them.
export function EmotionRegistry({ children }: { children: React.ReactNode }) {
  const [{ cache, flush }] = useState(() => {
    const cache = createCache({ key: 'petrus' });
    cache.compat = true;
    const originalInsert = cache.insert;
    let pending: { name: string; global: boolean }[] = [];
    cache.insert = (...args) => {
      const [selector, serialized] = args;
      if (cache.inserted[serialized.name] === undefined) {
        pending.push({ name: serialized.name, global: selector === '' });
      }

      return originalInsert(...args);
    };

    return {
      cache,
      flush: () => {
        const styles = pending;
        pending = [];

        return styles;
      },
    };
  });
  useServerInsertedHTML(() => {
    const inserted = flush();
    if (!inserted.length) {
      return null;
    }

    return (
      <>
        {inserted.map(({ name, global }) => {
          const css = cache.inserted[name];
          if (typeof css !== 'string') {
            return null;
          }

          return (
            <style
              key={name}
              data-emotion={`${cache.key}${global ? '-global' : ''} ${name}`}
              dangerouslySetInnerHTML={{ __html: css }}
            />
          );
        })}
      </>
    );
  });

  return <CacheProvider value={cache}>{children}</CacheProvider>;
}
