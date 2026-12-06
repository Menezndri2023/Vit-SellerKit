/**
 * Launch visuals (English) from the captures of shoot-lancement.mjs:
 *   - Product Hunt gallery, 1270×760 (marketing/lancement/rendu/product-hunt/01…07.png)
 *   - Product Hunt thumbnail, 240×240
 *   - Social card 1200×630 (X, LinkedIn, Indie Hackers)
 *   node marketing/visuals/visuels-lancement.mjs
 */
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BRAND, LOGO_SVG, page } from './templates.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const CAP = join(ROOT, 'marketing', 'lancement', 'captures');
const OUT = join(ROOT, 'marketing', 'lancement', 'rendu');
const { chromium } = await import(join(ROOT, 'app', 'node_modules', 'playwright', 'index.mjs'));

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const em = (s) => esc(s).replace(/\*(.+?)\*/g, '<em>$1</em>');
const uri = (name) => {
  const f = join(CAP, `${name}.png`);
  if (!existsSync(f)) throw new Error(`missing capture: ${f} (run shoot-lancement.mjs first)`);
  return `data:image/png;base64,${readFileSync(f).toString('base64')}`;
};

const CSS = `
body{background:radial-gradient(120% 80% at 50% 0%,#1E293B 0%,#0F172A 65%);color:#fff;position:relative}
h1,h2{font-family:'Plus Jakarta Sans';font-weight:800;letter-spacing:-.03em;line-height:1.05;text-wrap:balance}
em{font-style:normal;color:${BRAND.lime}}
p,li{line-height:1.4;text-wrap:pretty}
.muted{color:#94A3B8}
.brand{position:absolute;left:56px;top:44px;display:flex;align-items:center;gap:12px;font-family:'Plus Jakarta Sans';font-weight:800;font-size:24px}
.shot{border-radius:18px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.55);background:#fff}
.shot img{display:block}
.phone{background:#0B1220;border-radius:40px;padding:10px;box-shadow:0 30px 80px rgba(0,0,0,.6),0 0 0 2px #334155;display:inline-block}
.phone img{display:block;border-radius:31px}
ul{list-style:none;display:flex;flex-direction:column;gap:14px;margin-top:28px}
li{font-size:22px;color:#E2E8F0;padding-left:34px;position:relative}
li:before{content:'✓';position:absolute;left:0;color:${BRAND.lime};font-weight:800}
.pill{display:inline-block;background:${BRAND.lime};color:${BRAND.ink};font-weight:800;border-radius:999px;font-family:'Plus Jakarta Sans'}
`;
const brand = `<div class="brand">${LOGO_SVG(36)}Margokit</div>`;
/** Text on the left, visual on the right */
const split = (title, sub, items, visual) => `${brand}
<div style="position:absolute;left:56px;top:130px;width:470px">
  <h2 style="font-size:46px">${em(title)}</h2>
  ${sub ? `<p class="muted" style="font-size:22px;margin-top:16px">${em(sub)}</p>` : ''}
  <ul>${items.map((i) => `<li>${em(i)}</li>`).join('')}</ul>
</div>
<div style="position:absolute;left:570px;right:0;top:0;bottom:0;display:flex;align-items:center;justify-content:center">${visual}</div>`;
/** A crop of a 2× desktop capture (coordinates in capture pixels) shown at `w` CSS px. */
const crop = (name, { x = 0, y = 0, cw, ch, w }) => {
  const s = w / cw;
  return `<div class="shot" style="width:${w}px;height:${Math.round(ch * s)}px;position:relative"><img src="${uri(name)}" style="position:absolute;left:${-x * s}px;top:${-y * s}px;width:${2880 * s}px"></div>`;
};
const phone = (name, h, { y = 0 } = {}) => `<div class="phone"><div style="width:${Math.round(h * 0.4615)}px;height:${h}px;overflow:hidden;border-radius:31px"><img src="${uri(name)}" style="width:100%;margin-top:${-y}px"></div></div>`;

