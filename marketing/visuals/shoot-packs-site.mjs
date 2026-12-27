/**
 * Screens of the two Google Sheets products for margokit.com/…/packs, in French and English,
 * drawn with the same templates and sample data as the Gumroad covers (no slogan on them).
 *
 *   node marketing/visuals/shoot-packs-site.mjs   → app/public/packs/<name>-<lang>.webp (1200 × 675)
 */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from './data.mjs';
import { page, sheetsApp, TRACKER_TABS, PACK_TABS, dashboard, ordersGrid, customersGrid, adsGrid, budgetView, pricingView } from './templates.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const { chromium } = await import(join(ROOT, 'app', 'node_modules', 'playwright', 'index.mjs'));
const sharp = createRequire(join(ROOT, 'app', 'package.json'))('sharp');
const OUT = join(ROOT, 'app', 'public', 'packs');
mkdirSync(OUT, { recursive: true });

const W = 1200;
const H = 675;
const zoom = (html, z) => `<div style="zoom:${z}">${html}</div>`;
const app = (d, pack, active, body) =>
  `<div style="width:${W}px;height:${H}px;overflow:hidden;background:#fff;display:flex;flex-direction:column">${sheetsApp({ title: pack ? d.t.packFile : d.t.file, tabs: (pack ? PACK_TABS : TRACKER_TABS).map((k) => [k, d.t.sheets[k]]), active, body })}</div>`;

const screens = (d) => ({
  'tracker-dashboard': app(d, false, 'dashboard', zoom(dashboard(d), 0.98)),
  'tracker-orders': app(d, false, 'orders', zoom(ordersGrid(d, { pick: [1, 2, 6, 7, 8, 12, 17, 18, 19], highlightProfit: true, rowH: 32, fill: 2, widths: { 2: 130, 6: 160, 12: 105 } }), 1.15)),
  'tracker-customers': app(d, false, 'customers', zoom(customersGrid(d, { pick: [1, 4, 5, 6, 7, 11], focusTags: true, rowH: 36, fill: 5 }), 1.45)),
  'pack-dashboard': app(d, true, 'dashboard', `<div style="margin-top:-96px">${zoom(dashboard(d, { pack: true }), 0.98)}</div>`),
  'pack-ads': app(d, true, 'ads', zoom(adsGrid(d, { pick: [1, 2, 4, 5, 9, 11, 12], hlVerdict: true, rowH: 38, fill: 4 }), 1.32)),
  'pack-pricing': app(d, true, 'pricing', zoom(pricingView(d), 1.12)),
  'pack-budget': app(d, true, 'budget', zoom(budgetView(d), 1.2)),
});

const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1.5 });
for (const lang of ['fr', 'en'])
  for (const [name, body] of Object.entries(screens(build(lang)))) {
    await p.setContent(page({ w: W, h: H, body, css: '' }), { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    const file = join(OUT, `${name}-${lang}.webp`);
    const { size } = await sharp(await p.screenshot({ clip: { x: 0, y: 0, width: W, height: H } })).webp({ quality: 82 }).toFile(file);
    console.log(`✓ ${name}-${lang}.webp ${Math.round(size / 1024)} Ko`);
  }
await browser.close();
