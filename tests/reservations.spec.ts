import { expect, test } from '@playwright/test';

import content from '../src/content/reservations.json';
import english from '../src/messages/en.json';

const paths = {
  sr: 'rezervacije',
  en: 'reservations',
  hu: 'asztalfoglalas',
  de: 'reservierungen',
  ru: 'bronirovanie',
};

for (const [locale, slug] of Object.entries(paths)) {
  test(`reservations preserves source content and responsive form in ${locale}`, async ({
    page,
  }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize({ width: 1440, height: 1000 });
    const response = await page.goto(`/${locale}/${slug}`);
    expect(response?.status()).toBe(200);
    const copy = content[locale as keyof typeof content];
    await expect(page).toHaveTitle(copy.title);
    const main = page.locator('[data-component="reservations-page"]');
    await expect(main.getByRole('heading', { level: 1 })).toHaveText(copy.heading);
    for (const paragraph of copy.paragraphs) {
      await expect(main.getByText(paragraph, { exact: true })).toBeVisible();
    }
    const form = main.getByRole('form');
    for (const [index, field] of copy.fields.entries()) {
      await expect(
        form.locator('input:not([type="hidden"]), select, textarea').nth(index),
      ).toHaveAccessibleName(field.label);
    }
    await expect(form.locator('input[required]')).toHaveCount(6);
    await expect(form.getByRole('combobox')).toHaveAttribute('required', '');
    await expect(form.getByRole('button', { name: copy.submit, exact: true })).toBeVisible();
    const reservations = page
      .getByRole('contentinfo')
      .getByRole('link', { name: new RegExp(`^${copy.heading}$`, 'i'), exact: true });
    await expect(reservations).toHaveAttribute('href', `/${locale}/${slug}`);
    await expect(reservations).toHaveAttribute('aria-current', 'page');
    if (locale === 'sr') {
      await page.evaluate(() => document.fonts.ready);
      const first = await form.locator('input').first().boundingBox();
      expect(first?.x).toBeCloseTo(337.1875, 0);
      expect(first?.y).toBeCloseTo(623.0625, 0);
    }
    for (const width of [1440, 768, 390]) {
      await page.setViewportSize({ width, height: 1000 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      const date = await form.locator('#reservation-date').boundingBox();
      const time = await form.locator('#reservation-time').boundingBox();
      if (width > 640) {
        expect(date?.y).toBe(time?.y);
      } else {
        expect(time!.y).toBeGreaterThan(date!.y);
      }
      if (locale === 'sr') {
        await page.screenshot({
          path: testInfo.outputPath(`reservations-${width}.png`),
          fullPage: true,
        });
      }
    }
    expect(errors).toEqual([]);
  });
}

test('all reservation entry points use the current locale and language switching preserves the page', async ({
  page,
}) => {
  for (const [locale, slug] of Object.entries(paths)) {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(`/${locale}`);
    const label = new RegExp(`^${content[locale as keyof typeof content].heading}$`, 'i');
    const header = page.getByRole('banner').getByRole('link', { name: label, exact: true });
    const footer = page.getByRole('contentinfo').getByRole('link', { name: label, exact: true });
    const banner = page.locator('[data-component="reservation-banner"]').getByRole('link');
    for (const link of [header, footer, banner]) {
      await expect(link).toHaveAttribute('href', `/${locale}/${slug}`);
    }
    await header.click();
    await expect(page).toHaveURL(`http://localhost:3102/${locale}/${slug}`);
    await expect(header).toHaveAttribute('aria-current', 'page');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('banner').getByRole('button').last().click();
    const drawer = page.getByRole('dialog');
    const mobile = drawer.getByRole('link', { name: label, exact: true });
    await expect(mobile).toHaveAttribute('href', `/${locale}/${slug}`);
    await mobile.click();
    await expect(drawer).not.toBeVisible();
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/sr/rezervacije?source=home#reservation-date');
  for (const [language, path] of [
    ['English', '/en/reservations'],
    ['Magyar', '/hu/asztalfoglalas'],
    ['Deutsch', '/de/reservierungen'],
    ['Русский', '/ru/bronirovanie'],
    ['Srpski', '/sr/rezervacije'],
  ]) {
    await page.getByRole('banner').getByRole('link', { name: language, exact: true }).click();
    await expect(page).toHaveURL(`http://localhost:3102${path}?source=home#reservation-date`);
  }
});

test('reservation form validates input and never claims an unconnected request was sent', async ({
  page,
}) => {
  const posts: string[] = [];
  page.on('request', (request) => {
    if (request.method() === 'POST') {
      posts.push(request.url());
    }
  });
  await page.goto('/en/reservations');
  const form = page.getByRole('form');
  await form.getByRole('button', { name: 'SEND', exact: true }).click();
  await expect(form.getByRole('status')).toHaveCount(0);
  await form.locator('#reservation-fullName').fill('Gallery Test');
  await form.locator('#reservation-date').fill('12/04/2030');
  await form.locator('#reservation-time').fill('19:30');
  await form.locator('#reservation-guests').fill('2');
  await form.locator('#reservation-zone').selectOption({ index: 1 });
  await form.locator('#reservation-phone').fill('+381 60 123 4567');
  await form.locator('#reservation-email').fill('visitor@example.com');
  await form.getByRole('button', { name: 'SEND', exact: true }).click();
  await expect(form.getByRole('status')).toContainText(english.Reservations.notConnected);
  await expect(form.getByRole('status').getByRole('link')).toHaveAttribute(
    'href',
    'tel:+38166323424',
  );
  expect(posts).toEqual([]);
});

test('guest count supports gold steppers, keyboard entry and a minimum of one', async ({
  page,
}) => {
  await page.goto('/en/reservations');
  const guests = page.getByRole('spinbutton', { name: 'Number of persons', exact: true });
  const increase = page.getByRole('button', {
    name: english.Reservations.increaseGuests,
    exact: true,
  });
  const decrease = page.getByRole('button', {
    name: english.Reservations.decreaseGuests,
    exact: true,
  });
  await expect(guests).toHaveValue('');
  await increase.click();
  await expect(guests).toHaveValue('1');
  await expect(decrease).toBeDisabled();
  await increase.click();
  await expect(guests).toHaveValue('2');
  await decrease.click();
  await expect(guests).toHaveValue('1');
  await guests.fill('3');
  await guests.press('ArrowUp');
  await expect(guests).toHaveValue('4');
  await guests.press('ArrowDown');
  await expect(guests).toHaveValue('3');
  await guests.press('Alt+ArrowUp');
  await expect(guests).toHaveValue('4');
  await guests.fill('0');
  await page.locator('#reservation-phone').click();
  await expect(guests).toHaveValue('1');
  await guests.fill('2.5');
  expect(await guests.evaluate((element: HTMLInputElement) => element.validity.valid)).toBe(false);
  await guests.fill('2');
  expect(await guests.evaluate((element: HTMLInputElement) => element.validity.valid)).toBe(true);
});
