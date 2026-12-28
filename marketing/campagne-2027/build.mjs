/**
 * Génère le calendrier (03-calendrier.md + calendrier.csv) et le dossier prêt à publier :
 *   ~/Desktop/Campagne Margokit — Janvier 2027/  (+ copie iCloud Drive si présent)
 *   node marketing/campagne-2027/build.mjs
 * Les visuels viennent de marketing/visuals/visuels-campagne-2027.mjs (rendu/visuels).
 */
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { syncToICloud } from '../sync-icloud.mjs';
import { CAPTIONS, SCHEDULE, TAGS, link } from './posts.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const V = join(HERE, 'rendu', 'visuels');
const NAME = 'Campagne Margokit — Janvier 2027';
const DEST = join(homedir(), 'Desktop', NAME);

const NET = { ig: 'Instagram', fb: 'Facebook', li: 'LinkedIn', tiktok: 'TikTok', story: 'Story Instagram + Facebook', email: 'E-mail' };
const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const day = (d) => {
  const x = new Date(`${d}T12:00:00Z`);
  return `${DAYS[x.getUTCDay()]} ${x.getUTCDate()} ${x.getUTCMonth() === 11 ? 'décembre' : 'janvier'}`;
};

/** Files to publish for one post (videos are filmed on the phone: see 02-scripts-videos.md). */
function assets(id, fmt) {
  if (fmt === 'carrousel') {
    const dir = join(V, 'carrousels', id);
    return existsSync(dir) ? readdirSync(dir).sort().map((f) => join(dir, f)) : [dir];
  }
  if (fmt === 'document') return [join(V, 'carrousels', `${id}.pdf`)];
  if (fmt === 'image') return [join(V, 'posts', `${id}.png`)];
  if (fmt === 'story') return [join(V, 'stories', `${id}.png`)];
  return [];
}

function caption(net, id) {
  const c = CAPTIONS[id] ?? {};
  if (net === 'email') return `${c.ig ?? ''}\n\nÀ envoyer depuis margokit.com/fr/admin/newsletter, modèle ${id} (texte et lien déjà prêts). Lien du bouton : ${link('email', id, c.path)}`;
  if (net === 'li') {
    const text = c.li ?? c.ig ?? '';
    // Founder posts and the Product Hunt post carry their own link
    return /^F\d|product-hunt/.test(id) ? text : `${text}\n\n👉 ${link('linkedin', id, c.path)}\n\n${TAGS.li}`;
  }
  if (net === 'story') return `${c.ig ?? ''}\n\nSticker lien : ${link('instagram', id, c.path)}`;
  const tags = net === 'tiktok' ? TAGS.tiktok : net === 'fb' ? TAGS.fb : TAGS.ig;
  // Facebook allows links in the post; Instagram and TikTok use the link in bio
  const withLink = net === 'fb' ? (c.ig ?? '').replace(/lien en bio\.?/gi, link('facebook', id, c.path)) : c.ig ?? '';
  return `${withLink}\n\n${tags}`;
}
const note = (fmt, id) =>
  fmt === 'video' ? `Vidéo à filmer : script ${id} dans 02-scripts-videos.md.` : fmt === 'email' ? `E-mail : texte complet ${id} dans 04-emails.md.` : fmt === 'texte' ? 'Texte seul, sans visuel.' : '';

// Calendar files
const sorted = [...SCHEDULE].sort((a, b) => (a[0] + a[1]).localeCompare(b[0] + b[1]));
const csv = [['date', 'heure', 'reseau', 'contenu', 'format', 'fichiers', 'legende'].join(';')];
let md = `# Calendrier · « 2027 commence par tes vrais chiffres » (28 déc. 2026 → 24 janv. 2027)\n\n${sorted.length} publications · heure de Paris (au Maroc : une heure de moins) · comptes VIT GLOBAL.\nDans le dossier d'export, chaque jour a son dossier \`06-Calendrier/<date>/\` (fichiers + texte à copier).\n`;
let lastDay = '';
let week = -1;
const WEEKS = ['Semaine 1 · Ton bilan 2026', 'Semaine 2 · Payé plus vite en 2027', 'Semaine 3 · La bonne facture, dans ton pays', 'Semaine 4 · Ta marge sur chaque facture (offre BONNEANNEE)'];
for (const [date, time, net, id, fmt] of sorted) {
  const w = Math.min(3, Math.floor((new Date(date) - new Date('2026-12-28')) / (7 * 86400000)));
  if (w !== week) {
    md += `\n## ${WEEKS[w]}\n`;
    week = w;
  }
  if (date !== lastDay) {
    md += `\n### ${day(date)}\n\n`;
    lastDay = date;
  }
  const text = caption(net, id);
  const n = note(fmt, id);
  md += `**${time} · ${NET[net]}** · \`${id}\` (${fmt})${n ? ` · ${n}` : ''}\n\n\`\`\`text\n${text}\n\`\`\`\n\n`;
  csv.push([date, time, NET[net], id, fmt, assets(id, fmt).map((f) => f.split('/rendu/')[1]).join(' | '), JSON.stringify(text)].join(';'));
}
writeFileSync(join(HERE, '03-calendrier.md'), md);
writeFileSync(join(HERE, 'calendrier.csv'), `﻿${csv.join('\n')}\n`);
console.log(`✓ calendrier : ${sorted.length} publications`);

