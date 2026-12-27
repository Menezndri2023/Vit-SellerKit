import { expect, test, type Page } from '@playwright/test';
import { signUpAndLogin } from './helpers';

async function fillClient(page: Page, name: string) {
  await page.getByLabel('Nom de l’entreprise').fill(name);
  await page.getByLabel('Adresse', { exact: true }).fill('1 avenue de Lyon');
  await page.getByLabel('Ville', { exact: true }).fill('Lyon');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
}

test('creating a client from the editor keeps the invoice in progress', async ({ page }) => {
  await signUpAndLogin(page);
  await page.goto('/fr/app/documents/new?type=invoice');
  // No profile yet: the document follows the interface language
  await expect(page.getByText(/Plus d’options · .* · Français/)).toBeVisible();
  const description = page.getByLabel('Description', { exact: true });
  await description.fill('Création de logo');
  await page.getByLabel('Prix unitaire', { exact: true }).fill('1500');

  // Back button: nothing lost
  await page.getByRole('link', { name: 'Nouveau client' }).click();
  await expect(page).toHaveURL(/clients\/new\?for=invoice$/);
  await page.goBack();
  await expect(description).toHaveValue('Création de logo');

  // Client saved: back on the invoice, with the new client selected
  await page.getByRole('link', { name: 'Nouveau client' }).click();
  await fillClient(page, 'Client Un');
  await expect(page).toHaveURL(/documents\/new\?type=invoice&client=[0-9a-f]{24}$/);
  await expect(description).toHaveValue('Création de logo');
  await expect(page.getByLabel('Prix unitaire', { exact: true })).toHaveValue('1500');
  await expect(page.getByLabel('Client', { exact: true }).locator('option:checked')).toHaveText('Client Un');

  // Same from a saved draft, including changes not saved yet
  await page.getByRole('button', { name: 'Enregistrer le brouillon' }).click();
  await expect(page).toHaveURL(/documents\/[0-9a-f]{24}$/);
  await description.fill('Logo et charte');
  await page.getByRole('link', { name: 'Nouveau client' }).click();
  await fillClient(page, 'Client Deux');
  await expect(page).toHaveURL(/documents\/[0-9a-f]{24}\?client=[0-9a-f]{24}$/);
  await expect(description).toHaveValue('Logo et charte');
  await expect(page.getByLabel('Client', { exact: true }).locator('option:checked')).toHaveText('Client Deux');
});

test('an unknown return target is ignored', async ({ page }) => {
  await signUpAndLogin(page);
  await page.goto('/fr/app/clients/new?for=https://example.com');
  await fillClient(page, 'Client Trois');
  await expect(page).toHaveURL(/\/fr\/app\/clients$/);
});

test('free generator and client form render the same country list on server and browser', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/fr/invoice-generator');
  await page.waitForLoadState('networkidle');
  await signUpAndLogin(page);
  await page.goto('/fr/app/clients/new');
  await page.waitForLoadState('networkidle');
  await page.goto('/fr/app/settings');
  await page.waitForLoadState('networkidle');
  expect(errors).toEqual([]);
});
