import { createHmac, randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { MongoClient } from 'mongodb';
import { E2E_DB, E2E_ENCRYPTION_KEY } from '../playwright.config';
import { enableTwoFactor, signUpAndLogin } from './helpers';

const token = (userId: string) => createHmac('sha256', Buffer.from(E2E_ENCRYPTION_KEY, 'base64')).update(`unsubscribe:${userId}`).digest('hex').slice(0, 32);

test.describe.configure({ mode: 'serial' });

test('newsletter: optional sign-up box, remembered either way', async ({ page }) => {
  test.skip(test.info().project.name === 'mobile', 'one run is enough');
  const db = await MongoClient.connect(E2E_DB);
  const users = db.db().collection('user');
  for (const tick of [true, false]) {
    const email = `e2e-news-${randomUUID()}@example.com`;
    await page.goto('/fr/signup');
    await page.getByLabel('Ton nom').fill('Abonné Test');
    await page.getByLabel('E-mail').fill(email);
    await page.getByLabel('Mot de passe').fill('correct-horse-9');
    await page.locator('input[name=terms]').check();
    await page.locator('input[name=transfer]').check();
    // Never pre-ticked
    await expect(page.locator('input[name=news]')).not.toBeChecked();
    if (tick) await page.locator('input[name=news]').check();
    await page.getByRole('button', { name: 'Créer mon compte' }).click();
    await expect(page.getByText('Regarde ta boîte mail')).toBeVisible();
    const u = await users.findOne({ email });
    expect(u?.newsletter).toMatchObject({ on: tick, source: 'signup' });
  }
  await db.close();
});

test('newsletter: dashboard question once, settings switch, one-click unsubscribe', async ({ page, request }) => {
  test.skip(test.info().project.name === 'mobile', 'one run is enough');
  const db = await MongoClient.connect(E2E_DB);
  const users = db.db().collection('user');
  const { email } = await signUpAndLogin(page, 'Compte Ancien');

  // Never asked (account created without the box): one question on the dashboard
  await page.goto('/fr/app');
  await expect(page.getByRole('heading', { name: 'Recevoir les nouveautés de Margokit ?' })).toBeVisible();
  await page.getByRole('button', { name: 'Oui, m’abonner' }).click();
  await expect(page.getByRole('heading', { name: 'Recevoir les nouveautés de Margokit ?' })).toHaveCount(0);
  expect((await users.findOne({ email }))?.newsletter).toMatchObject({ on: true, source: 'dashboard' });

  // Settings → Account shows it and switches it
  await page.goto('/fr/app/settings?tab=account');
  await expect(page.getByText('Tu es abonné aux nouveautés.')).toBeVisible();
  await page.getByRole('button', { name: 'Me désabonner' }).click();
  await expect(page.getByText('Tu n’es pas abonné aux nouveautés.')).toBeVisible();
  await page.getByRole('button', { name: 'M’abonner' }).click();
  await expect(page.getByText('Tu es abonné aux nouveautés.')).toBeVisible();

  // Unsubscribe link from the email: a page that asks first (mail scanners), then the click
  const id = String((await users.findOne({ email }))!._id);
  const url = `/api/email/unsubscribe?u=${id}&t=${token(id)}&l=fr&k=news`;
  await page.goto(url);
  await expect(page.getByText('Ne plus recevoir les nouveautés de Margokit ?')).toBeVisible();
  expect((await users.findOne({ email }))?.newsletter?.on).toBe(true);
  await page.getByRole('button', { name: 'Me désinscrire' }).click();
  await expect(page.getByText(/tu ne recevras plus nos nouveautés/)).toBeVisible();
  expect((await users.findOne({ email }))?.newsletter).toMatchObject({ on: false, source: 'unsubscribe' });
  // The getting-started tips are a separate choice
  expect((await users.findOne({ email }))?.emailOptOut).toBeUndefined();
  // A wrong token changes nothing
  expect((await request.post(`/api/email/unsubscribe?u=${id}&t=${'0'.repeat(32)}&l=fr&k=news`)).status()).toBe(400);
  await db.close();
});

test('newsletter: admin sends a preset to subscribers only, never twice', async ({ page, browser }) => {
  test.skip(test.info().project.name === 'mobile', 'one run is enough');
  const db = await MongoClient.connect(E2E_DB);
  const users = db.db().collection('user');
  // A subscriber and a non-subscriber (French)
  const signUpElsewhere = async (name: string) => {
    const ctx = await browser.newContext({ locale: 'fr-FR' });
    const { email } = await signUpAndLogin(await ctx.newPage(), name);
    await ctx.close();
    return email;
  };
  const subscriber = await signUpElsewhere('Abonnée');
  const notSubscribed = await signUpElsewhere('Pas Abonné');
  await users.updateOne({ email: subscriber }, { $set: { uiLocale: 'fr', newsletter: { on: true, at: new Date(), source: 'settings' } } });
  await users.updateOne({ email: notSubscribed }, { $set: { uiLocale: 'fr', newsletter: { on: false, at: new Date(), source: 'settings' } } });

  const { email, password } = await signUpAndLogin(page, 'Admin Newsletter');
  await users.updateOne({ email }, { $set: { role: 'admin' } });
  await enableTwoFactor(page, password);
  await page.goto('/fr/admin/newsletter');
  await expect(page.getByRole('heading', { name: 'Préparer un envoi' })).toBeVisible();
  await expect(page.getByLabel('Objet', { exact: true })).toHaveValue('Combien as-tu vraiment gardé en 2026 ?');

  // A [placeholder] left in the text blocks the send
  await page.getByLabel('Signature').fill('[Ton prénom], fondateur');
  await page.getByRole('button', { name: /M’envoyer un test/ }).click();
  await expect(page.getByText('Il reste un texte entre crochets [ ] à remplacer.')).toBeVisible();
  await page.getByLabel('Signature').fill('Manasse, fondateur de Margokit');

  // Test to the admin, then the real send needs the typed confirmation
  await page.getByRole('button', { name: /M’envoyer un test/ }).click();
  await expect(page.getByText(/Test envoyé à/)).toBeVisible();
  await page.getByRole('button', { name: /^Envoyer à \d+ abonnés$/ }).click();
  await expect(page.getByText('Tape ENVOYER pour confirmer l’envoi.')).toBeVisible();
  await page.getByLabel('Tape ENVOYER pour confirmer').fill('ENVOYER');
  await page.getByRole('button', { name: /^Envoyer à \d+ abonnés$/ }).click();
  await expect(page.getByText(/Envoyé à \d+ abonnés\. Restants : 0/)).toBeVisible();

  expect((await users.findOne({ email: subscriber }))?.newsletterSent).toEqual(['E1-bilan']);
  expect((await users.findOne({ email: notSubscribed }))?.newsletterSent).toBeUndefined();

  // Sending again reaches nobody
  await page.reload();
  await page.getByLabel('Tape ENVOYER pour confirmer').fill('ENVOYER');
  await page.getByRole('button', { name: /^Envoyer à 0 abonnés$/ }).click();
  await expect(page.getByText('Envoyé à 0 abonnés. Restants : 0 (clique de nouveau sur Envoyer s’il en reste).')).toBeVisible();
  expect((await users.findOne({ email: subscriber }))?.newsletterSent).toEqual(['E1-bilan']);
  await db.close();
});
