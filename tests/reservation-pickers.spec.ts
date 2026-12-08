import { expect, test } from '@playwright/test';

import de from '../src/messages/de.json';
import en from '../src/messages/en.json';
import hu from '../src/messages/hu.json';
import ru from '../src/messages/ru.json';
import sr from '../src/messages/sr.json';

const locales = {
  sr: { slug: 'rezervacije', copy: sr.Reservations },
  en: { slug: 'reservations', copy: en.Reservations },
  hu: { slug: 'asztalfoglalas', copy: hu.Reservations },
  de: { slug: 'reservierungen', copy: de.Reservations },
  ru: { slug: 'bronirovanie', copy: ru.Reservations },
};

for (const [locale, { slug, copy }] of Object.entries(locales)) {
  test(`reservation pickers support localized selection, keyboard and mobile layout in ${locale}`, async ({
    page,
  }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(`/${locale}/${slug}`);
    const date = page.locator('#reservation-date');
    const time = page.locator('#reservation-time');
    await date.click({ position: { x: 20, y: 20 } });
    const calendar = page.getByRole('application', { name: copy.chooseDate });
    await expect(calendar).toBeVisible();
    const month = await calendar.getByRole('grid').getAttribute('aria-label');
    await calendar.getByRole('button', { name: copy.nextPeriod, exact: true }).click();
    await expect(calendar.getByRole('grid')).not.toHaveAttribute('aria-label', month!);
    await calendar.getByRole('button', { name: copy.previousPeriod, exact: true }).click();
    await expect(calendar.getByRole('grid')).toHaveAttribute('aria-label', month!);
    if (locale === 'sr') {
      expect(await calendar.innerText()).not.toMatch(/[А-Яа-я]/);
      await calendar.screenshot({
        path: testInfo.outputPath('calendar-desktop.png'),
        animations: 'disabled',
      });
    }
    const day = calendar
      .locator(
        '[data-part="table-cell-trigger"][data-value]:not([data-outside-range]):not([data-disabled])',
      )
      .first();
    const selected = await day.getAttribute('data-value');
    await day.click();
    await expect(calendar).not.toBeVisible();
    await expect(page.locator('input[type="hidden"][name="date"]')).toHaveValue(selected!);
    await expect(date).not.toHaveValue('');
    await date.click();
    await calendar.getByRole('button', { name: copy.clear, exact: true }).click();
    await page.keyboard.press('Escape');
    await expect(date).toHaveValue('');
    await date.press('ArrowDown');
    await expect(calendar).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(calendar).not.toBeVisible();
    await expect(page.locator('input[type="hidden"][name="date"]')).toHaveValue(
      /^\d{4}-\d{2}-\d{2}$/,
    );

    await time.click({ position: { x: 20, y: 20 } });
    const picker = page.getByRole('dialog', { name: copy.chooseTime });
    await expect(picker).toBeVisible();
    await expect(picker.getByRole('button', { name: copy.applyTime })).toBeDisabled();
    const hours = picker.getByRole('radiogroup', { name: copy.hours });
    const minutes = picker.getByRole('radiogroup', { name: copy.minutes });
    await hours.getByText('19', { exact: true }).click();
    await minutes.getByText('37', { exact: true }).click();
    await expect(hours.getByRole('radio', { name: '19', exact: true })).toBeChecked();
    await expect(minutes.getByRole('radio', { name: '37', exact: true })).toBeChecked();
    if (locale === 'sr') {
      await picker.screenshot({
        path: testInfo.outputPath('time-desktop.png'),
        animations: 'disabled',
      });
    }
    await picker.getByRole('button', { name: copy.applyTime }).click();
    await expect(picker).not.toBeVisible();
    await expect(time).toHaveValue('19:37');
    await expect(time).toBeFocused();
    await time.press('ArrowDown');
    await expect(picker).toBeVisible();
    await hours.getByRole('radio', { name: '19', exact: true }).focus();
    await page.keyboard.press('ArrowDown');
    await expect(hours.getByRole('radio', { name: '20', exact: true })).toBeChecked();
    await picker.getByRole('button', { name: copy.cancel }).click();
    await expect(time).toHaveValue('19:37');
    await time.click();
    await expect(picker).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(picker).not.toBeVisible();
    await expect(time).toBeFocused();
    await time.click();
    await expect(picker).toBeVisible();
    await page.locator('#reservation-phone').click();
    await expect(picker).not.toBeVisible();
    await expect(page.locator('#reservation-phone')).toBeFocused();
    await time.fill('29:99');
    expect(await time.evaluate((element: HTMLInputElement) => element.validity.valid)).toBe(false);
    await time.fill('07:05');
    expect(await time.evaluate((element: HTMLInputElement) => element.validity.valid)).toBe(true);

    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await date.click();
      await expect(calendar).toBeVisible();
      const bounds = await calendar.boundingBox();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
      await page.keyboard.press('Escape');
      await time.click();
      await expect(picker).toBeVisible();
      const timeBounds = await picker.boundingBox();
      expect(timeBounds!.x).toBeGreaterThanOrEqual(0);
      expect(timeBounds!.x + timeBounds!.width).toBeLessThanOrEqual(width);
      if (locale === 'sr' && width === 390) {
        await picker.screenshot({
          path: testInfo.outputPath('time-mobile.png'),
          animations: 'disabled',
        });
      }
      await page.keyboard.press('Escape');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    }
    expect(errors).toEqual([]);
  });
}
