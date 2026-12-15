import { z } from 'zod';

import { type Locale, routing } from '@/i18n/routing';

import type { MenuNode, MenuResult } from './types';

const reference = z.object({ sys: z.object({ id: z.string() }) });
const text = z.string().trim().optional();
const fieldsSchema = z.object({
  imageAltSR: text,
  imageAltEN: text,
  imageAltHU: text,
  imageAltDE: text,
  imageAltRU: text,
  titleSR: text,
  slugSR: text,
  descriptionSR: text,
  titleEN: text,
  slugEN: text,
  descriptionEN: text,
  titleHU: text,
  slugHU: text,
  descriptionHU: text,
  titleDE: text,
  slugDE: text,
  descriptionDE: text,
  titleRU: text,
  slugRU: text,
  descriptionRU: text,
  active: z.boolean().optional(),
  slug: text,
  groups: z.array(reference).optional(),
  menuItems: z.array(reference).optional(),
  price: z.number().finite().nonnegative().optional(),
  priceAlternative: z.number().finite().nonnegative().optional(),
  showImage: z.boolean().optional(),
  menuPresentation: z.enum(['feature', 'list', 'notice']).optional(),
  available: z.boolean().optional(),
  noIndex: z.boolean().optional(),
  noFollow: z.boolean().optional(),
  image: reference.optional(),
});
const entrySchema = z.object({
  sys: z.object({ id: z.string(), contentType: reference }),
  fields: fieldsSchema,
});
const responseSchema = z.object({
  total: z.number(),
  items: z.array(entrySchema),
  includes: z
    .object({
      Entry: z.array(entrySchema).optional(),
      Asset: z
        .array(
          z.object({
            sys: z.object({ id: z.string() }),
            fields: z.object({
              title: text,
              description: text,
              file: z.object({
                url: z.string(),
                details: z
                  .object({
                    image: z.object({
                      width: z.number().positive(),
                      height: z.number().positive(),
                    }),
                  })
                  .optional(),
              }),
            }),
          }),
        )
        .optional(),
    })
    .optional(),
});

export function mapMenu(value: unknown): MenuResult {
  const data = responseSchema.parse(flattenDefaultLocale(value));
  if (data.total === 0) {
    return { status: 'missing', groups: [] };
  }
  if (data.total !== 1 || data.items.length !== 1) {
    throw new Error('Expected one active menu');
  }
  const entries = new Map(
    [...data.items, ...(data.includes?.Entry ?? [])].map((entry) => [entry.sys.id, entry]),
  );
  const assets = new Map((data.includes?.Asset ?? []).map((asset) => [asset.sys.id, asset]));
  function mapNode(id: string, ancestors: string[]): MenuNode | null {
    if (ancestors.includes(id)) {
      throw new Error('Circular menu reference');
    }
    const entry = entries.get(id);
    if (!entry) {
      throw new Error('Unresolved published menu reference');
    }
    const kind = entry.sys.contentType.sys.id;
    if (kind !== 'category' && kind !== 'product') {
      throw new Error('Unsupported menu reference');
    }
    const fields = entry.fields;
    if (fields.active !== true) {
      return null;
    }
    const titles: MenuNode['titles'] = {};
    const slugs: MenuNode['slugs'] = {};
    const descriptions: MenuNode['descriptions'] = {};
    const imageAlts: Partial<Record<Locale, string>> = {};
    for (const locale of routing.locales) {
      const suffix = ({ sr: 'SR', en: 'EN', hu: 'HU', de: 'DE', ru: 'RU' } as const)[locale];
      titles[locale] = fields[`title${suffix}`];
      imageAlts[locale] = fields[`imageAlt${suffix}`];
      descriptions[locale] = fields[`description${suffix}`];
      const slug = kind === 'category' ? fields.slug : fields[`slug${suffix}`];
      if (slug && (slug === '.' || slug === '..' || !/^[^/\\?#\s]+$/.test(slug))) {
        throw new Error('Invalid menu slug');
      }
      slugs[locale] = slug;
    }
    const items =
      kind === 'category'
        ? (fields.menuItems ?? [])
            .map((ref) => mapNode(ref.sys.id, [...ancestors, id]))
            .filter((item): item is MenuNode => item !== null)
        : [];
    validateSiblings(items);
    const asset = fields.image ? assets.get(fields.image.sys.id) : undefined;
    const dimensions = asset?.fields.file.details?.image;
    const imageUrl = asset
      ? new URL(asset.fields.file.url, 'https://images.ctfassets.net')
      : undefined;
    const image =
      dimensions && imageUrl?.protocol === 'https:' && imageUrl.hostname === 'images.ctfassets.net'
        ? {
            url: imageUrl.href,
            ...dimensions,
            alt: asset?.fields.description ?? asset?.fields.title ?? '',
            alts: imageAlts,
          }
        : undefined;

    return {
      id,
      kind,
      titles,
      slugs,
      descriptions,
      price: fields.price,
      priceAlternative: fields.priceAlternative,
      showImage: fields.showImage,
      menuPresentation: fields.menuPresentation,
      available: fields.available,
      noIndex: fields.noIndex,
      noFollow: fields.noFollow,
      image,
      items,
    };
  }
  const groups = (data.items[0].fields.groups ?? [])
    .map((ref) => mapNode(ref.sys.id, []))
    .filter((node): node is MenuNode => node !== null);
  if (groups.some((node) => node.kind !== 'category')) {
    throw new Error('Menu groups must be categories');
  }
  validateSiblings(groups);

  return { status: 'ready', groups };
}

function validateSiblings(nodes: MenuNode[]) {
  for (const locale of routing.locales) {
    const slugs = nodes.map((node) => node.slugs[locale]).filter(Boolean);
    if (new Set(slugs).size !== slugs.length) {
      throw new Error('Duplicate menu slugs');
    }
  }
}

// locale=* avoids CMS locale fallback. Explicit titleXX fields retain their own translations.
function flattenDefaultLocale(value: unknown): unknown {
  const schema = z
    .object({ items: z.array(z.unknown()), includes: z.record(z.string(), z.unknown()).optional() })
    .passthrough();
  const data = schema.parse(value);
  function flatten(entry: unknown) {
    const parsed = z
      .object({ fields: z.record(z.string(), z.record(z.string(), z.unknown())) })
      .passthrough()
      .parse(entry);

    return {
      ...parsed,
      fields: Object.fromEntries(
        Object.entries(parsed.fields).map(([key, values]) => {
          const candidates = Object.values(values);
          // These models use explicit per-language fields, rather than Contentful field localization.
          if (candidates.length > 1) {
            throw new Error('Expected nonlocalized explicit language fields');
          }

          return [key, candidates[0]];
        }),
      ),
    };
  }

  return {
    ...data,
    items: data.items.map(flatten),
    includes: data.includes
      ? Object.fromEntries(
          Object.entries(data.includes).map(([key, entries]) => [
            key,
            Array.isArray(entries) ? entries.map(flatten) : entries,
          ]),
        )
      : undefined,
  };
}
