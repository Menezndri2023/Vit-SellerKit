import { expect, test } from '@playwright/test';
import { signUpAndLogin } from './helpers';

test('someone not registered yet invoices a private client in the currency of their choice', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await signUpAndLogin(page, 'Awa Test');

  // Settings: no number asked for, no VAT
  await page.goto('/fr/app/settings');
  await page.getByLabel('Pays').selectOption('MA');
  await expect(page.getByLabel('ICE (obligatoire sur tes factures)')).toBeVisible();
  await page.getByRole('radio', { name: /Pas encore immatriculé/ }).click();
  await expect(page.getByLabel(/^ICE/)).toBeHidden();
  await expect(page.getByLabel('Ta situation fiscale')).toHaveValue('not_registered');
  await page.getByLabel('Prénom et nom').fill('Awa Test');
  await page.getByLabel('Adresse', { exact: true }).fill('5 rue des Fleurs');
  await page.getByLabel('Ville', { exact: true }).fill('Casablanca');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByText('Enregistré ✓')).toBeVisible();

  // Private client: a name is enough
  await page.goto('/fr/app/clients/new');
  await page.getByRole('radio', { name: 'Particulier' }).click();
  await page.getByLabel('Nom complet').fill('Karim B');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page).toHaveURL(/\/fr\/app\/clients$/);

  // The currency is in sight, not folded under « more options »
  await page.goto('/fr/app/documents/new?type=invoice');
  await expect(page.getByLabel('Devise')).toHaveValue('MAD');
  await page.getByLabel('Devise').selectOption('EUR');
  await page.getByLabel('Client', { exact: true }).selectOption({ label: 'Karim B' });
  await page.getByLabel('Description', { exact: true }).fill('Cours de musique');
  await page.getByLabel('Prix unitaire', { exact: true }).fill('1');
  await page.getByRole('button', { name: 'Enregistrer le brouillon' }).click();
  await expect(page).toHaveURL(/\/fr\/app\/documents\/[0-9a-f]{24}$/);

  // Issued at once: nothing to confirm
  await page.getByRole('button', { name: /Émettre/ }).click();
  await expect(page.getByText('Émis', { exact: true })).toBeVisible();
  await expect(page.getByText(/1,00\s?€/).first()).toBeVisible();
});

test('a company with missing numbers is warned, and can issue anyway', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await signUpAndLogin(page, 'Sans Numero');
  await page.goto('/fr/app/settings');
  await page.getByLabel('Pays').selectOption('MA');
  await page.getByLabel('Raison sociale / nom').fill('Sans Numéro SARL');
  await page.getByLabel('Adresse', { exact: true }).fill('5 rue des Fleurs');
  await page.getByLabel('Ville', { exact: true }).fill('Casablanca');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByText('Enregistré ✓')).toBeVisible();
  await page.goto('/fr/app/clients/new');
  await page.getByRole('radio', { name: 'Particulier' }).click();
  await page.getByLabel('Nom complet').fill('Karim B');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page).toHaveURL(/\/fr\/app\/clients$/);
  await page.goto('/fr/app/documents/new?type=invoice');
  await page.getByLabel('Client', { exact: true }).selectOption({ label: 'Karim B' });
  await page.getByLabel('Description', { exact: true }).fill('Conseil');
  await page.getByLabel('Prix unitaire', { exact: true }).fill('100');
  await page.getByRole('button', { name: 'Enregistrer le brouillon' }).click();
  await expect(page).toHaveURL(/\/fr\/app\/documents\/[0-9a-f]{24}$/);
  await page.getByRole('button', { name: /Émettre/ }).click();
  await expect(page.getByText(/Ton ICE est obligatoire/)).toBeVisible();
  await page.getByRole('button', { name: 'Émettre quand même' }).click();
  await expect(page.getByText('Émis', { exact: true })).toBeVisible();
});
