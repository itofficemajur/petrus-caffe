import { expect, test } from '@playwright/test';

const paths = {
  sr: 'rezervacije',
  en: 'reservations',
  hu: 'asztalfoglalas',
  de: 'reservierungen',
  ru: 'bronirovanie',
};

for (const [locale, path] of Object.entries(paths)) {
  test(`reservation submits all fields and handles failure/success in ${locale}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    // Vercel serves this challenge in deployments; local production tests mock it.
    await page.route('**/a-4-a/c.js?*', (route) =>
      route.fulfill({
        contentType: 'application/javascript',
        body: 'window.V_C.push({b:0,v:"test",e:"test",d:0});',
      }),
    );
    await page.goto(`/${locale}/${path}`);
    const form = page.locator('form');
    await form.locator('input[name="fullName"]').fill('Test Guest');
    await form.locator('input[name="phone"]').fill('+381 60 000 000');
    await form.locator('input[name="email"]').fill('guest@example.com');
    await form.locator('input[id="reservation-guests"]').fill('3');
    await form.locator('select[name="zone"]').selectOption('non-smoking');
    await form.locator('textarea[name="notes"]').fill('Test note');
    await page
      .getByRole('button', {
        name: {
          sr: 'Izaberite datum',
          en: 'Choose a date',
          hu: 'Válasszon dátumot',
          de: 'Datum auswählen',
          ru: 'Выберите дату',
        }[locale],
        exact: true,
      })
      .click();
    const today = page
      .locator('[data-scope="date-picker"][data-part="table-cell-trigger"][data-today]')
      .first();
    await today.click();
    await form.locator('input[name="time"]').fill('19:30');
    await page.keyboard.press('Escape');
    let calls = 0;
    await page.route('**/api/reservations', async (route) => {
      calls += 1;
      expect(route.request().headers()['x-is-human']).toBeTruthy();
      expect(route.request().headers()['x-path']).toBe('/api/reservations');
      const body = route.request().postDataJSON();
      expect(body).toMatchObject({
        locale,
        fullName: 'Test Guest',
        guests: 3,
        time: '19:30',
        zone: 'non-smoking',
        email: 'guest@example.com',
        notes: 'Test note',
      });
      expect(body.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(body).not.toHaveProperty('recipient');
      await route.fulfill({
        status: calls === 1 ? 502 : 200,
        json: { code: calls === 1 ? 'delivery_failed' : 'accepted' },
      });
    });
    const submit = form.locator('button[type="submit"]');
    await submit.click();
    await expect(form.getByRole('alert')).toBeVisible();
    await expect(form.locator('input[name="fullName"]')).toHaveValue('Test Guest');
    await submit.click();
    await expect(form.getByRole('status')).toBeVisible();
    await submit.click();
    expect(calls).toBe(2);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  });
}
