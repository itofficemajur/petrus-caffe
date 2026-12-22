// Production uses a deployment snapshot and never calls the Delivery adapter.
// Local editing must see published stage updates on refresh.
export function getContentfulCacheOptions(): { cache: 'no-store' } {
  return { cache: 'no-store' };
}
