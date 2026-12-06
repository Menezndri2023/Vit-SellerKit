/**
 * Captures françaises de la vraie app (nouveau design) pour la campagne « 2027 commence par tes
 * vrais chiffres ». Freelance fictive « Studio Léa Martin » (Paris), factures en euros.
 * Écrit marketing/campagne-2027/captures/*.png (non versionné).
 *
 * LOCAL production build + THROWAWAY database only — never margokit.com:
 *   cd app && npm run db && npm run build
 *   MONGODB_URI='mongodb://127.0.0.1:27018/margokit_visuals?replicaSet=rs0' BETTER_AUTH_URL=http://localhost:3300 \
 *     NEXT_PUBLIC_SITE_URL=http://localhost:3300 E2E_DISABLE_RATE_LIMIT=1 \
 *     PAYPAL_CLIENT_ID=demo PAYPAL_CLIENT_SECRET=demo PAYPAL_ENV=sandbox npx next start -p 3300
 *   node marketing/visuals/shoot-campagne-2027.mjs [--drop] [--only=name]
 *
 * Tout est fictif : noms, SIREN, adresses, e-mails (*.example).
 */
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const { chromium } = await import(join(ROOT, 'app', 'node_modules', 'playwright', 'index.mjs'));
const { MongoClient, ObjectId } = await import(join(ROOT, 'app', 'node_modules', 'mongodb', 'lib', 'index.js'));

const BASE = process.env.BASE_URL || 'http://localhost:3300';
const DB = process.env.VISUALS_DB || 'mongodb://127.0.0.1:27018/margokit_visuals?replicaSet=rs0';
if (/margokit\.com|vercel\.app/.test(BASE)) throw new Error('Refusing to run against production.');
if (!/\/margokit_visuals\?/.test(DB)) throw new Error('Use the throwaway margokit_visuals database.');
const OUT = join(ROOT, 'marketing', 'campagne-2027', 'captures');
mkdirSync(OUT, { recursive: true });
const ONLY = process.argv.find((a) => a.startsWith('--only='))?.slice(7);
const TZ = 'Europe/Paris';

const SELLER = {
  legalName: 'Léa Martin',
  tradeName: 'Studio Léa Martin',
  email: 'bonjour@studio-leamartin.example',
  phone: '+33 6 12 34 56 78',
  'address.line1': '18 rue des Martyrs',
  'address.postalCode': '75009',
  'address.city': 'Paris',
  'ids.SIREN': '552032534',
  'latePenaltyText': 'Pénalités de retard : 3 fois le taux d’intérêt légal. Indemnité forfaitaire pour frais de recouvrement : 40 €.',
};
const CLIENTS = [
  { key: 'nova', name: 'Studio Nova', contactName: 'Camille Roux', email: 'camille@studionova.example', line1: '4 rue de Charonne', postalCode: '75011', city: 'Paris', siren: '404833048' },
  { key: 'brun', name: 'Atelier Brun', contactName: 'Hugo Brun', email: 'hugo@atelierbrun.example', line1: '12 quai Saint-Antoine', postalCode: '69002', city: 'Lyon', siren: '732829320' },
  { key: 'lumiere', name: 'Café Lumière', email: 'contact@cafelumiere.example', line1: '7 place du Capitole', postalCode: '31000', city: 'Toulouse', siren: '542051180' },
  { key: 'alpes', name: 'Alpes Outdoor', contactName: 'Sarah Petit', email: 'sarah@alpesoutdoor.example', line1: '3 avenue Alsace-Lorraine', postalCode: '38000', city: 'Grenoble', siren: '443061841' },
];
// [description, qté, prix unitaire HT, coût unitaire] — coût = sous-traitance, banque d’images, impression…
const SERVICES = [
  ['Identité visuelle complète', 1, 2400, 300],
  ['Site vitrine (5 pages)', 1, 4200, 900],
  ['Maintenance mensuelle du site', 1, 450, 60],
  ['Shooting photo produits', 1, 1200, 250],
  ['Kit réseaux sociaux (20 modèles)', 1, 850, 80],
  ['Menus imprimés (250 exemplaires)', 1, 980, 520],
];

