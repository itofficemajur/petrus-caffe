import { expect, test } from '@playwright/test';

import { mapMenu } from '../src/lib/menu/map-menu';
import { findMenuPath, resolveMenu } from '../src/lib/menu/types';

function ref(id: string) {
  return { sys: { id } };
}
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
    items: [entry('menu', 'menu', { active: true, groups: [ref('meat'), ref('hidden')] })],
    includes: {
      Entry: [
        entry('meat', 'category', {
          active: true,
          slug: 'mesa',
          titleSR: 'Mesa',
          titleEN: 'Meat',
          menuItems: [ref('white'), ref('red'), ref('direct')],
        }),
        entry('white', 'category', {
          active: true,
          slug: 'bela-mesa',
          titleSR: 'Bela mesa',
          titleEN: 'White meat',
          menuItems: [ref('second'), ref('first'), ref('inactive')],
        }),
        entry('red', 'category', {
          active: true,
          slug: 'crvena-mesa',
          titleSR: 'Crvena mesa',
          titleEN: 'Red meat',
        }),
        ...['second', 'first', 'direct', 'inactive'].map((id) =>
          entry(id, 'product', {
            active: id !== 'inactive',
            titleSR: id,
            titleEN: id,
            slugSR: `sr-${id}`,
            slugEN: `en-${id}`,
            price: 100,
            available: id !== 'first',
          }),
        ),
        entry('hidden', 'category', { active: false, slug: 'hidden', titleSR: 'Hidden' }),
      ],
    },
  };
}

test('reference order, mixed children and inactive filtering define the menu', () => {
  const menu = mapMenu(fixture());
  expect(menu.status).toBe('ready');
  expect(menu.groups.map((node) => node.id)).toEqual(['meat']);
  expect(menu.groups[0].items.map((node) => node.id)).toEqual(['white', 'red', 'direct']);
  expect(menu.groups[0].items[0].items.map((node) => node.id)).toEqual(['second', 'first']);
  expect(menu.groups[0].items[0].items[1].available).toBe(false);
});

test('direct hierarchical product routes resolve only through their parent references', () => {
  const menu = mapMenu(fixture());
  const result = resolveMenu(menu.groups, ['mesa', 'bela-mesa', 'sr-first'], 'sr');
  expect(result?.node?.id).toBe('first');
  expect(resolveMenu(menu.groups, ['bela-mesa', 'sr-first'], 'sr')).toBeNull();
  expect(resolveMenu(menu.groups, ['mesa', 'bela-mesa', 'en-first'], 'sr')).toBeNull();
  expect(resolveMenu(menu.groups, ['mesa', 'bela-mesa', 'sr-inactive'], 'sr')).toBeNull();
  expect(findMenuPath(menu.groups, ['meat', 'white', 'first'], 'en')).toEqual([
    'mesa',
    'bela-mesa',
    'en-first',
  ]);
  expect(findMenuPath(menu.groups, ['meat', 'white', 'first'], 'hu')).toBeNull();
});

test('missing, ambiguous and malformed menus are distinct from an empty category', () => {
  expect(mapMenu({ total: 0, items: [] }).status).toBe('missing');
  expect(() => mapMenu({ ...fixture(), total: 2 })).toThrow();
  expect(() => mapMenu({ total: 1, items: [{}] })).toThrow();
  expect(resolveMenu(mapMenu(fixture()).groups, ['mesa', 'crvena-mesa'], 'sr')?.items).toEqual([]);
});

test('cycles, unresolved references and duplicate sibling slugs reject invalid data', () => {
  const cyclic = fixture();
  cyclic.includes.Entry.push(
    entry('loop', 'category', { active: true, slug: 'loop', menuItems: [ref('loop')] }),
  );
  cyclic.items = [entry('menu', 'menu', { active: true, groups: [ref('loop')] })];
  expect(() => mapMenu(cyclic)).toThrow('Circular');
  expect(() =>
    mapMenu({ ...fixture(), items: [entry('menu', 'menu', { groups: [ref('missing')] })] }),
  ).toThrow('Unresolved');
  const duplicate = fixture();
  duplicate.includes.Entry.push(
    entry('another', 'category', { active: true, slug: 'mesa', titleSR: 'Other' }),
  );
  duplicate.items = [entry('menu', 'menu', { groups: [ref('meat'), ref('another')] })];
  expect(() => mapMenu(duplicate)).toThrow('Duplicate');
});
