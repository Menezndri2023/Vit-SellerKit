/**
 * Kit community manager : présentation de Margokit + identité visuelle.
 *   node marketing/kit-cm/build.mjs
 * 1. Génère les fichiers du logo (SVG + PNG) et copie captures et exemples de visuels dans page/assets/
 * 2. Rend la page (page/index.html) en PDF
 * 3. Crée ~/Desktop/Kit Community Manager — Margokit/ (+ .zip à envoyer)
 * Prérequis : captures et visuels de la campagne 2027 (shoot-campagne-2027.mjs, visuels-campagne-2027.mjs).
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const A = join(HERE, 'page', 'assets');
const CAP = join(ROOT, 'marketing', 'campagne-2027', 'captures');
const VIS = join(ROOT, 'marketing', 'campagne-2027', 'rendu', 'visuels');
const NAME = 'Kit Community Manager — Margokit';
const DEST = join(homedir(), 'Desktop', NAME);
const { chromium } = await import(join(ROOT, 'app', 'node_modules', 'playwright', 'index.mjs'));

const LIME = '#A3E635';
const INK = '#0F172A';
const M = 'M16 46V18h7l9 14 9-14h7v28h-7V30l-9 13-9-13v16z';
const mark = (bg, fg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${bg}"/><path d="${M}" fill="${fg}"/></svg>`;

rmSync(A, { recursive: true, force: true });
mkdirSync(join(A, 'logos'), { recursive: true });
writeFileSync(join(A, 'logos', 'margokit-symbole.svg'), mark(LIME, INK));
writeFileSync(join(A, 'logos', 'margokit-symbole-inverse.svg'), mark(INK, LIME));

const browser = await chromium.launch();
const FONTS = '<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@800&display=block" rel="stylesheet">';
async function png(html, w, h, file, transparent = true) {
  const p = await browser.newPage({ viewport: { width: w, height: h } });
  await p.setContent(`<!doctype html><html><head>${FONTS}<style>*{margin:0;padding:0}html,body{width:${w}px;height:${h}px;background:transparent}body{display:flex;align-items:center;justify-content:center;font-family:'Plus Jakarta Sans',sans-serif}</style></head><body>${html}</body></html>`, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: file, omitBackground: transparent });
  await p.close();
}
const svgAt = (s, size) => s.replace('<svg ', `<svg width="${size}" height="${size}" `);
const word = (color, size = 300) => `<div style="display:flex;align-items:center;gap:${size * 0.3}px">${svgAt(mark(LIME, INK), size)}<span style="font-weight:800;font-size:${size * 0.62}px;letter-spacing:-.02em;color:${color}">Margokit</span></div>`;
await png(svgAt(mark(LIME, INK), 1024), 1024, 1024, join(A, 'logos', 'margokit-symbole-1024.png'));
await png(svgAt(mark(INK, LIME), 1024), 1024, 1024, join(A, 'logos', 'margokit-symbole-inverse-1024.png'));
await png(word(INK), 1600, 420, join(A, 'logos', 'margokit-logo-horizontal-texte-fonce.png'));
await png(word('#FFFFFF'), 1600, 420, join(A, 'logos', 'margokit-logo-horizontal-texte-blanc.png'));
// Profile picture: square, the M centred so a round crop keeps it whole
await png(`<div style="width:1080px;height:1080px;background:${LIME};display:grid;place-items:center"><svg width="620" height="620" viewBox="8 8 48 48"><path d="${M}" fill="${INK}"/></svg></div>`, 1080, 1080, join(A, 'logos', 'margokit-photo-de-profil-1080.png'), false);
console.log('✓ logos');

// Screenshots and campaign visuals, resized for the page (sips is built into macOS)
const shrink = (src, dst, w) => {
  if (!existsSync(src)) throw new Error(`manquant : ${src}`);
  mkdirSync(dirname(dst), { recursive: true });
  execFileSync('sips', ['--resampleWidth', String(w), src, '--out', dst], { stdio: 'ignore' });
};
for (const f of ['dashboard-mobile', 'pay-mobile', 'revenue-mobile', 'margin-mobile']) shrink(join(CAP, `${f}.png`), join(A, 'app', `${f}.png`), 520);
shrink(join(CAP, 'dashboard-desktop.png'), join(A, 'app', 'dashboard-desktop.png'), 1400);
for (const f of ['posts/N1-lancement', 'posts/N3-paypal', 'posts/N7-offre', 'carrousels/K1-bilan-5-chiffres/01', 'stories/ST2-bouton-payer']) shrink(join(VIS, `${f}.png`), join(A, 'visuels', `${f.replace(/\//g, '-')}.png`), 540);
console.log('✓ images');

// PDF of the page (light theme)
const pdfPage = await browser.newPage({ viewport: { width: 1200, height: 900 }, colorScheme: 'light' });
await pdfPage.goto(`file://${join(HERE, 'page', 'index.html')}`, { waitUntil: 'networkidle' });
await pdfPage.evaluate(() => document.fonts.ready);
const pdf = join(HERE, 'Margokit-presentation-et-charte.pdf');
await pdfPage.pdf({ path: pdf, format: 'A4', printBackground: true, margin: { top: '0', bottom: '0', left: '0', right: '0' } });
await browser.close();
console.log('✓ PDF');

// Desktop folder + zip
rmSync(DEST, { recursive: true, force: true });
mkdirSync(DEST, { recursive: true });
copyFileSync(pdf, join(DEST, '01-Margokit-presentation-et-charte.pdf'));
cpSync(join(A, 'logos'), join(DEST, '02-Logos'), { recursive: true });
mkdirSync(join(DEST, '03-Captures-de-l-app'), { recursive: true });
for (const f of ['dashboard-mobile', 'dashboard-desktop', 'pay-mobile', 'revenue-mobile', 'revenue-desktop', 'margin-mobile', 'invoice-desktop', 'documents-mobile', 'expenses-mobile', 'generator-desktop', 'accueil-desktop', 'accueil-mobile', 'pdf']) {
  if (existsSync(join(CAP, `${f}.png`))) copyFileSync(join(CAP, `${f}.png`), join(DEST, '03-Captures-de-l-app', `${f}.png`));
}
cpSync(join(A, 'visuels'), join(DEST, '04-Exemples-de-visuels'), { recursive: true });
writeFileSync(
  join(DEST, 'LISEZ-MOI.txt'),
  `${NAME}

01  Présentation de Margokit et charte graphique (PDF à lire en premier)
02  Logos : symbole (SVG + PNG 1024), version inversée, logo horizontal texte foncé / texte blanc (PNG transparent), photo de profil 1080 × 1080
03  Captures de la vraie application (compte de démonstration fictif « Studio Léa Martin »)
04  Exemples de visuels de la campagne de janvier 2027

Polices (gratuites, Google Fonts) :
  Plus Jakarta Sans (titres) : https://fonts.google.com/specimen/Plus+Jakarta+Sans
  Inter (textes) : https://fonts.google.com/specimen/Inter
  IBM Plex Sans Arabic (arabe) : https://fonts.google.com/specimen/IBM+Plex+Sans+Arabic

Couleurs : Lime #A3E635 · Encre #0F172A · Fond #F8FAFC · Ardoise #1E293B · Lime foncé (texte sur blanc) #4D7C0F

Margokit est un produit de VIT GLOBAL TECHNOLOGIES GROUP · margokit.com · contact@vit-global.tech
`,
);
const zip = join(homedir(), 'Desktop', `${NAME}.zip`);
rmSync(zip, { force: true });
execFileSync('ditto', ['-c', '-k', '--sequesterRsrc', '--keepParent', DEST, zip]);
console.log(`✓ ${DEST}\n✓ ${zip}`);