const browser = await chromium.launch({ args: ['--lang=fr-FR'] });
const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, locale: 'fr-FR', timezoneId: TZ, colorScheme: 'light' });
await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
const page = await ctx.newPage();
page.on('dialog', (d) => d.accept());
const mongo = await MongoClient.connect(DB);
const db = mongo.db();
const step = (s) => console.log(`· ${s}`);
const fill = (name, v) => page.locator(`[name="${name}"]`).fill(v);
const fonts = (p = page) => p.evaluate(() => document.fonts.ready);

async function account() {
  const email = `campagne-${randomUUID().slice(0, 8)}@example.com`;
  const password = 'demo-campagne-2027';
  const res = await page.request.post('/api/auth/sign-up/email', { data: { name: 'Léa Martin', email, password, uiLocale: 'fr' }, headers: { Origin: BASE } });
  if (!res.ok()) throw new Error(`sign-up ${res.status()} ${await res.text()}`);
  const user = await db.collection('user').findOneAndUpdate({ email }, { $set: { emailVerified: true, timeZone: TZ, consent: { version: '2026-11-22', termsAcceptedAt: new Date(), transferAcceptedAt: new Date(), ip: '127.0.0.1' } } }, { returnDocument: 'after' });
  await db.collection('subscriptions').insertOne({ userId: String(user._id), plan: 'manual', provider: 'manual', status: 'active', startsAt: new Date(), expiresAt: null, remindersSent: [], createdAt: new Date(), updatedAt: new Date() });
  await ctx.clearCookies();
  const login = await page.request.post('/api/auth/sign-in/email', { data: { email, password }, headers: { Origin: BASE } });
  if (!login.ok()) throw new Error(`sign-in ${login.status()}`);
  return String(user._id);
}

async function passConsent() {
  if (!page.url().includes('/consent')) return;
  await page.locator('input[name=terms]').check();
  await page.locator('input[name=transfer]').check();
  await page.locator('button[type=submit]').click();
  await page.waitForURL((u) => !u.pathname.includes('/consent'));
}
async function go(path) {
  await page.goto(path);
  await passConsent();
  if (!page.url().includes(path.split('?')[0])) await page.goto(path);
}

async function settings() {
  await go('/fr/app/settings');
  await page.locator('[name="address.country"]').selectOption('FR');
  await page.locator('[name="ids.SIREN"]').waitFor();
  // The form spans three tabs: open the tab of each field before filling it
  const reveal = async (name) => {
    const tab = await page.locator(`[name="${name}"]`).evaluate((el) => el.closest('[role=tabpanel]')?.getAttribute('aria-labelledby'));
    if (tab) await page.locator(`#${tab}`).click();
  };
  for (const [k, v] of Object.entries(SELLER)) {
    await reveal(k);
    await fill(k, v);
  }
  await reveal('ids.VAT');
  await page.locator('[name="ids.VAT"]').fill('FR27552032534').catch(() => undefined);
  await reveal('defaultCurrency');
  await page.locator('[name="defaultCurrency"]').selectOption('EUR');
  await reveal('defaultDocLocale');
  await page.locator('[name="defaultDocLocale"]').selectOption('fr');
  await page.getByRole('tab', { name: 'Entreprise' }).click();
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).first().click();
  await page.getByText('Enregistré ✓').first().waitFor();
  await page.getByRole('tab', { name: 'Paiement' }).click();
  const online = page.locator('#online-payments');
  await online.locator('[name="paypalEmail"]').fill('paiements@studio-leamartin.example');
  await online.getByRole('button', { name: 'Enregistrer' }).click();
  await online.getByText('Enregistré ✓').waitFor();
  await page.getByRole('tab', { name: 'Relances' }).click();
  const reminders = page.getByRole('button', { name: 'Activer les relances' });
  if (await reminders.count()) await reminders.click();
  step('profile + PayPal');
}