// Desktop folder
const missing = [];
const copy = (src, dst) => {
  if (!existsSync(src)) return missing.push(src);
  mkdirSync(dirname(dst), { recursive: true });
  copyFileSync(src, dst);
};
rmSync(DEST, { recursive: true, force: true });
copy(join(HERE, '01-strategie.md'), join(DEST, '01-Strategie', 'Strategie-campagne.md'));
copy(join(HERE, '02-scripts-videos.md'), join(DEST, '02-Scripts-videos', 'Scripts-videos.md'));
if (existsSync(V)) cpSync(V, join(DEST, '03-Visuels'), { recursive: true });
else missing.push(V);
copy(join(HERE, '04-emails.md'), join(DEST, '04-Emails', 'Emails.md'));
copy(join(HERE, '05-avant-de-lancer.md'), join(DEST, 'A-FAIRE-avant-le-28-decembre.md'));
const LAUNCH = join(HERE, '..', 'lancement');
copy(join(LAUNCH, 'PRODUCT-HUNT.md'), join(DEST, '07-Product-Hunt', 'Product-Hunt-12-janvier.md'));
if (existsSync(join(LAUNCH, 'rendu', 'product-hunt'))) cpSync(join(LAUNCH, 'rendu', 'product-hunt'), join(DEST, '07-Product-Hunt', 'images'), { recursive: true });
else missing.push(join(LAUNCH, 'rendu', 'product-hunt'));
copy(join(HERE, '03-calendrier.md'), join(DEST, '06-Calendrier', 'Calendrier-complet.md'));
copy(join(HERE, 'calendrier.csv'), join(DEST, '06-Calendrier', 'Calendrier.csv'));
for (const [date, time, net, id, fmt] of sorted) {
  const dir = join(DEST, '06-Calendrier', `${date} (${day(date)})`, `${time.replace(':', 'h')} ${NET[net].replace(/[^\p{L}\d]+/gu, '-')} — ${id}`);
  mkdirSync(dir, { recursive: true });
  const n = note(fmt, id);
  writeFileSync(join(dir, 'texte-a-copier.txt'), `${n ? `[${n}]\n\n` : ''}${caption(net, id)}`);
  for (const f of assets(id, fmt)) copy(f, join(dir, f.split('/').pop()));
}
writeFileSync(
  join(DEST, 'LISEZ-MOI.md'),
  `# ${NAME} · « 2027 commence par tes vrais chiffres »

Du lundi 28 décembre 2026 au dimanche 24 janvier 2027 · comptes VIT GLOBAL (Facebook, Instagram, LinkedIn, TikTok) + e-mail.
Slogan : « Sache ce que tu gardes. » · Offre de fin : code BONNEANNEE, −20 % sur Pro annuel, du 18 au 24 janvier.

**Commence par \`A-FAIRE-avant-le-28-decembre.md\`.**

| Dossier | Contenu |
|---|---|
| 01-Strategie | Idée, cibles, preuves, offre, ce qu'on ne dit jamais, ce qu'on mesure |
| 02-Scripts-videos | 6 vidéos courtes à filmer sur ton téléphone (écran + voix) |
| 03-Visuels | 11 posts, 5 carrousels (PNG + PDF pour LinkedIn), 5 stories, bannière LinkedIn |
| 04-Emails | Les 4 e-mails de la campagne |
| 06-Calendrier | Un dossier par jour et par publication : le fichier à publier + le texte à copier (heures de Paris : une heure de moins au Maroc) |
| 07-Product-Hunt | Lancement du 12 janvier : étapes, textes en anglais à coller, images |

Toutes les captures viennent de la vraie application Margokit avec un compte de démonstration fictif (« Studio Léa Martin », Paris) : aucun vrai client.
`,
);
if (missing.length) console.log(`⚠ fichiers manquants :\n${missing.join('\n')}`);
console.log(`✓ dossier : ${DEST}`);
syncToICloud(DEST, NAME);
