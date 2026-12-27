import { expect, test } from '@playwright/test';
import { signUpAndLogin } from './helpers';

test('an invoice made in the free generator continues in the new account, up to issuing', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.goto('/fr/invoice-generator?country=FR');
  const seller = page.getByRole('group', { name: 'De (toi)' });
  await seller.getByLabel('Ton nom ou le nom de ton entreprise').fill('Studio Lina');
  await seller.getByLabel('Adresse', { exact: true }).fill('1 rue de Paris');
  await seller.getByLabel('Ville', { exact: true }).fill('Paris');
  await seller.getByLabel(/^SIREN/).fill('123'); // a typo must not block the import
  const buyer = page.getByRole('group', { name: 'Facturer à' });
  await buyer.getByLabel('Nom du client').fill('Acme');
  await buyer.getByLabel('Adresse', { exact: true }).fill('2 avenue X');
  await buyer.getByLabel('Ville', { exact: true }).fill('Lyon');
  const items = page.getByRole('group', { name: 'Lignes' });
  await items.getByLabel('Description').fill('Création de logo');
  await items.getByLabel('Prix unitaire').fill('500');
  await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Télécharger la facture (PDF)' }).click()]);
  await expect(page.getByText('Ton PDF est téléchargé.')).toBeVisible();

  await signUpAndLogin(page);
  await expect(page.getByRole('heading', { name: 'Ta facture pour Acme t’attend' })).toBeVisible();
  await page.getByRole('button', { name: 'Reprendre ma facture' }).click();
  await expect(page).toHaveURL(/\/fr\/app\/documents\/[0-9a-f]{24}$/);
  const draft = page.url();
  await expect(page.getByLabel('Description', { exact: true })).toHaveValue('Création de logo');
  await expect(page.getByLabel('Client', { exact: true }).locator('option:checked')).toHaveText('Acme');

  // What is missing is listed, each with a link that leads to the field and back to the draft
  await page.getByRole('button', { name: /Émettre/ }).click();
  const siren = page.getByRole('listitem').filter({ hasText: 'Ton SIREN est obligatoire' });
  await siren.getByRole('link', { name: 'Corriger' }).click();
  await expect(page).toHaveURL(/settings\?tab=business&doc=/);
  await page.getByLabel(/^SIREN/).fill('552032534');
  await page.getByLabel(/^N° de TVA intracommunautaire/).fill('FR27552032534');
  await page.getByRole('tab', { name: 'Paiement' }).click();
  await page.getByLabel(/^Pénalités de retard(?! —)/).fill('3 fois le taux d’intérêt légal');
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).last().click();
  await expect(page.getByText('Enregistré ✓')).toBeVisible();
  await page.getByRole('link', { name: /revenir à ton brouillon/ }).click();
  await expect(page).toHaveURL(draft);

  await page.getByRole('button', { name: /Émettre/ }).click();
  await page.getByRole('listitem').filter({ hasText: 'Le SIREN du client' }).getByRole('link', { name: 'Corriger' }).click();
  await expect(page).toHaveURL(/\/clients\/[0-9a-f]{24}\?for=/);
  await page.getByLabel(/^SIREN/).fill('404833048');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page).toHaveURL(draft);
  await page.getByRole('button', { name: /Émettre/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: `Facture FAC-${new Date().getFullYear()}-001` })).toBeVisible();

  // Nothing is offered twice
  await page.goto('/fr/app');
  await expect(page.getByRole('button', { name: 'Reprendre ma facture' })).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('margokit-free-invoice')!).last)).toBeUndefined();
});