async function clients() {
  for (const c of CLIENTS) {
    await go('/fr/app/clients/new');
    await fill('name', c.name);
    if (c.contactName) await fill('contactName', c.contactName);
    await fill('email', c.email);
    await fill('address.line1', c.line1);
    await fill('address.postalCode', c.postalCode);
    await fill('address.city', c.city);
    await page.locator('[name="address.country"]').selectOption('FR');
    await page.locator('[name="ids.SIREN"]').fill(c.siren);
    await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
    await page.waitForURL(/\/fr\/app\/clients$/);
  }
  step(`${CLIENTS.length} clients`);
}

async function draft({ type, client, issueDate, dueDate, lines }) {
  await go(`/fr/app/documents/new?type=${type}`);
  await page.locator('#client').selectOption({ label: CLIENTS.find((c) => c.key === client).name });
  if (issueDate) await page.locator('#issueDate').fill(issueDate);
  if (dueDate) await page.locator('#dueDate').fill(dueDate);
  for (let i = 0; i < lines.length; i++) {
    if (i > 0) await page.getByRole('button', { name: '+ Ajouter une ligne' }).click();
    const [d, q, p, cost] = lines[i];
    await page.locator(`#d-${i}`).fill(d);
    await page.locator(`#q-${i}`).fill(String(q));
    await page.locator(`#p-${i}`).fill(String(p));
    if (cost != null) await page.locator(`#k-${i}`).fill(String(cost));
  }
  await page.getByRole('button', { name: 'Enregistrer le brouillon' }).click();
  await page.waitForURL(/\/documents\/[0-9a-f]{24}$/);
  return page.url().split('/').pop();
}
async function issue() {
  await page.getByRole('button', { name: /^Émettre/ }).click();
  await page.getByText('Ce document est émis').waitFor();
  return page.url().split('/').pop();
}
async function markSent() {
  await page.getByRole('button', { name: 'Marquer comme envoyé' }).click();
  await page.getByRole('button', { name: 'Marquer comme envoyé' }).waitFor({ state: 'detached' });
}
async function pay() {
  await page.getByRole('button', { name: 'Enregistrer un paiement' }).click();
  await page.getByText('Aucun paiement enregistré.').waitFor({ state: 'detached' });
}

const ids = {};
async function documents(userId) {
  const who = ['nova', 'brun', 'lumiere', 'alpes'];
  for (let m = 0; m < 11; m++) {
    for (let k = 0; k < (m % 3 === 0 ? 2 : 1); k++) {
      const s = SERVICES[(m + k) % SERVICES.length];
      const issueDate = `2026-${String(m + 1).padStart(2, '0')}-${String(5 + k * 9).padStart(2, '0')}`;
      const due = new Date(Date.UTC(2026, m, 5 + k * 9 + 30)).toISOString().slice(0, 10);
      const f = 1 + ((m + k) % 3) * 0.25;
      await draft({ type: 'invoice', client: who[(m + k) % who.length], issueDate, dueDate: due, lines: [[s[0], s[1], Math.round(s[2] * f), s[3]]] });
      const id = await issue();
      await markSent();
      if (m < 10 || k === 1) {
        await pay();
        await db.collection('documents').updateOne({ _id: new ObjectId(id) }, { $set: { 'payments.0.date': new Date(Date.UTC(2026, m, 5 + k * 9 + 12 + ((m * 7) % 15))) } });
      }
    }
  }
  // Expenses through the year
  const exp = [];
  for (let m = 0; m < 12; m++) {
    exp.push({ label: 'Adobe Creative Cloud', category: 'software', amount: 6599 }, { label: 'Poste en coworking', category: 'rent', amount: 25000 });
    if (m % 2 === 0) exp.push({ label: 'Publicité Instagram', category: 'ads', amount: 12000 + m * 1000 });
    if (m === 3) exp.push({ label: 'Objectif photo', category: 'equipment', amount: 89900 });
    if (m === 8) exp.push({ label: 'Cotisations sociales', category: 'taxes', amount: 180000 });
  }
  await db.collection('expenses').insertMany(exp.map((e, i) => ({ ...e, userId, currency: 'EUR', date: new Date(Date.UTC(2026, Math.min(10, Math.floor(i / 2.6)), 3 + (i % 20))), createdAt: new Date(), updatedAt: new Date() })));
  // Overdue invoice (reminders)
  await draft({ type: 'invoice', client: 'alpes', issueDate: '2026-10-31', dueDate: '2026-11-30', lines: [['Photos catalogue (40 produits)', 40, 35, 6], ['Retouches', 1, 400]] });
  ids.overdue = await issue();
  await markSent();
  // As the daily job would have done: the day-1 reminder went out on 1 Dec
  await db.collection('documents').updateOne({ _id: new ObjectId(ids.overdue) }, { $set: { reminders: { disabled: false, sent: [{ step: 1, at: new Date('2026-12-01T14:00:00Z'), to: 'sarah@alpesoutdoor.example' }] } } });
  // A quote waiting
  ids.quote = await draft({ type: 'quote', client: 'lumiere', lines: [['Refonte du site (8 pages)', 1, 5600, 1200], ['Rédaction', 8, 120]] });
  await issue();
  await markSent();
  // Hero invoice with margin, issued and sent today
  ids.hero = await draft({ type: 'invoice', client: 'nova', lines: [['Identité visuelle complète', 1, 2400, 300], ['Menus imprimés (250 exemplaires)', 1, 980, 520], ['Kit réseaux sociaux (20 modèles)', 1, 850, 80]] });
  await issue();
  await markSent();
  step(`documents ${JSON.stringify(ids)}`);
}