const GALLERY = [
  // 1. Hero
  `${brand}
  <div style="position:absolute;left:56px;top:120px;width:560px">
    <h1 style="font-size:58px">Price right. Invoice fast. <em>Get paid.</em> Know what you keep.</h1>
    <p class="muted" style="font-size:23px;margin-top:22px">Simple invoicing for freelancers, online sellers and small businesses, wherever they work.</p>
    <div style="margin-top:34px;display:flex;gap:14px;align-items:center"><span class="pill" style="font-size:22px;padding:14px 26px">Free plan · no card</span><span class="muted" style="font-size:20px">margokit.com</span></div>
  </div>
  <div style="position:absolute;left:650px;top:120px">${crop('dashboard-desktop', { x: 620, y: 140, cw: 2120, ch: 1340, w: 580 })}</div>`,
  // 2. Margin and profit
  split('Know what you *really keep*', 'Add a cost price to any line. Margokit shows your margin, privately.', ['Margin on every invoice, never printed on it', 'Yearly profit: invoiced − costs − expenses', 'Expenses by category: ads, tools, rent…'], `<div style="display:flex;flex-direction:column;gap:22px">${crop('margin-desktop', { x: 780, y: 120, cw: 1820, ch: 220, w: 640 })}${crop('revenue-desktop', { x: 655, y: 450, cw: 1800, ch: 430, w: 640 })}</div>`),
  // 3. Online payment
  split('Clients pay *online* from the invoice link', 'Share by link, email or WhatsApp. Your client opens it on any phone.', ['“Pay with PayPal”: card or PayPal account', 'Money goes straight to your PayPal', 'Invoice marked paid automatically, you get an email'], phone('pay-mobile', 640)),
  // 4. Country rules + PDF
  split('Invoices that follow *your country’s rules*', 'Margokit knows the tax IDs, rates and mandatory details of 16 countries.', ['US, UK, Canada, France, Belgium, Germany, Spain, Morocco, Senegal…', 'PDF in English, French or Spanish', 'Continuous numbering, credit notes, Factur-X and UBL export'], `<div class="shot" style="width:470px;height:600px;position:relative"><img src="${uri('pdf')}" style="width:470px;display:block"></div>`),
  // 5. Reminders
  split('Late invoices *chase themselves*', 'Automatic, polite reminders in your name.', ['Emails at day 1, 7 and 15 after the due date', 'Stop by themselves once the invoice is paid', 'Overdue amounts at a glance on your dashboard'], crop('reminders-desktop', { x: 780, y: 150, cw: 1820, ch: 1000, w: 640 })),
  // 6. Free generator
  split('Free invoice generator, *no sign-up*', 'Need one invoice now? Fill it in, download the PDF. Nothing stored.', ['Tax rates and legal details of your country', 'Remembers your details on your device', 'Upgrade to a free account when you’re ready'], crop('generator-desktop', { x: 300, y: 160, cw: 2300, ch: 1640, w: 640 })),
  // 7. Pricing
  `${brand}
  <div style="position:absolute;left:56px;right:56px;top:120px;text-align:center">
    <h2 style="font-size:52px">Simple, <em>fair</em> pricing</h2>
    <p class="muted" style="font-size:22px;margin-top:12px">7-day Pro trial, no card. Lower prices in Africa, Latin America and many other countries.</p>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:20px;margin-top:44px">${[
      ['$0', 'forever', '3 documents a month, small watermark'],
      ['$9', 'per month', 'Everything in Pro, cancel anytime'],
      ['$79', 'per year', 'Save 27% vs monthly', true],
      ['$99', 'lifetime', 'Pay once, Pro forever'],
    ]
      .map(([p, l, s, hl]) => `<div style="background:#1E293B;border-radius:22px;padding:34px 18px;${hl ? `outline:3px solid ${BRAND.lime}` : ''}"><div style="font-family:'Plus Jakarta Sans';font-weight:800;font-size:64px">${p}</div><div class="muted" style="font-size:21px;font-weight:600">${l}</div><p style="margin-top:14px;font-size:18px;color:#CBD5E1">${s}</p></div>`)
      .join('')}</div>
  </div>`,
];

const browser = await chromium.launch();
async function render(html, w, h, file, bg = BRAND.ink) {
  mkdirSync(dirname(file), { recursive: true });
  const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await p.setContent(page({ w, h, body: html, css: CSS, bg }), { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: file });
  await p.close();
}
for (const [i, html] of GALLERY.entries()) await render(html, 1270, 760, join(OUT, 'product-hunt', `${String(i + 1).padStart(2, '0')}.png`));
console.log(`✓ Product Hunt gallery (${GALLERY.length})`);
await render(`<div style="width:240px;height:240px;display:grid;place-items:center">${LOGO_SVG(200)}</div>`, 240, 240, join(OUT, 'product-hunt', 'thumbnail-240.png'), BRAND.bg);
await render(
  `${brand}<div style="position:absolute;left:56px;top:150px;width:520px"><h1 style="font-size:52px">Invoice fast. <em>Get paid.</em> Know what you keep.</h1><p class="muted" style="font-size:22px;margin-top:20px">Quotes, invoices, reminders, online payment and real profit, for freelancers and small businesses.</p><p style="margin-top:28px;font-size:22px;font-weight:700">margokit.com</p></div><div style="position:absolute;left:620px;top:90px">${crop('revenue-desktop', { x: 620, y: 140, cw: 2260, ch: 1500, w: 640 })}</div>`,
  1200,
  630,
  join(OUT, 'social-card-1200x630.png'),
);
console.log('✓ thumbnail + social card');
await browser.close();
