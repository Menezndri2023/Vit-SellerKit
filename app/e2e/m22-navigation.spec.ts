import { expect, test } from '@playwright/test';
import { signUpAndLogin } from './helpers';

test('phone menu: revenue in the tab bar, the rest and signing out under "More"', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone navigation');
  await signUpAndLogin(page, 'Nav Phone');
  await page.goto('/fr/app');
  const bar = page.locator('nav').filter({ has: page.getByRole('button', { name: 'Plus' }) });
  await bar.getByRole('link', { name: 'Revenus' }).click();
  await expect(page).toHaveURL(/\/fr\/app\/revenue$/);
  await bar.getByRole('button', { name: 'Plus' }).click();
  const sheet = page.getByRole('dialog', { name: 'Plus' });
  await sheet.getByRole('link', { name: 'Dépenses' }).click();
  await expect(page).toHaveURL(/\/fr\/app\/expenses$/);
  await expect(sheet).toHaveCount(0);
  await bar.getByRole('button', { name: 'Plus' }).click();
  await sheet.getByRole('button', { name: 'Se déconnecter' }).click();
  await expect(page).toHaveURL(/\/fr$/);
});

test('unknown pages show the localized not-found page', async ({ page }) => {
  const res = await page.goto('/fr/cette-page-nexiste-pas');
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Cette page n’existe pas' })).toBeVisible();
  await page.getByRole('link', { name: 'Faire une facture gratuite →' }).click();
  await expect(page).toHaveURL(/\/fr\/invoice-generator$/);
});
