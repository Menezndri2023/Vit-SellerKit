import { expect, test } from '@playwright/test';

test('public pages fit every screen width, with sign-in always in sight', async ({ page }) => {
  test.setTimeout(120_000);
  for (const path of ['/fr', '/en', '/ar', '/fr/guides', '/fr/packs', '/fr/calculator', '/fr/invoice-generator', '/fr/login']) {
    await page.goto(path);
    for (const width of [320, 360, 390, 430, 640, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const wide = await page.evaluate((w) => {
        const header = [...document.querySelectorAll('header *')].filter((e) => {
          const r = e.getBoundingClientRect();
          return r.width > 0 && (r.right > w + 1 || r.left < -1);
        });
        return { page: document.documentElement.scrollWidth, header: header.map((e) => e.textContent) };
      }, width);
      expect.soft(wide.page, `${path} at ${width}px`).toBeLessThanOrEqual(width);
      expect.soft(wide.header, `${path} header at ${width}px`).toEqual([]);
      if (path === '/fr') await expect(page.getByRole('banner').getByRole('link', { name: 'Connexion' })).toBeVisible();
    }
  }
});

test('phone menu: opens, leads to a page, then closes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/fr');
  const menu = page.getByRole('button', { name: 'Menu principal' });
  await expect(async () => {
    if ((await menu.getAttribute('aria-expanded')) !== 'true') await menu.click();
    await expect(page.locator('#site-menu')).toBeVisible({ timeout: 1000 });
  }).toPass();
  await page.screenshot({ path: 'test-results/menu.png' });
  await page.keyboard.press('Escape');
  await expect(page.locator('#site-menu')).toBeHidden();
  await menu.click();
  await page.locator('#site-menu').getByRole('link', { name: 'Guides' }).click();
  await expect(page).toHaveURL(/\/fr\/guides$/);
  await expect(page.locator('#site-menu')).toBeHidden();
  await page.getByRole('banner').getByRole('link', { name: 'Connexion' }).click();
  await expect(page).toHaveURL(/\/fr\/login$/);
});
