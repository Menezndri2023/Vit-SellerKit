import { expect, test } from '@playwright/test';
import { MongoClient } from 'mongodb';
import { E2E_DB, E2E_MOCK_URL } from '../playwright.config';
import { setupBusiness, signUpAndLogin } from './helpers';

test('online payment: Pro seller adds PayPal, client pays from the link, invoice marked paid once', async ({ page, browser, context }) => {
  page.on('dialog', (d) => d.accept());
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const { email } = await signUpAndLogin(page, 'Paypal Seller');
  await setupBusiness(page);

  // Free plan: reserved to Pro
  await page.goto('/fr/app/settings?tab=payment');
  const section = page.locator('#online-payments');
  await expect(section.getByText('Fonction Pro.')).toBeVisible();

  const db = await MongoClient.connect(E2E_DB);
  const user = await db.db().collection('user').findOne({ email });
  await db.db().collection('subscriptions').insertOne({ userId: String(user!._id), plan: 'manual', provider: 'manual', status: 'active', expiresAt: null, startsAt: new Date(), remindersSent: [] });
  await page.reload();
  await section.getByLabel(/^E-mail de ton compte PayPal/).fill('Atlas@Studio.example');
  await section.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(section.getByText('Enregistré ✓')).toBeVisible();

  // An issued EUR invoice, shared with the client
  await page.goto('/fr/app/documents/new?type=invoice');
  await page.getByLabel('Client', { exact: true }).selectOption({ label: 'Client SAS' });
  await page.getByLabel('Description', { exact: true }).fill('Site vitrine');
  await page.getByLabel('Prix unitaire', { exact: true }).fill('1000');
  await page.getByRole('button', { name: 'Enregistrer le brouillon' }).click();
  await expect(page).toHaveURL(/\/fr\/app\/documents\/[0-9a-f]{24}$/);
  const docUrl = page.url();
  await page.getByRole('button', { name: /Émettre/ }).click();
  await expect(page.getByText('Émis', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Copier le lien client' }).click();
  await expect(page.getByRole('button', { name: 'Lien copié !' })).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());

  // The client (no account) pays with PayPal and comes back to the invoice
  const client = await browser.newPage();
  await client.goto(link);
  await client.getByRole('button', { name: 'Payer avec PayPal' }).click();
  await expect(client.getByText('Merci, ton paiement a bien été reçu.')).toBeVisible();
  await expect(client.getByRole('button', { name: 'Payer avec PayPal' })).toHaveCount(0);

  // The order paid the seller's PayPal account the amount due
  const orders = await (await page.request.get(`${E2E_MOCK_URL}/__paypal/orders`)).json();
  const order = orders.at(-1);
  expect(order.purchase_units[0].payee.email_address).toBe('atlas@studio.example');
  expect(order.purchase_units[0].amount).toEqual({ currency_code: 'EUR', value: '1200.00' });

  // Coming back to the return URL again doesn't record the payment twice
  await client.goto(`/api/public/${link.split('/d/')[1]}/paypal/return?locale=fr&token=${order.id}`);
  const doc = await db.db().collection('documents').findOne({ _id: new (await import('mongodb')).ObjectId(docUrl.split('/').pop()!) });
  expect(doc!.status).toBe('paid');
  expect(doc!.payments).toHaveLength(1);
  expect(doc!.payments[0]).toMatchObject({ amount: 120000, method: 'paypal', source: 'provider', reference: `CAP${order.id}` });

  await page.reload();
  await expect(page.getByText('PayPal (en ligne)')).toBeVisible();
  await db.close();
  await client.close();
});

test('online payment: no PayPal button without a PayPal account in settings', async ({ page, browser, context }) => {
  page.on('dialog', (d) => d.accept());
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await signUpAndLogin(page, 'No Paypal');
  await setupBusiness(page);
  await page.goto('/fr/app/documents/new?type=invoice');
  await page.getByLabel('Client', { exact: true }).selectOption({ label: 'Client SAS' });
  await page.getByLabel('Description', { exact: true }).fill('Logo');
  await page.getByLabel('Prix unitaire', { exact: true }).fill('300');
  await page.getByRole('button', { name: 'Enregistrer le brouillon' }).click();
  await expect(page).toHaveURL(/\/fr\/app\/documents\/[0-9a-f]{24}$/);
  await page.getByRole('button', { name: /Émettre/ }).click();
  await page.getByRole('button', { name: 'Copier le lien client' }).click();
  await expect(page.getByRole('button', { name: 'Lien copié !' })).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  const client = await browser.newPage();
  await client.goto(link);
  await expect(client.getByRole('button', { name: /Télécharger|Download/ }).or(client.getByRole('link', { name: /PDF/ })).first()).toBeVisible();
  await expect(client.getByRole('button', { name: 'Payer avec PayPal' })).toHaveCount(0);
  // Forcing the order endpoint is refused too
  const res = await client.request.post(`/api/public/${link.split('/d/')[1]}/paypal`, { form: { locale: 'fr' }, maxRedirects: 0 });
  expect(res.headers().location).toContain('payment=unavailable');
  await client.close();
});

test('online payment: a payment held by PayPal is not recorded and the client is told not to pay again', async ({ page, browser, context }) => {
  page.on('dialog', (d) => d.accept());
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const { email } = await signUpAndLogin(page, 'Pending Seller');
  await setupBusiness(page);
  const db = await MongoClient.connect(E2E_DB);
  const user = await db.db().collection('user').findOne({ email });
  await db.db().collection('subscriptions').insertOne({ userId: String(user!._id), plan: 'manual', provider: 'manual', status: 'active', expiresAt: null, startsAt: new Date(), remindersSent: [] });
  await page.goto('/fr/app/settings?tab=payment');
  const section = page.locator('#online-payments');
  await section.getByLabel(/^E-mail de ton compte PayPal/).fill('pending@studio.example');
  await section.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(section.getByText('Enregistré ✓')).toBeVisible();

  await page.goto('/fr/app/documents/new?type=invoice');
  await page.getByLabel('Client', { exact: true }).selectOption({ label: 'Client SAS' });
  await page.getByLabel('Description', { exact: true }).fill('Audit');
  await page.getByLabel('Prix unitaire', { exact: true }).fill('400');
  await page.getByRole('button', { name: 'Enregistrer le brouillon' }).click();
  await expect(page).toHaveURL(/\/fr\/app\/documents\/[0-9a-f]{24}$/);
  const docId = page.url().split('/').pop()!;
  await page.getByRole('button', { name: /Émettre/ }).click();
  await page.getByRole('button', { name: 'Copier le lien client' }).click();
  await expect(page.getByRole('button', { name: 'Lien copié !' })).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());

  const client = await browser.newPage();
  await client.goto(link);
  await client.getByRole('button', { name: 'Payer avec PayPal' }).click();
  await expect(client.getByText(/PayPal le traite encore : inutile de payer une deuxième fois/)).toBeVisible();
  await expect(client.getByRole('button', { name: 'Payer avec PayPal' })).toHaveCount(0);
  const doc = await db.db().collection('documents').findOne({ _id: new (await import('mongodb')).ObjectId(docId) });
  expect(doc!.payments).toHaveLength(0);
  expect(doc!.status).not.toBe('paid');
  await db.close();
  await client.close();
});