// ---------------------------------------------------------------------------
let mobile;
async function shotBoth(path, name, { prep, desktopFull = false } = {}) {
  if (ONLY && !name.includes(ONLY)) return;
  await page.goto(path);
  if (prep) await prep(page);
  await fonts();
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(OUT, `${name}-desktop.png`), fullPage: desktopFull });
  const p = await mobile.newPage();
  await p.goto(path);
  if (prep) await prep(p);
  await fonts(p);
  await p.waitForTimeout(300);
  await p.screenshot({ path: join(OUT, `${name}-mobile.png`) });
  await p.close();
  step(name);
}
const scrollTo = (text) => async (p) => {
  await p.evaluate((t) => {
    const el = [...document.querySelectorAll('h1,h2,h3,legend,p,label,button,a,span,dt')].find((e) => e.textContent.trim().startsWith(t));
    if (el) el.scrollIntoView({ block: 'start' });
    window.scrollBy(0, -90);
  }, text);
};

async function shots() {
  mobile = await browser.newContext({ baseURL: BASE, viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: TZ, colorScheme: 'light' });
  await mobile.addCookies(await ctx.cookies());
  await shotBoth('/fr', 'accueil');
  await shotBoth('/fr/app', 'dashboard');
  await shotBoth('/fr/app/documents', 'documents');
  await shotBoth(`/fr/app/documents/${ids.hero}`, 'invoice');
  await shotBoth(`/fr/app/documents/${ids.hero}`, 'margin', { prep: scrollTo('Tu gardes') });
  await shotBoth(`/fr/app/documents/${ids.overdue}`, 'reminders', { prep: scrollTo('Relances automatiques') });
  await shotBoth('/fr/app/revenue', 'revenue');
  await shotBoth('/fr/app/expenses', 'expenses');
  await shotBoth(`/fr/app/documents/new?type=invoice`, 'editor');

  // Client view with the PayPal button (phone)
  if (!ONLY || 'pay'.includes(ONLY) || ONLY === 'pay') {
    await page.goto(`/fr/app/documents/${ids.hero}`);
    await page.getByRole('button', { name: 'Copier le lien client' }).click();
    await page.getByRole('button', { name: 'Lien copié !' }).waitFor({ timeout: 5000 }).catch(async (e) => {
      await page.screenshot({ path: join(OUT, '_debug-share.png'), fullPage: true });
      throw e;
    });
    const link = await page.evaluate(() => navigator.clipboard.readText());
    step(`client link ${link.slice(0, 40)}…`);
    const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'fr-FR' });
    await phone.goto(link);
    await fonts(phone);
    await phone.waitForTimeout(300);
    await phone.screenshot({ path: join(OUT, 'pay-mobile.png') });
    await phone.screenshot({ path: join(OUT, 'pay-mobile-full.png'), fullPage: true });
    await phone.getByRole('button', { name: 'Payer avec PayPal' }).scrollIntoViewIfNeeded();
    await phone.evaluate(() => window.scrollBy(0, 200));
    await phone.waitForTimeout(200);
    await phone.screenshot({ path: join(OUT, 'pay-button-mobile.png') });
    await phone.close();
    step('pay');
  }

  // Free generator (logged out, filled)
  if (!ONLY || ONLY === 'generator') {
    const g = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, locale: 'fr-FR', baseURL: BASE });
    await g.goto('/fr/invoice-generator?country=FR');
    const seller = g.getByRole('group', { name: 'De (toi)' });
    await seller.getByLabel('Ton nom ou le nom de ton entreprise').fill('Studio Léa Martin');
    await seller.getByLabel('Adresse', { exact: true }).fill('18 rue des Martyrs');
    await seller.getByLabel('Ville', { exact: true }).fill('Paris');
    const buyer = g.getByRole('group', { name: 'Facturer à' });
    await buyer.getByLabel('Nom du client').fill('Studio Nova');
    await buyer.getByLabel('Ville', { exact: true }).fill('Paris');
    const items = g.getByRole('group', { name: 'Lignes' });
    await items.getByLabel('Description').fill('Création de logo');
    await items.getByLabel('Prix unitaire', { exact: true }).fill('1200');
    await seller.getByLabel('Code postal').fill('75009');
    await buyer.getByLabel('Code postal').fill('75011');
    await fonts(g);
    await g.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
    await g.waitForTimeout(300);
    await g.screenshot({ path: join(OUT, 'generator-desktop.png') });
    await g.screenshot({ path: join(OUT, 'generator-full.png'), fullPage: true });
    await g.close();
    step('generator');
  }
}

