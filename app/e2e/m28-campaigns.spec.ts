import { expect, test } from '@playwright/test';
import { MongoClient } from 'mongodb';
import { E2E_DB } from '../playwright.config';
import { signUpAndLogin } from './helpers';

test('the admin prepares, starts and pauses a campaign; automatic user emails can be paused', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  const db = await MongoClient.connect(E2E_DB);
  const c = (n: string) => db.db().collection(n);
  await Promise.all(['campaigns', 'prospects', 'settings', 'suppressions'].map((n) => c(n).deleteMany({})));
  const { email } = await signUpAndLogin(page, 'Patron');
  await c('user').updateOne({ email }, { $set: { role: 'admin', twoFactorEnabled: true } });

  const table = 'nom;contact;ville;pays;message\nStudio Test;bonjour@studio-test.fr;Nantes;FR;Vous filmez des entreprises à Nantes.\nBoutique Maroc;contact@boutique.ma;Rabat;MA;Salam\nJulie;julie@studio-julie.fr;Lyon;FR;Bonjour';
  await page.goto('/fr/admin/prospects');
  await page.getByLabel('Fichier de prospects').setInputFiles({ name: 'liste.csv', mimeType: 'text/csv', buffer: Buffer.from(table) });
  await page.getByRole('button', { name: 'Importer 3 prospects' }).click();
  await expect(page.getByText('3 prospects ajoutés.')).toBeVisible();

  await page.goto('/fr/admin/campaigns');
  await expect(page.getByText('Actif', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Mettre en pause' }).click();
  await expect(page.getByRole('button', { name: 'Réactiver' })).toBeVisible();
  await page.getByRole('button', { name: 'Réactiver' }).click();
  await expect(page.getByText('Actif', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Préparer une campagne' }).click();
  await expect(page.getByText('Brouillon')).toBeVisible();
  await expect(page.getByText(/Vous filmez des entreprises à Nantes\./)).toBeVisible(); // real preview
  await expect(page.getByText('1 : accord préalable obligatoire dans son pays')).toBeVisible();
  await expect(page.getByText('1 : adresse personnelle ou nominative')).toBeVisible();

  await page.getByLabel('Texte du message 3').fill('Bonjour, {prenom}, ceci est mon dernier message.');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByText('Mot entre accolades inconnu : {prenom}.')).toBeVisible();
  await page.getByLabel('Texte du message 3').fill('Bonjour, ceci est mon dernier message.');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect.poll(async () => (await c('campaigns').findOne({}))?.steps[2].body).toBe('Bonjour, ceci est mon dernier message.');

  await page.getByRole('button', { name: 'Reprendre les textes proposés' }).click();
  await expect(page.getByText('Textes proposés repris.')).toBeVisible();
  await expect(page.getByLabel('Texte du message 3')).toHaveValue(/C’est notre dernier message/);

  await page.getByRole('button', { name: 'Lancer la campagne' }).click();
  await expect(page.getByText('En cours')).toBeVisible();
  await expect(page.getByLabel('Texte du message 1')).toBeDisabled();
  expect(await c('prospects').countDocuments({ campaignId: { $exists: true } })).toBe(1);
  await page.getByRole('button', { name: 'Mettre en pause' }).click();
  await expect(page.getByText('En pause', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await Promise.all(['campaigns', 'prospects'].map((n) => c(n).deleteMany({})));
  await db.close();
});
