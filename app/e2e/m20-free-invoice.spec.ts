import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test('free invoice generator: no account, PDF download, seller remembered with the next number', async ({ page }) => {
  await page.goto('/fr/invoice-generator');
  await expect(page.getByRole('heading', { level: 1, name: 'Générateur de facture gratuit' })).toBeVisible();

  const seller = page.getByRole('group', { name: 'De (toi)' });
  await seller.getByLabel('Ton nom ou le nom de ton entreprise').fill('Studio Lina');
  await seller.getByLabel('Adresse', { exact: true }).fill('1 rue de Paris');
  await seller.getByLabel('Code postal').fill('75001');
  await seller.getByLabel('Ville', { exact: true }).fill('Paris');
  await expect(seller.getByLabel('Pays')).toHaveValue('FR');
  await seller.getByLabel(/^SIRET/).fill('12345678900012');

  const buyer = page.getByRole('group', { name: 'Facturer à' });
  await buyer.getByLabel('Nom du client').fill('Acme');
  await buyer.getByLabel('Adresse', { exact: true }).fill('2 avenue X');
  await buyer.getByLabel('Ville', { exact: true }).fill('Lyon');

  const items = page.getByRole('group', { name: 'Lignes' });
  await items.getByLabel('Description').fill('Création de logo');
  await items.getByLabel('Prix unitaire').fill('500');
  await expect(page.getByText('600,00 €')).toBeVisible();

  // An unreadable price is flagged on its line, nothing is sent
  await items.getByLabel('Prix unitaire').fill('5x0');
  await page.getByRole('button', { name: 'Télécharger la facture (PDF)' }).click();
  await expect(page.getByText('Saisis un prix valide')).toBeVisible();
  await items.getByLabel('Prix unitaire').fill('500');

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Télécharger la facture (PDF)' }).click()]);
  expect(download.suggestedFilename()).toBe(`${new Date().getFullYear()}-001.pdf`);
  const pdf = await readFile((await download.path())!);
  expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
  await expect(page.getByText('Ton PDF est téléchargé.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Créer mon compte gratuit →' })).toBeVisible();

  // Next visit: the seller is remembered and the number moves on
  await page.reload();
  await expect(page.getByRole('group', { name: 'De (toi)' }).getByLabel('Ton nom ou le nom de ton entreprise')).toHaveValue('Studio Lina');
  await expect(page.getByLabel('Numéro')).toHaveValue(`${new Date().getFullYear()}-002`);
  await expect(page.getByRole('group', { name: 'Facturer à' }).getByLabel('Nom du client')).toHaveValue('');
});

test('free invoice API refuses invalid input', async ({ request }) => {
  const res = await request.post('/api/free-invoice', { data: { type: 'invoice', lines: [] } });
  expect(res.status()).toBe(400);
});

test('country guide opens the free generator on its country', async ({ page }) => {
  await page.goto('/fr/guides');
  await page.getByRole('link', { name: /Facture au Canada/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Facture au Canada/ })).toBeVisible();
  await page.getByRole('link', { name: 'Créer une facture canadienne gratuitement' }).click();
  await expect(page).toHaveURL(/\/fr\/invoice-generator\?country=CA$/);
  await expect(page.getByRole('group', { name: 'De (toi)' }).getByLabel('Pays')).toHaveValue('CA');
  // An unknown country is ignored
  await page.goto('/en/invoice-generator?country=XX');
  await expect(page.getByRole('group', { name: 'From (you)' }).getByLabel('Country')).not.toHaveValue('XX');
});
