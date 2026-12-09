import { expect, test } from '@playwright/test';

const menuBases = { sr: 'jelovnik', en: 'menu', hu: 'etlap', de: 'speisekarte', ru: 'menyu' };

for (const [locale, base] of Object.entries(menuBases)) {
  test(`direct category, product and refresh in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/${locale}/${base}/mesa/bela-mesa`);
    const productLink = page.locator('main section h2 a').first();
    await expect(productLink).toBeVisible();
    const productPath = await productLink.getAttribute('href');
    const productTitle = await productLink.innerText();
    expect(productPath).toContain(`/${locale}/${base}/mesa/bela-mesa/`);
    await page.goto(productPath!);
    await expect(page.locator('main h1')).toHaveText(productTitle);
    await page.reload();
    await expect(page.locator('main h1')).toHaveText(productTitle);
    const sidebar = page.locator('main aside');
    await expect(sidebar.getByRole('button')).toHaveAttribute('aria-expanded', 'true');
    await expect(sidebar.locator(`a[href="/${locale}/${base}/mesa/bela-mesa"]`)).toHaveAttribute(
      'data-active',
      'true',
    );
    await expect(sidebar.locator(`a[href="/${locale}/${base}/mesa"]`)).toHaveAttribute(
      'data-active',
      'true',
    );
    await expect(page.getByRole('banner')).toHaveCount(1);
    await expect(page.getByRole('contentinfo')).toHaveCount(1);
    const missingResponse = await page.goto(
      `/${locale}/${base}/mesa/bela-mesa/unknown-menu-product`,
    );
    expect(missingResponse?.status()).toBe(404);
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', /noindex/);
    await expect(page.locator('main aside')).toBeVisible();
  });
}

test('menu language switch follows the product identity and preserves query and hash', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/sr/jelovnik/mesa/bela-mesa');
  const productPath = await page.locator('main section h2 a').first().getAttribute('href');
  await page.goto(`${productPath}?tag=one&tag=two#details`);
  await page.getByRole('banner').getByRole('link', { name: 'English', exact: true }).click();
  await expect(page).toHaveURL(/\/en\/menu\/mesa\/bela-mesa\/[^/?]+\?tag=one&tag=two#details$/);
  await expect(page.locator('main h1')).not.toBeEmpty();
  expect(new URL(page.url()).pathname).not.toBe(productPath);
});

test('desktop accordion separates keyboard toggling from group navigation', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/sr/jelovnik');
  const sidebar = page.locator('main aside');
  const toggle = sidebar.getByRole('button', {
    name: 'Prikaži ili sakrij podgrupe: Mesa',
    exact: true,
  });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page).toHaveURL(/\/sr\/jelovnik$/);
  await sidebar.getByRole('link', { name: 'Mesa', exact: true }).click();
  await expect(page).toHaveURL(/\/sr\/jelovnik\/mesa$/);
  await expect(page.locator('main section h2 a')).toHaveText(['Bela mesa', 'Crvena mesa']);
});

test('mobile food drawer shares the initial menu on unrelated routes and closes after navigation', async ({
  page,
}) => {
  const contentfulRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('contentful.com')) {
      contentfulRequests.push(request.url());
    }
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sr/kontakt');
  await expect(page.locator('main aside')).toHaveCount(0);
  await page.getByRole('button', { name: 'Otvori jelovnik', exact: true }).click();
  const drawer = page.getByRole('dialog');
  const toggle = drawer.getByRole('button', {
    name: 'Prikaži ili sakrij podgrupe: Mesa',
    exact: true,
  });
  await toggle.click();
  await drawer.getByRole('link', { name: 'Bela mesa', exact: true }).click();
  await expect(page).toHaveURL(/\/sr\/jelovnik\/mesa\/bela-mesa$/);
  await expect(drawer).not.toBeVisible();
  await page.getByRole('button', { name: 'Otvori jelovnik', exact: true }).click();
  await expect(drawer.getByRole('link', { name: 'Bela mesa', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  expect(contentfulRequests).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('menu navigation keeps existing content while the next route is pending', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  let releaseRequest!: () => void;
  let notifyRequest!: () => void;
  const pendingRequest = new Promise<void>((resolve) => {
    releaseRequest = resolve;
  });
  const requestStarted = new Promise<void>((resolve) => {
    notifyRequest = resolve;
  });
  await page.route('**/*', async (route) => {
    if (
      route.request().headers().rsc === '1' &&
      new URL(route.request().url()).pathname === '/sr/jelovnik/mesa/bela-mesa'
    ) {
      notifyRequest();
      await pendingRequest;
    }
    await route.continue();
  });
  await page.goto('/sr/jelovnik/mesa');
  const navigation = page
    .locator('main section')
    .getByRole('link', { name: 'Bela mesa', exact: true })
    .click();
  try {
    await requestStarted;
    await expect(page.locator('main h1')).toHaveText('Mesa');
    await expect(page.getByRole('status', { name: 'Jelovnik se učitava…' })).toHaveCount(0);
    await expect(page.getByText('Jelovnik se učitava…', { exact: true })).toHaveCount(0);
  } finally {
    releaseRequest();
  }
  await navigation;
  await expect(page).toHaveURL(/\/sr\/jelovnik\/mesa\/bela-mesa$/);
  await expect(page.locator('main h1')).toHaveText('Bela mesa');
});