/** Page 1 of the hero invoice PDF, rasterized with pdf.js. */
async function pdf() {
  if (ONLY && ONLY !== 'pdf') return;
  const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build';
  const files = {};
  for (const name of ['pdf.min.mjs', 'pdf.worker.min.mjs']) files[name] = Buffer.from(await (await fetch(`${PDFJS}/${name}`)).arrayBuffer());
  const res = await page.request.get(`/api/documents/${ids.hero}/pdf`);
  if (!res.ok()) throw new Error(`PDF ${res.status()}`);
  const body = await res.body();
  const p = await browser.newPage({ viewport: { width: 1240, height: 1754 }, deviceScaleFactor: 1 });
  await p.route('http://pdf.local/**', (route) => {
    const n = new URL(route.request().url()).pathname.slice(1);
    if (n === 'index.html') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><body style="margin:0;background:#fff"><canvas id="c"></canvas></body>' });
    if (n === 'doc.pdf') return route.fulfill({ contentType: 'application/pdf', body });
    return route.fulfill({ contentType: 'text/javascript', body: files[n] });
  });
  await p.goto('http://pdf.local/index.html');
  await p.evaluate(async () => {
    const pdfjs = await import('http://pdf.local/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = 'http://pdf.local/pdf.worker.min.mjs';
    const doc = await pdfjs.getDocument('http://pdf.local/doc.pdf').promise;
    const pg = await doc.getPage(1);
    const vp = pg.getViewport({ scale: 1240 / pg.getViewport({ scale: 1 }).width });
    const c = document.getElementById('c');
    c.width = vp.width;
    c.height = vp.height;
    await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
  });
  await p.locator('#c').screenshot({ path: join(OUT, 'pdf.png') });
  await p.close();
  step('pdf');
}

try {
  const userId = await account();
  await settings();
  await clients();
  await documents(userId);
  await shots();
  await pdf();
  console.log(`✓ captures in ${OUT}`);
} finally {
  if (process.argv.includes('--drop')) await db.dropDatabase();
  await mongo.close();
  await browser.close();
}
