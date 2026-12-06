import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { setupBusiness, signUpAndLogin } from './helpers';

/** Automated WCAG 2.x A/AA checks (axe). They don't replace a manual audit (keyboard, screen reader). */
// Many pages scanned per test: axe needs more than the default 30 s
test.describe.configure({ timeout: 120_000 });

async function scan(page: Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState('networkidle');
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  return violations.map((v) => `${url} · ${v.id} (${v.impact}) ×${v.nodes.length}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
}

test('public pages have no automatically detectable WCAG A/AA violations', async ({ page }) => {
  const problems: string[] = [];
  for (const url of ['/fr', '/en', '/ar', '/fr/calculator', '/ar/calculator', '/fr/invoice-generator', '/ar/invoice-generator', '/fr/reviews', '/fr/about', '/ar/about', '/fr/legal/terms', '/fr/login', '/fr/signup', '/fr/forgot-password', '/fr/guides', '/fr/guides/facture-maroc-mentions-obligatoires', '/en/guides/calculate-profit-margin-per-sale']) {
    problems.push(...(await scan(page, url)));
  }
  expect(problems, problems.join('\n')).toEqual([]);
});

test('signed-in pages have no automatically detectable WCAG A/AA violations', async ({ page }) => {
  await signUpAndLogin(page);
  // Getting-started checklist: shown to a new account, ticks real progress
  await page.goto('/fr/app');
  await expect(page.getByRole('heading', { name: 'Bien démarrer' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Remplir/ })).toBeVisible();
  await setupBusiness(page);
  await page.goto('/fr/app');
  await expect(page.getByRole('link', { name: /Remplir/ })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Créer la facture/ })).toBeVisible();
  const problems: string[] = [];
  for (const url of ['/fr/app', '/fr/app/documents', '/fr/app/documents/new', '/fr/app/clients', '/fr/app/products/new', '/fr/app/settings', '/fr/activate', '/fr/app/revenue', '/fr/app/expenses', '/fr/app/expenses/new', '/fr/app/clients/import', '/ar/app', '/ar/app/revenue']) {
    problems.push(...(await scan(page, url)));
  }
  expect(problems, problems.join('\n')).toEqual([]);
});

test.describe('dark mode', () => {
  test.use({ colorScheme: 'dark' });
  test('public pages keep AA contrast in dark mode', async ({ page }) => {
    const problems: string[] = [];
    for (const url of ['/fr', '/ar', '/fr/calculator', '/fr/login']) problems.push(...(await scan(page, url)));
    expect(problems, problems.join('\n')).toEqual([]);
  });
});
