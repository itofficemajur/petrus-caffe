import 'server-only';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { z } from 'zod';

const schema = z.object({
  environment: z.string(),
  space: z.string(),
  generatedAt: z.string().datetime(),
  menu: z.unknown(),
  bar: z.unknown(),
});
let snapshot: z.infer<typeof schema> | undefined;

export function readContentfulSnapshot(type: 'menu' | 'bar'): unknown {
  snapshot ??= schema.parse(
    JSON.parse(readFileSync(join(process.cwd(), '.contentful-build/content.json'), 'utf8')),
  );
  const environment =
    process.env.CONTENTFUL_ENVIRONMENT || process.env.CONTENTFUL_ENVIRONMENT_ID || 'stage';
  const expected = process.env.VERCEL_ENV === 'production' ? 'master' : 'stage';
  if (
    snapshot.environment !== environment ||
    snapshot.space !== process.env.CONTENTFUL_SPACE_ID ||
    (process.env.VERCEL_ENV && environment !== expected)
  ) {
    throw new Error('Contentful build snapshot does not match the deployment environment');
  }

  return snapshot[type];
}
