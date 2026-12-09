import { z } from 'zod';

import { routing } from '@/i18n/routing';

import type { BarImage, BarNode, BarResult } from './types';

const reference = z.object({ sys: z.object({ id: z.string() }) });
const text = z.string().trim().optional();
const fields = z.object({
  active: z.boolean().optional(),
  titleSR: text,
  titleEN: text,
  titleHU: text,
  titleDE: text,
  titleRU: text,
  descriptionSR: text,
  descriptionEN: text,
  descriptionHU: text,
  descriptionDE: text,
  descriptionRU: text,
  groups: z.array(reference).optional(),
  menuItems: z.array(reference).optional(),
  price: z.number().finite().nonnegative().optional(),
  priceAlternative: z.number().finite().nonnegative().optional(),
  quantity: z.union([z.string(), z.number().finite()]).optional(),
  unit: text,
  volume: z.union([z.string(), z.number().finite()]).optional(),
  available: z.boolean().optional(),
  image: reference.optional(),
  heroImage: reference.optional(),
});
const entry = z.object({ sys: z.object({ id: z.string(), contentType: reference }), fields });
const asset = z.object({
  sys: z.object({ id: z.string() }),
  fields: z.object({
    file: z.object({
      url: z.string(),
      details: z
        .object({
          image: z.object({ width: z.number().positive(), height: z.number().positive() }),
        })
        .optional(),
    }),
  }),
});
const response = z.object({
  total: z.number(),
  items: z.array(entry),
  includes: z
    .object({ Entry: z.array(entry).optional(), Asset: z.array(asset).optional() })
    .optional(),
});

export function mapBar(value: unknown): BarResult {
  const data = response.parse(flatten(value));
  if (data.total === 0) {
    return { status: 'missing', data: null };
  }
  if (
    data.total !== 1 ||
    data.items.length !== 1 ||
    data.items[0].sys.contentType.sys.id !== 'bar'
  ) {
    throw new Error('Expected one active Bar');
  }
  const entries = new Map((data.includes?.Entry ?? []).map((item) => [item.sys.id, item]));
  const assets = new Map((data.includes?.Asset ?? []).map((item) => [item.sys.id, item]));
  function image(ref: z.infer<typeof reference> | undefined): BarImage | undefined {
    if (!ref) {
      return undefined;
    }
    const value = assets.get(ref.sys.id);
    const dimensions = value?.fields.file.details?.image;
    if (!value || !dimensions) {
      throw new Error('Unresolved Bar image reference');
    }
    const url = new URL(value.fields.file.url, 'https://images.ctfassets.net');
    if (url.protocol !== 'https:' || url.hostname !== 'images.ctfassets.net') {
      throw new Error('Invalid Bar image URL');
    }

    return { url: url.href, ...dimensions };
  }
  function node(id: string, ancestors: string[]): BarNode | null {
    if (ancestors.includes(id)) {
      throw new Error('Circular Bar reference');
    }
    const value = entries.get(id);
    if (!value) {
      throw new Error('Unresolved published Bar reference');
    }
    const type = value.sys.contentType.sys.id;
    if (type !== 'drinkGroup' && type !== 'drink') {
      throw new Error('Unsupported Bar reference');
    }
    const f = value.fields;
    if (f.active !== true) {
      return null;
    }
    const titles: BarNode['titles'] = {};
    const descriptions: BarNode['descriptions'] = {};
    for (const locale of routing.locales) {
      const suffix = ({ sr: 'SR', en: 'EN', hu: 'HU', de: 'DE', ru: 'RU' } as const)[locale];
      titles[locale] = f[`title${suffix}`];
      descriptions[locale] = f[`description${suffix}`];
    }
    if (type === 'drink' && f.price === undefined) {
      throw new Error('Missing drink price');
    }

    return {
      id,
      kind: type === 'drinkGroup' ? 'group' : 'drink',
      titles,
      descriptions,
      price: f.price,
      priceAlternative: f.priceAlternative,
      quantity: f.quantity ?? f.volume,
      unit: f.unit,
      available: f.available,
      image: image(f.image),
      items:
        type === 'drinkGroup'
          ? (f.menuItems ?? [])
              .map((ref) => node(ref.sys.id, [...ancestors, id]))
              .filter((item): item is BarNode => item !== null)
          : [],
    };
  }
  const root = data.items[0].fields;
  const groups = (root.groups ?? [])
    .map((ref) => node(ref.sys.id, []))
    .filter((item): item is BarNode => item !== null);
  if (groups.some((item) => item.kind !== 'group')) {
    throw new Error('Bar groups must reference drinkGroup');
  }

  return { status: 'ready', data: { heroImage: image(root.heroImage), groups } };
}

function flatten(value: unknown): unknown {
  const data = z
    .object({
      items: z.array(z.unknown()),
      includes: z
        .object({ Entry: z.array(z.unknown()).optional(), Asset: z.array(z.unknown()).optional() })
        .optional(),
    })
    .passthrough()
    .parse(value);
  function item(value: unknown) {
    const data = z
      .object({ fields: z.record(z.string(), z.record(z.string(), z.unknown())) })
      .passthrough()
      .parse(value);

    return {
      ...data,
      fields: Object.fromEntries(
        Object.entries(data.fields).map(([key, localized]) => {
          const values = Object.values(localized);
          if (values.length > 1) {
            throw new Error('Expected explicit language fields in Bar');
          }

          return [key, values[0]];
        }),
      ),
    };
  }

  return {
    ...data,
    items: data.items.map(item),
    includes: { Entry: data.includes?.Entry?.map(item), Asset: data.includes?.Asset?.map(item) },
  };
}
