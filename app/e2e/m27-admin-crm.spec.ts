import { expect, test } from '@playwright/test';
import { MongoClient } from 'mongodb';
import { E2E_CRON_SECRET, E2E_DB } from '../playwright.config';
import { signUpAndLogin } from './helpers';

test('the admin follows users, prospects and the service from one place', async ({ page, browser }) => {
  page.on('dialog', (d) => d.accept());
  const db = await MongoClient.connect(E2E_DB);
  const users = db.db().collection('user');

  // Leftovers of an earlier run on the same database
  await users.deleteMany({ name: 'Awa Bloquée' });
  await db.db().collection('admintasks').deleteMany({ text: 'Rappeler Awa' });

  // A user stuck after sign-up, and an admin
  const ctx = await browser.newContext({ locale: 'fr-FR' });
  const { email: stuck } = await signUpAndLogin(await ctx.newPage(), 'Awa Bloquée');
  await ctx.close();
  // 5 days without moving forward: needs help
  await users.updateOne({ email: stuck }, { $set: { createdAt: new Date(Date.now() - 5 * 86_400_000) } });
  const { email } = await signUpAndLogin(page, 'Patron');
  await users.updateOne({ email }, { $set: { role: 'admin', twoFactorEnabled: true } });

  await page.goto('/fr/admin');
  await expect(page.getByRole('heading', { level: 1, name: 'Aujourd’hui' })).toBeVisible();
  await page.getByRole('link', { name: /Aider Awa Bloquée/ }).first().click();

  // User page: progress, ready message, reminder
  await expect(page.getByRole('heading', { level: 1, name: 'Awa Bloquée' })).toBeVisible();
  await expect(page.getByText('Compte vide')).toBeVisible();
  await expect(page.getByLabel('Message')).toHaveValue(/^Bonjour Awa,/);
  await page.getByRole('button', { name: 'Envoyer le message' }).click();
  await expect(page.getByText(/^✓ Envoyé le/)).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Envoyer le message' })).toBeHidden(); // no accidental second send
  // Back to the previous screen: up to date, not the copy kept by the browser
  await page.goBack();
  await expect(page.getByRole('link', { name: /Aider Awa Bloquée/ })).toHaveCount(0);
  await page.getByRole('link', { name: /Awa Bloquée ✓/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Awa Bloquée' })).toBeVisible();
  await page.getByPlaceholder('Une note, avec une date pour un rappel').fill('Rappeler Awa');
  await page.getByLabel('Me le rappeler le (facultatif)').fill(new Date().toISOString().slice(0, 10));
  await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
  await expect(page.getByText('Rappeler Awa')).toBeVisible();
  await page.goto('/fr/admin');
  await expect(page.getByRole('link', { name: /Rappeler Awa/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Aider Awa Bloquée/ })).toHaveCount(0); // just written to

  await page.goto(`/fr/admin/users?mail=yes&q=${encodeURIComponent(stuck)}`);
  await expect(page.getByText(/✓ Message envoyé le/)).toHaveCount(1);
  await page.goto('/fr/admin');

  // Someone who opted out is never written to
  await users.updateOne({ email: stuck }, { $set: { emailOptOut: true } });
  await page.getByRole('link', { name: /Rappeler Awa/ }).click();
  await expect(page.getByText('Cette personne a refusé nos e-mails')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Envoyer le message' })).toHaveCount(0);

  // Prospects: import, open with the message ready, mark as contacted
  const shop = `Boutique ${Date.now()}`;
  const table = `nom;contact;ville;pays;message\n${shop};+212 600 000 001;Casablanca;MA;Salam, une question`;
  await page.goto('/fr/admin/prospects');
  await page.getByLabel('Fichier de prospects').setInputFiles({ name: 'liste.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from('PK') });
  await expect(page.getByText(/Ce fichier est un classeur/)).toBeVisible();
  await page.getByLabel('Fichier de prospects').setInputFiles({ name: 'liste.csv', mimeType: 'text/csv', buffer: Buffer.from(table) });
  await expect(page.getByText('1 prospect trouvé')).toBeVisible();
  await page.getByRole('button', { name: 'Importer 1 prospect' }).click();
  await expect(page.getByText('1 prospect ajouté.')).toBeVisible();
  // The same list again (pasted this time): nothing twice
  await page.getByText('Je préfère coller un tableau').click();
  await page.getByLabel('Tableau de prospects').fill(table);
  await page.getByRole('button', { name: 'Importer 1 prospect' }).click();
  await expect(page.getByText('0 prospect ajouté, 1 déjà dans ta liste ou à ne plus contacter.')).toBeVisible();
  await page.goto(`/fr/admin/prospects?q=${encodeURIComponent(shop)}`);
  await page.getByRole('link', { name: new RegExp(shop) }).click();
  await expect(page.getByRole('link', { name: 'Ouvrir WhatsApp' })).toHaveAttribute('href', 'https://wa.me/212600000001?text=Salam%2C%20une%20question');
  await page.getByRole('button', { name: 'J’ai envoyé le message' }).waitFor();
  await page.context().route('https://wa.me/**', (r) => r.fulfill({ body: 'ok' }));
  await page.getByRole('link', { name: 'Ouvrir WhatsApp' }).click();
  await page.getByRole('button', { name: 'Oui, envoyé' }).click();
  await expect(page.getByText('Étape : Contacté')).toBeVisible();
  await expect(page.getByRole('button', { name: 'J’ai envoyé le message' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Supprimer ce prospect' }).click();
  await expect(page).toHaveURL(/\/fr\/admin\/prospects$/);
  await expect(page.getByText(shop)).toHaveCount(0);

  // The daily job leaves a trace
  expect((await page.request.get('/api/cron/daily', { headers: { Authorization: `Bearer ${E2E_CRON_SECRET}` } })).status()).toBe(200);
  await page.goto('/fr/admin/health');
  await expect(page.getByText(/Dernier passage le/)).toBeVisible();
  await page.goto('/fr/admin/activity?kind=admin');
  await expect(page.getByText('Prospect supprimé').first()).toBeVisible();

  // No page is wider than the screen
  for (const p of ['', '/users', '/prospects', '/campaigns', '/sales', '/codes', '/reviews', '/newsletter', '/health', '/activity']) {
    await page.goto(`/fr/admin${p}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), p).toBeLessThanOrEqual(0);
  }
  await db.close();
});

test('pack pages show the product and lead to the shop', async ({ page }) => {
  await page.goto('/fr/packs');
  for (const slug of ['seller-pack', 'tracker']) {
    await page.goto(`/fr/packs/${slug}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    for (const img of await page.locator('main img, section img').all()) {
      await img.scrollIntoViewIfNeeded();
      await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  }
  expect((await page.goto('/fr/packs/nope'))?.status()).toBe(404);
});
