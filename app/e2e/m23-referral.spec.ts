import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { MongoClient } from 'mongodb';
import { E2E_DB } from '../playwright.config';
import { createAndIssueQuote, setupBusiness, signUpAndLogin } from './helpers';

test('referral: invited friend signs up through the link, first document → a free month for both, once', async ({ page, browser }) => {
  test.skip(test.info().project.name === 'mobile', 'one run is enough');
  const db = await MongoClient.connect(E2E_DB);
  const users = db.db().collection('user');
  const subs = db.db().collection('subscriptions');

  // The referrer finds their link on the plan page
  const { email: referrerEmail } = await signUpAndLogin(page, 'Parrain Test');
  await page.goto('/fr/activate');
  const link = await page.getByLabel('Ton lien de parrainage').inputValue();
  expect(link).toMatch(/\/fr\/r\/[A-HJKMNP-Z2-9]{8}$/);
  const code = link.split('/').pop()!;

  // The friend opens it: invitation shown on sign-up
  const friend = await browser.newContext({ locale: 'fr-FR' });
  const fp = await friend.newPage();
  fp.on('dialog', (d) => d.accept()); // « Émettre » asks for confirmation
  await fp.goto(`/fr/r/${code.toLowerCase()}`);
  await expect(fp).toHaveURL(/\/fr\/signup$/);
  await expect(fp.getByText('Tu as été invité : un mois de Pro offert après ta première facture.')).toBeVisible();
  const email = `e2e-friend-${randomUUID()}@example.com`;
  await fp.getByLabel('Ton nom').fill('Filleule');
  await fp.getByLabel('E-mail').fill(email);
  await fp.getByLabel('Mot de passe').fill('correct-horse-9');
  await fp.locator('input[name=terms]').check();
  await fp.locator('input[name=transfer]').check();
  await fp.getByRole('button', { name: 'Créer mon compte' }).click();
  await expect(fp.getByText('Regarde ta boîte mail')).toBeVisible();

  const referrer = await users.findOne({ email: referrerEmail });
  const invited = await users.findOne({ email });
  expect(invited?.referredBy).toBe(String(referrer!._id));
  await users.updateOne({ email }, { $set: { emailVerified: true } });

  // Nothing before the first document
  expect(await subs.countDocuments({ provider: 'referral', userId: { $in: [String(referrer!._id), String(invited!._id)] } })).toBe(0);

  await fp.goto('/fr/login');
  await fp.getByLabel('E-mail').fill(email);
  await fp.getByLabel('Mot de passe').fill('correct-horse-9');
  await fp.getByRole('button', { name: 'Se connecter' }).click();
  await expect(fp).toHaveURL(/\/fr\/app$/);
  await setupBusiness(fp);
  await createAndIssueQuote(fp, 'Premier devis');
  await expect.poll(() => subs.countDocuments({ provider: 'referral', userId: String(invited!._id) })).toBe(1);
  await createAndIssueQuote(fp, 'Deuxième devis');
  await expect(fp.getByRole('button', { name: /Émettre/ })).toHaveCount(0);

  // One month each, once (the second document gives nothing more)
  expect(await subs.countDocuments({ provider: 'referral', userId: String(invited!._id) })).toBe(1);
  expect(await subs.countDocuments({ provider: 'referral', userId: String(referrer!._id) })).toBe(1);
  const month = await subs.findOne({ provider: 'referral', userId: String(invited!._id) });
  expect(month!.expiresAt.getTime() - Date.now()).toBeGreaterThan(29 * 86_400_000);

  // The friend now has Pro; the referrer sees the result on their card
  await fp.goto('/fr/activate');
  await expect(fp.getByText(/^Pro — jusqu’au/)).toBeVisible();
  await page.goto('/fr/activate');
  await expect(page.getByText('1 ami inscrit · 1 mois gagné')).toBeVisible();
  await friend.close();
  await db.close();
});

test('referral: an unknown or malformed code sets nothing', async ({ page }) => {
  await page.goto('/fr/r/not-a-code');
  await expect(page).toHaveURL(/\/fr\/signup$/);
  await expect(page.getByText(/Tu as été invité/)).toHaveCount(0);
});
