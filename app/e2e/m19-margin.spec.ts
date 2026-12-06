import { expect, test } from '@playwright/test';
import { signUpAndLogin } from './helpers';

test('margin: cost price on products, live "you keep" in the editor and on the invoice, never on the shared page', async ({ page, browser, context }) => {
  page.on('dialog', (d) => d.accept());
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await signUpAndLogin(page, 'Margin Seller');
  await page.goto('/fr/app/settings');
  await page.getByLabel('Raison sociale / nom').fill('Atlas Studio');
  await page.getByLabel('Adresse', { exact: true }).fill('12 rue de la Paix');
  await page.getByLabel('Code postal').fill('75002');
  await page.getByLabel('Ville', { exact: true }).fill('Paris');
  await page.getByLabel('Pays').selectOption('FR');
  await page.getByLabel(/^SIREN/).fill('552032534');
  await page.getByLabel(/^N° de TVA intracommunautaire/).fill('FR27552032534');
  await page.getByRole('tab', { name: 'Paiement' }).click();
  await page.getByLabel(/^Pénalités de retard(?! —)/).fill('Pénalités de retard : 3 fois le taux d’intérêt légal');
  await page.getByRole('tab', { name: 'Entreprise' }).click();
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByText('Enregistré ✓')).toBeVisible();
  await page.goto('/fr/app/clients/new');
  await page.getByLabel('Nom de l’entreprise').fill('Boutique Nour');
  await page.getByLabel('Adresse', { exact: true }).fill('17 boulevard Haussmann');
  await page.getByLabel('Ville', { exact: true }).fill('Paris');
  await page.getByLabel('Pays').selectOption('FR');
  await page.getByLabel(/^SIREN/).fill('404833048');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await page.waitForURL(/clients$/);

  // Product with a cost price: the list shows the unit margin
  await page.goto('/fr/app/products/new');
  await page.getByLabel('Nom', { exact: true }).fill('Sac en cuir');
  await page.getByLabel(/^Prix unitaire HT/).fill('249');
  await page.getByLabel(/^Coût d’achat HT/).fill('120');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await page.waitForURL(/products$/);
  await expect(page.getByText('Marge 52 %')).toBeVisible();

  // Invoice: the cost comes with the product, the margin updates live
  await page.goto('/fr/app/documents/new?type=invoice');
  await page.getByLabel('Client', { exact: true }).selectOption({ label: 'Boutique Nour' });
  const productOption = await page.locator('option', { hasText: 'Sac en cuir' }).getAttribute('value');
  await page.getByLabel('Ajouter un article enregistré…').selectOption(productOption!);
  await expect(page.getByLabel('Ton coût unitaire (privé)')).toHaveValue(/^120/);
  await page.getByLabel('Qté', { exact: true }).fill('3');
  await expect(page.getByText(/387,00\s?€\s?\(51,8\s?%\)/)).toBeVisible();
  await page.getByRole('button', { name: 'Enregistrer le brouillon' }).click();
  await page.waitForURL(/documents\/[0-9a-f]{24}$/);
  await page.getByRole('button', { name: /Émettre/ }).click();
  await expect(page.getByText('Émis', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Tu gardes' })).toBeVisible();

  // Shared page: no margin, no cost anywhere (not even in the page payload)
  await page.getByRole('button', { name: 'Copier le lien client' }).click();
  await expect(page.getByRole('button', { name: 'Lien copié !' })).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  const anon = await browser.newContext();
  const anonPage = await anon.newPage();
  const res = await anonPage.goto(link);
  // (labels from the translation catalog may be in the payload; the values must not)
  const html = await res!.text();
  expect(html).not.toMatch(/unitCost\\*"\s*:\s*\d|120,00|12000|387,00|38700/);
  await expect(anonPage.getByText('Tu gardes', { exact: true })).toHaveCount(0);
  await anon.close();

  // Revenue: profit this year = invoiced excl. tax − cost of what was sold
  const y = new Date().getUTCFullYear();
  await page.goto('/fr/app/revenue');
  await expect(page.getByText(`Ton bénéfice en ${y}`)).toBeVisible();
  await expect(page.getByText(/^387,00\s?€/).first()).toBeVisible();

  // Expenses: two in a row ("save and add another"), then they come off the profit
  await page.goto('/fr/app');
  await page.getByRole('link', { name: '+ Dépense' }).click();
  await page.getByLabel('Pour quoi ?').fill('Pub Instagram');
  await page.getByLabel('Montant payé').fill('100');
  await page.getByRole('button', { name: 'Enregistrer et en ajouter une autre' }).click();
  await expect(page.getByText('Dépense enregistrée ✓', { exact: false })).toBeVisible();
  await expect(page.getByLabel('Pour quoi ?')).toHaveValue('');
  await page.getByLabel('Pour quoi ?').fill('Livraison Amana');
  await page.getByLabel('Catégorie').selectOption('shipping');
  await page.getByLabel('Montant payé').fill('37');
  // Stock while products have cost prices: warned about counting twice
  await page.getByLabel('Catégorie').selectOption('stock');
  await expect(page.getByText('déjà compté')).toBeVisible();
  await page.getByLabel('Catégorie').selectOption('shipping');
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(page).toHaveURL(/\/fr\/app\/expenses\?year=\d{4}$/);
  await expect(page.getByText(/137,00\s?€/).first()).toBeVisible();
  await expect(page.getByText('Publicité').first()).toBeVisible();

  // Amount 0 is refused
  await page.goto('/fr/app/expenses/new');
  await page.getByLabel('Pour quoi ?').fill('Rien');
  await page.getByLabel('Montant payé').fill('0');
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(page.getByText('Certains champs sont à corriger.')).toBeVisible();

  // 387 − 137 = 250
  await page.goto('/fr/app/revenue');
  await expect(page.getByText(/^250,00\s?€/).first()).toBeVisible();

  // Edit then delete one
  await page.goto('/fr/app/expenses');
  await page.getByRole('link', { name: /Livraison Amana/ }).click();
  await page.getByRole('button', { name: 'Supprimer' }).click();
  await expect(page).toHaveURL(/\/fr\/app\/expenses$/);
  await expect(page.getByText('Livraison Amana')).toHaveCount(0);
});
