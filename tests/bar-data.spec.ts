import { expect, test } from '@playwright/test';

import { mapBar } from '../src/lib/bar/map-bar';

const ref = (id: string) => ({ sys: { id } });
function entry(id: string, type: string, fields: Record<string, unknown>) {
  return {
    sys: { id, contentType: ref(type) },
    fields: Object.fromEntries(
      Object.entries(fields).map(([key, value]) => [key, { 'en-US': value }]),
    ),
  };
}
function fixture() {
  return {
    total: 1,
    items: [
      entry('bar', 'bar', { active: true, groups: [ref('cocktails')], heroImage: ref('hero') }),
    ],
    includes: {
      Entry: [
        entry('cocktails', 'drinkGroup', {
          active: true,
          titleSR: 'Cocktails',
          titleEN: 'Cocktails',
          menuItems: [ref('second'), ref('nested'), ref('hidden'), ref('first')],
        }),
        entry('nested', 'drinkGroup', {
          active: true,
          titleSR: 'Nested',
          menuItems: [ref('deep')],
        }),
        entry('second', 'drink', {
          active: true,
          titleSR: 'Second',
          descriptionSR: 'Description',
          price: 200,
          quantity: '0.2',
          unit: 'l',
        }),
        entry('first', 'drink', { active: true, titleSR: 'First', price: 100, available: false }),
        entry('deep', 'drink', { active: true, titleSR: 'Deep', price: 300 }),
        entry('hidden', 'drink', { active: false }),
      ],
      Asset: [
        {
          sys: { id: 'hero' },
          fields: {
            file: {
              'en-US': {
                url: '//images.ctfassets.net/example/hero.webp',
                details: { image: { width: 1500, height: 1000 } },
              },
            },
          },
        },
      ],
    },
  };
}

test('Bar maps ordered mixed references, nested drinks, quantities and CMS hero', () => {
  const result = mapBar(fixture());
  expect(result.status).toBe('ready');
  if (result.status !== 'ready') {
    throw new Error('Expected ready Bar');
  }
  const children = result.data.groups[0].items;
  expect(children.map((node) => node.id)).toEqual(['second', 'nested', 'first']);
  expect(children[1].items[0].id).toBe('deep');
  expect(children[0]).toMatchObject({
    price: 200,
    quantity: '0.2',
    unit: 'l',
    descriptions: { sr: 'Description' },
  });
  expect(children[2].available).toBe(false);
  expect(children[0].titles.hu).toBeUndefined();
  expect(result.data.heroImage).toEqual({
    url: 'https://images.ctfassets.net/example/hero.webp',
    width: 1500,
    height: 1000,
  });
});

test('Bar distinguishes missing data and rejects invalid or unresolved reference graphs', () => {
  expect(mapBar({ total: 0, items: [] }).status).toBe('missing');
  expect(() => mapBar({ ...fixture(), total: 2 })).toThrow();
  const missing = fixture();
  missing.includes.Entry = missing.includes.Entry.filter((item) => item.sys.id !== 'deep');
  expect(() => mapBar(missing)).toThrow('Unresolved');
  const cycle = fixture();
  cycle.includes.Entry.push(
    entry('loop', 'drinkGroup', { active: true, menuItems: [ref('loop')] }),
  );
  cycle.items = [entry('bar', 'bar', { groups: [ref('loop')] })];
  expect(() => mapBar(cycle)).toThrow('Circular');
  const invalid = fixture();
  invalid.includes.Entry.push(entry('bad', 'drink', { active: true, price: -1 }));
  expect(() => mapBar(invalid)).toThrow();
});

test('Bar preserves two numeric CMS prices and rejects invalid alternatives', () => {
  const value = fixture();
  value.includes.Entry.push(
    entry('mojito', 'drink', {
      active: true,
      titleSR: 'Mojito',
      price: 670,
      priceAlternative: 720,
    }),
  );
  value.includes.Entry.push(
    entry('priced-group', 'drinkGroup', {
      active: true,
      titleSR: 'Cocktails',
      menuItems: [ref('mojito')],
    }),
  );
  value.items = [entry('bar', 'bar', { groups: [ref('priced-group')] })];
  const result = mapBar(value);
  expect(result.status).toBe('ready');
  if (result.status !== 'ready') {
    throw new Error('Expected ready Bar');
  }
  expect(result.data.groups[0].items[0]).toMatchObject({ price: 670, priceAlternative: 720 });
  for (const priceAlternative of [-1, '670/720', Infinity]) {
    const invalid = structuredClone(value);
    invalid.includes.Entry = invalid.includes.Entry.map((item) =>
      item.sys.id === 'mojito'
        ? entry('mojito', 'drink', { active: true, price: 670, priceAlternative })
        : item,
    );
    expect(() => mapBar(invalid)).toThrow();
  }
});
