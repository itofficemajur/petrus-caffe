type RuntimeEnvironment = {
  NODE_ENV?: string;
  VERCEL_ENV?: string;
};

export function getContentfulCacheOptions(
  contentEnvironment: string,
  runtime: RuntimeEnvironment = process.env,
): { cache: 'force-cache'; next: { revalidate: number } } | { cache: 'no-store' } {
  const production =
    runtime.NODE_ENV === 'production' &&
    contentEnvironment !== 'stage' &&
    (!runtime.VERCEL_ENV || runtime.VERCEL_ENV === 'production');

  return production ? { cache: 'force-cache', next: { revalidate: 3600 } } : { cache: 'no-store' };
}
