/**
 * Visuels de la campagne « 2027 commence par tes vrais chiffres » (28 déc 2026 → 24 janv 2027) :
 * posts 1080×1350, carrousels 1080×1350 (+ PDF pour LinkedIn), stories 1080×1920, bannière LinkedIn.
 * Toutes les captures viennent de la vraie app (compte de démonstration fictif « Studio Léa Martin »).
 *
 *   node marketing/visuals/shoot-campagne-2027.mjs   (captures, voir l'en-tête du script)
 *   node marketing/visuals/visuels-campagne-2027.mjs
 * Sortie : marketing/campagne-2027/rendu/visuels/… (non versionné)
 */
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BRAND, LOGO_SVG, page } from './templates.mjs';
import { OFFER } from '../campagne-2027/posts.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const CAP = join(ROOT, 'marketing', 'campagne-2027', 'captures');
const OUT = join(ROOT, 'marketing', 'campagne-2027', 'rendu', 'visuels');
const { chromium } = await import(join(ROOT, 'app', 'node_modules', 'playwright', 'index.mjs'));

// French spacing: no line break before ? ! : ; or the inside of « »
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/ ([?!:;»])/g, '\u202F$1').replace(/« /g, '«\u202F');
const em = (s) => esc(s).replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/\n/g, '<br>');
const uri = (name) => {
  const f = join(CAP, `${name}.png`);
  if (!existsSync(f)) throw new Error(`capture manquante : ${f} (lance shoot-campagne-2027.mjs)`);
  return `data:image/png;base64,${readFileSync(f).toString('base64')}`;
};

const CSS = `
body{background:radial-gradient(120% 70% at 50% 0%,#1E293B 0%,#0F172A 62%);color:#fff;position:relative;overflow:hidden}
.brand{position:absolute;display:flex;align-items:center;gap:12px}
.brand b{font-family:'Plus Jakarta Sans';font-weight:800;letter-spacing:-.02em}
.brand small{color:#94A3B8;font-weight:500}
h1,h2,.k{font-family:'Plus Jakarta Sans';font-weight:800;letter-spacing:-.03em;line-height:1.06;text-wrap:balance}
em{font-style:normal;color:${BRAND.lime}}
p{line-height:1.4;text-wrap:pretty}
.muted{color:#94A3B8}
.pill{display:inline-block;background:${BRAND.lime};color:${BRAND.ink};font-weight:800;border-radius:999px;font-family:'Plus Jakarta Sans'}
.tag{display:inline-block;border:2px solid #334155;color:#CBD5E1;font-weight:700;border-radius:999px}
.shot{border-radius:28px;overflow:hidden;box-shadow:0 40px 100px rgba(0,0,0,.55),0 0 0 2px #1E293B;background:#fff}
.shot img{display:block}
.phone{background:#0B1220;border-radius:52px;padding:12px;box-shadow:0 40px 100px rgba(0,0,0,.6),0 0 0 2px #334155;display:inline-block}
.phone .scr{overflow:hidden;border-radius:42px}
.phone img{display:block}
.box{background:#1E293B;border-radius:24px}
.row{display:flex;gap:22px;align-items:flex-start}
.num{flex:none;display:grid;place-items:center;border-radius:50%;background:${BRAND.lime};color:${BRAND.ink};font-family:'Plus Jakarta Sans';font-weight:800}
.swipe{position:absolute;right:70px;bottom:60px;color:#94A3B8;font-weight:700;font-size:30px}
.pager{position:absolute;left:70px;bottom:62px;color:#64748B;font-weight:700;font-size:26px}
.foot{position:absolute;left:70px;right:70px;bottom:56px;display:flex;justify-content:space-between;align-items:center;color:#64748B;font-size:24px;font-weight:600}
.formula{display:flex;flex-direction:column;gap:18px}
.formula div{display:flex;justify-content:space-between;align-items:baseline;font-size:46px;font-weight:700;border-bottom:2px solid #334155;padding-bottom:16px}
.formula .total{border:0;color:${BRAND.lime};font-family:'Plus Jakarta Sans';font-weight:800;font-size:58px}
`;

const brand = (x, y, s = 36) => `<div class="brand" style="left:${x}px;top:${y}px">${LOGO_SVG(s)}<b style="font-size:${Math.round(s * 0.72)}px">Margokit</b><small style="font-size:${Math.round(s * 0.5)}px">par VIT GLOBAL</small></div>`;
/** Part of a 1170-px-wide mobile capture: y and h in capture pixels, w = displayed width. */
const crop = (img, { y = 0, h = 1200, w = 900 } = {}) => {
  const k = w / 1170;
  return `<div class="shot" style="width:${w}px;height:${Math.round(h * k)}px"><img src="${uri(img)}" style="width:${w}px;margin-top:-${Math.round(y * k)}px"></div>`;
};
/** Phone frame around a mobile capture, from y, showing h capture pixels. */
const phone = (img, { w = 480, y = 0, h = 2532 } = {}) => {
  const k = w / 1170;
  return `<div class="phone"><div class="scr" style="width:${w}px;height:${Math.round(h * k)}px"><img src="${uri(img)}" style="width:${w}px;margin-top:-${Math.round(y * k)}px"></div></div>`;
};
const desk = (img, { w = 940, y = 0, h = 1800 } = {}) => {
  const k = w / 2880;
  return `<div class="shot" style="width:${w}px;height:${Math.round(h * k)}px"><img src="${uri(img)}" style="width:${w}px;margin-top:-${Math.round(y * k)}px"></div>`;
};
const at = (top, html) => `<div style="position:absolute;left:0;right:0;top:${top}px;display:flex;justify-content:center">${html}</div>`;
const foot = (left = 'margokit.com · lien en bio') => `<div class="foot"><span>${esc(left)}</span><span>Sache ce que tu gardes.</span></div>`;

// ---------------------------------------------------------------------------
// Carrousels 1080 × 1350
// ---------------------------------------------------------------------------
const S = (n, total, inner, { swipe = true } = {}) => `${brand(70, 64)}${inner}<div class="pager">${n}/${total}</div>${swipe && n < total ? '<div class="swipe">Glisse →</div>' : ''}`;
const cover = (title, sub, extra = '') => `<div style="position:absolute;left:70px;right:70px;top:250px"><h1 style="font-size:100px">${em(title)}</h1><p class="muted" style="font-size:40px;margin-top:36px">${em(sub)}</p>${extra}</div>`;
const text = (kicker, title, body, big) => `${big ? `<div class="k" style="position:absolute;right:40px;bottom:-60px;font-size:620px;line-height:1;color:${BRAND.lime};opacity:.12">${esc(big)}</div>` : ''}<div style="position:absolute;left:70px;right:70px;top:${body ? 220 : 200}px">${kicker ? `<div class="pill" style="font-size:30px;padding:12px 26px">${esc(kicker)}</div>` : ''}<h2 style="font-size:${body ? 84 : 74}px;margin-top:36px">${em(title)}</h2>${body ? `<p style="font-size:42px;color:#CBD5E1;margin-top:40px;line-height:1.45">${em(body)}</p>` : ''}</div>`;
const withShot = (kicker, title, shotHtml, top = 560) => `${text(kicker, title)}${at(top, shotHtml)}`;
const ctaSlide = (title, cta, sub = 'margokit.com · lien en bio') => `<div style="position:absolute;left:70px;right:70px;top:290px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:44px">${LOGO_SVG(150)}<h2 style="font-size:84px">${em(title)}</h2><div class="pill" style="font-size:42px;padding:24px 44px">${esc(cta)}</div><p class="muted" style="font-size:36px">${esc(sub)}</p><p class="muted" style="font-size:24px;letter-spacing:.08em;text-transform:uppercase">Margokit · un produit VIT GLOBAL</p></div>`;
const sources = (s) => `<p class="muted" style="position:absolute;left:70px;right:70px;bottom:120px;font-size:24px">Source : ${esc(s)}</p>`;

const CAROUSELS = {
  'K1-bilan-5-chiffres': [
    (n, t) => S(n, t, cover('Ton bilan 2026 en *5 chiffres*', 'À faire avant d’appeler ton comptable. Le 5e, presque personne ne le connaît.')),
    (n, t) => S(n, t, withShot('Chiffre 1', 'Ce que tu as *facturé*', crop('revenue-mobile', { y: 1500, h: 420, w: 900 }), 620)),
    (n, t) => S(n, t, withShot('Chiffre 2', 'Ce que tu as *vraiment encaissé*', crop('revenue-mobile', { y: 1880, h: 420, w: 900 }), 620)),
    (n, t) => S(n, t, withShot('Chiffre 3', 'Ce qui reste *à encaisser*, dont le retard', crop('dashboard-mobile', { y: 1250, h: 700, w: 900 }), 600)),
    (n, t) => S(n, t, withShot('Chiffre 4', 'Tes *dépenses*, par catégorie', crop('expenses-mobile', { y: 1000, h: 960, w: 820 }), 560)),
    (n, t) => S(n, t, withShot('Chiffre 5', 'Ce que tu as *gardé*', crop('revenue-mobile', { y: 750, h: 700, w: 900 }), 580)),
    (n, t) => S(n, t, ctaSlide('Les 5 chiffres, *calculés pour toi*', 'Page Revenus · gratuite'), { swipe: false }),
  ],
  'K2-paye-plus-vite': [
    (n, t) => S(n, t, cover('Être *payé plus vite* en 2027 : 5 réflexes', 'Sans être lourd avec tes clients.')),
    (n, t) => S(n, t, text('Réflexe 1', 'Une *échéance* écrite sur chaque facture', 'Sans date limite, « je te paie bientôt » n’a pas de fin.', '1')),
    (n, t) => S(n, t, text('Réflexe 2', 'Envoie-la *le jour même*, là où ton client répond', 'WhatsApp, e-mail ou lien : il l’ouvre sur son téléphone.', '2')),
    (n, t) => S(n, t, withShot('Réflexe 3', 'Un bouton *Payer* sur la facture', phone('pay-mobile', { w: 560, y: 180, h: 1080 }), 600)),
    (n, t) => S(n, t, withShot('Réflexe 4', 'Des relances à *J+1, J+7, J+15*, automatiques', crop('reminders-mobile', { y: 190, h: 640, w: 900 }), 640)),
    (n, t) => S(n, t, withShot('Réflexe 5', 'Un point sur ton *reste à encaisser* chaque semaine', crop('dashboard-mobile', { y: 850, h: 900, w: 860 }), 580)),
    (n, t) => S(n, t, ctaSlide('Les réflexes 3, 4 et 5 sont *automatiques*', 'Essai Pro 7 jours · sans carte'), { swipe: false }),
  ],
  'K3-facture-france': [
    (n, t) => S(n, t, cover('Facture en France : *5 mentions* souvent oubliées', 'Enregistre ce post 📌 Une mention manquante peut coûter 15 € d’amende par omission.')),
    ...[
      ['La *date de la prestation*', 'En plus de la date d’émission : la date de la vente ou de la prestation.'],
      ['Le *SIREN* de ton client pro', 'Une des 4 nouvelles mentions de la réforme de la facture électronique.'],
      ['La *nature* de l’opération', 'Livraison de biens, prestation de services, ou les deux : autre nouvelle mention de la réforme.'],
      ['Pénalités de retard et *indemnité de 40 €*', 'Le taux des pénalités (au moins 3 fois le taux d’intérêt légal) et, pour un client pro, l’indemnité forfaitaire de 40 €.'],
      ['« TVA non applicable, *art. 293 B du CGI* »', 'Obligatoire si tu es en franchise en base de TVA, comme beaucoup de micro-entrepreneurs.'],
    ].map(([title, body], i) => (n, t) => S(n, t, text(`Mention ${i + 1}`, title, body, String(i + 1)) + sources('service-public.fr (Entreprendre), economie.gouv.fr. Vérifie ta situation avec ton comptable.'))),
    (n, t) => S(n, t, withShot('Sans compte', 'Le générateur gratuit les ajoute *pour toi*', desk('generator-desktop', { w: 940, y: 0, h: 1500 }), 560)),
    (n, t) => S(n, t, ctaSlide('Le guide complet est *gratuit*', 'margokit.com/fr/guides', 'Lien en bio'), { swipe: false }),
  ],
  'K4-facture-canada': [
    (n, t) => S(n, t, cover('Facture au Canada : *3 paliers*, selon le montant', 'Ce que ta facture doit indiquer pour que ton client récupère la TPS/TVH (et la TVQ au Québec).')),
    (n, t) => S(n, t, text('Moins de 100 $', 'Le *minimum*', '✔ Ton nom ou nom commercial\n✔ La date de la facture\n✔ Le montant total') + sources('Règlement DORS/91-45, art. 3 (Justice Canada).')),
    (n, t) => S(n, t, text('De 100 $ à 499 $', 'Ajoute ton *n° de TPS/TVH*', '✔ Ton numéro d’inscription TPS/TVH\n✔ Le montant de la taxe (ou « taxe incluse » avec le taux)\n✔ Les articles taxables, si la facture en mélange') + sources('Règlement DORS/91-45, art. 3 (Justice Canada).')),
    (n, t) => S(n, t, text('500 $ et plus', 'Ajoute *ton client* et les conditions', '✔ Le nom de ton client\n✔ Les conditions de paiement\n✔ Une description claire de chaque article') + sources('Règlement DORS/91-45, art. 3 (Justice Canada).')),
    (n, t) => S(n, t, text('Piège', 'Le palier se calcule *taxes comprises*', '450 $ + 13 % de TVH = 508,50 $ : c’est le palier de 500 $ et plus qui s’applique. Le plus simple : toujours tout indiquer.') + sources('Revenu Québec, Préparer les factures. Fais valider ta situation par un comptable.')),
    (n, t) => S(n, t, ctaSlide('Une facture canadienne, *gratuite et sans compte*', 'margokit.com/fr/guides', 'TPS/TVH 5 %, 13 % ou 15 % · lien en bio'), { swipe: false }),
  ],
  'K5-avant-apres': [
    (n, t) => S(n, t, cover('Avant / après *Margokit*', 'Le même mois de travail, deux façons de le gérer.')),
    ...[
      ['Faire une facture', 'Copier l’ancienne sur Word, changer le numéro, *espérer* qu’il est bon', 'Client, lignes, émettre : numéro *continu* et mentions de ton pays', 'editor-mobile', { y: 200, h: 1500 }],
      ['Se faire payer', 'Envoyer un RIB, attendre, *relancer* sur WhatsApp', 'Bouton *Payer* sur la facture, relances J+1, J+7, J+15', 'pay-mobile', { y: 180, h: 1000 }],
      ['Savoir ce que tu gardes', 'Un tableur, une calculette et *une estimation*', 'Facturé − coûts − dépenses, *calculé* mois par mois', 'revenue-mobile', { y: 750, h: 700 }],
    ].map(([k, before, after, img, c]) => (n, t) => S(n, t, `<div style="position:absolute;left:70px;right:70px;top:200px"><div class="pill" style="font-size:30px;padding:12px 26px">${esc(k)}</div>
      <div class="box" style="margin-top:36px;padding:30px 34px;border:2px solid #7F1D1D"><div style="color:#FCA5A5;font-weight:800;font-size:28px;letter-spacing:.06em">AVANT</div><p style="font-size:40px;color:#E2E8F0;margin-top:10px">${em(before)}</p></div>
      <div class="box" style="margin-top:22px;padding:30px 34px;border:2px solid ${BRAND.lime}"><div style="color:${BRAND.lime};font-weight:800;font-size:28px;letter-spacing:.06em">AVEC MARGOKIT</div><p style="font-size:40px;color:#fff;margin-top:10px">${em(after)}</p></div></div>
      ${at(830, crop(img, { ...c, h: 731, w: 640 }))}`)),
    (n, t) => S(n, t, ctaSlide('Un seul outil. *Sache ce que tu gardes.*', 'Crée ton compte gratuit'), { swipe: false }),
  ],
};

// ---------------------------------------------------------------------------
// Posts 1080 × 1350
// ---------------------------------------------------------------------------
const head = (kicker, title, sub, top = 190, size = 84) => `<div style="position:absolute;left:70px;right:70px;top:${top}px">${kicker ? `<div class="pill" style="font-size:28px;padding:10px 24px;margin-bottom:30px">${esc(kicker)}</div>` : ''}<h2 style="font-size:${size}px">${em(title)}</h2>${sub ? `<p class="muted" style="font-size:36px;margin-top:22px">${em(sub)}</p>` : ''}</div>`;
const offerCards = (size = 1) => `<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px">${[
  ['Europe · Amérique du Nord', '79 $', '63,20 $'],
  ['Afrique · autres pays', '49 $', '39,20 $'],
]
  .map(([r, a, b]) => `<div class="box" style="padding:${40 * size}px 30px;text-align:center;border:3px solid ${BRAND.lime}"><div class="muted" style="font-size:${28 * size}px;font-weight:700">${r}</div><div style="font-size:${40 * size}px;color:#64748B;text-decoration:line-through;margin-top:14px;font-weight:700">${a}</div><div class="k" style="font-size:${100 * size}px;color:${BRAND.lime}">${b}</div><div class="muted" style="font-size:${28 * size}px">la première année</div></div>`)
  .join('')}</div>`;

const POSTS = {
  'N1-lancement': `${brand(70, 64)}<div style="position:absolute;left:70px;width:560px;top:200px"><div class="tag" style="font-size:26px;padding:10px 22px">28 déc. → 24 janv.</div><h1 style="font-size:84px;margin-top:30px">2027 commence par tes <em>vrais chiffres</em>.</h1><p class="muted" style="font-size:34px;margin-top:30px">${esc('Combien as-tu facturé en 2026 ? Facile. Combien t’en reste-t-il ? Là, c’est autre chose.')}</p></div><div style="position:absolute;right:60px;top:240px">${phone('dashboard-mobile', { w: 360, y: 0, h: 2350 })}</div>${foot()}`,
  'N2-formule': `${brand(70, 64)}${head('La seule formule qui compte', 'Ce que tu *gardes*, pas ce que tu factures.', '', 190, 80)}<div style="position:absolute;left:70px;right:70px;top:560px" class="formula"><div><span>Facturé</span><span>41 302 €</span></div><div><span class="muted">− coût de ce que tu vends</span><span class="muted">6 800 €</span></div><div><span class="muted">− dépenses</span><span class="muted">7 511 €</span></div><div class="total"><span>= ce que tu gardes</span><span>26 991 €</span></div></div><p class="muted" style="position:absolute;left:70px;right:70px;top:1080px;font-size:28px">Exemple : compte de démonstration « Studio Léa Martin ». Margokit fait ce calcul pour toi, mois par mois. Gratuit.</p>${foot()}`,
  'N3-paypal': `${brand(70, 64)}${head('Nouveau', 'Ton client *paie depuis la facture*.', 'Carte ou compte PayPal. La facture passe « payée » toute seule.', 180, 80)}${at(640, phone('pay-mobile', { w: 560, y: 160, h: 1180 }))}`,
  'N4-generateur': `${brand(70, 64)}${head('Gratuit · sans compte', 'Une facture propre, *en 1 minute*.', 'Les mentions de ton pays sont déjà dedans. Rien n’est enregistré.', 180, 84)}${at(640, desk('generator-desktop', { w: 960, y: 0, h: 1520 }))}`,
  'N5-marge': `${brand(70, 64)}${head('Ta marge, ligne par ligne', '3 330 € de marge. *Ton client ne la voit pas.*', 'Ajoute ton coût de revient : la marge s’affiche, jamais sur la facture.', 180, 80)}${at(700, crop('margin-mobile', { y: 170, h: 470, w: 940 }))}<p class="muted" style="position:absolute;left:70px;right:70px;top:1130px;font-size:26px">Exemple : compte de démonstration « Studio Léa Martin ».</p>${foot()}`,
  'N6-parrainage': `${brand(70, 64)}${head('Nouveau · parrainage', 'Invite un ami. *Un mois de Pro* pour vous deux.', '', 200, 88)}<div style="position:absolute;left:70px;right:70px;top:620px;display:grid;grid-template-columns:1fr 1fr;gap:26px">${[['Toi', '+1 mois de Pro'], ['Ton ami', '+1 mois de Pro']].map(([w, g]) => `<div class="box" style="padding:50px 30px;text-align:center;border:3px solid ${BRAND.lime}"><div class="muted" style="font-size:36px;font-weight:700">${w}</div><div class="k" style="font-size:64px;color:${BRAND.lime};margin-top:12px">${g}</div></div>`).join('')}</div><p style="position:absolute;left:70px;right:70px;top:960px;font-size:36px;color:#CBD5E1">Ton lien est dans l’app. Le mois est offert dès que ton ami émet sa première facture.</p>${foot()}`,
  'N7-offre': `${brand(70, 64)}${head('Fin de campagne', '*−20 %* sur Margokit Pro annuel', `Code ${OFFER.code} · jusqu’au dimanche 24 janvier, 23 h 59 (Paris)`, 180, 92)}<div style="position:absolute;left:70px;right:70px;top:640px">${offerCards()}<p class="muted" style="font-size:30px;margin-top:40px">Documents illimités, paiement en ligne, relances, marge et bénéfice. L’essai de 7 jours reste gratuit, sans carte.</p></div>${foot()}`,
  'N9-bonne-annee': `${brand(70, 64)}<div style="position:absolute;left:70px;right:70px;top:300px;text-align:center"><div class="k" style="font-size:240px;color:${BRAND.lime};line-height:1">2027</div><h1 style="font-size:84px;margin-top:40px">Bonne année ✨</h1><p style="font-size:40px;color:#CBD5E1;margin-top:40px">Des clients qui paient à l’heure, des devis acceptés du premier coup, et une année où tu sais exactement ce que tu gardes.</p><p class="muted" style="font-size:30px;margin-top:50px">L’équipe VIT GLOBAL</p></div>`,
  'N10-relances': `${brand(70, 64)}${head('Relances automatiques (Pro)', 'Relancer, c’est gênant. *Ne le fais plus toi-même.*', 'J+1, J+7, J+15 : poli, à ton nom. Ça s’arrête dès que c’est payé.', 180, 78)}${at(720, crop('reminders-mobile', { y: 190, h: 640, w: 940 }))}${foot()}`,
  'N11-product-hunt': `${brand(70, 64)}<div style="position:absolute;left:70px;right:70px;top:260px"><div class="tag" style="font-size:28px;padding:10px 24px">12 janvier 2027</div><h1 style="font-size:104px;margin-top:36px">Margokit est sur <em>Product Hunt</em> aujourd’hui 🚀</h1><p style="font-size:40px;color:#CBD5E1;margin-top:40px">Si Margokit t’aide, un vote ou un commentaire (en français, c’est très bien aussi) compte énormément pour nous.</p><div class="pill" style="font-size:40px;padding:22px 40px;margin-top:60px">Lien en bio</div></div>${foot('margokit.com')}`,
  'N13-dernier-jour': `${brand(70, 64)}${head('Dernier jour ⏳', `*${OFFER.code}* s’arrête ce soir à 23 h 59`, '−20 % sur Margokit Pro annuel (heure de Paris).', 180, 88)}<div style="position:absolute;left:70px;right:70px;top:640px">${offerCards()}<p style="font-size:34px;color:#CBD5E1;margin-top:44px">Merci d’avoir suivi la campagne. Commence 2027 en sachant ce que tu gardes. 💚</p></div>${foot()}`,
};

// ---------------------------------------------------------------------------
// Stories 1080 × 1920 (zone sûre : 250 px en haut et en bas)
// ---------------------------------------------------------------------------
const STORIES = {
  'ST1-ton-chiffre': `${brand(70, 170, 44)}<div style="position:absolute;left:70px;right:70px;top:360px"><h1 style="font-size:100px">Tu sais ce que tu as <em>vraiment gardé</em> en 2026 ?</h1><p class="muted" style="font-size:40px;margin-top:30px">(ajoute le sticker sondage ici : « Oui, au centime » / « Pas vraiment »)</p></div>${at(1000, crop('revenue-mobile', { y: 750, h: 700, w: 900 }))}`,
  'ST2-bouton-payer': `${brand(70, 170, 44)}<div style="position:absolute;left:70px;right:70px;top:340px"><h1 style="font-size:110px">Ton client paie <em>en 2 clics</em>.</h1></div>${at(700, phone('pay-mobile', { w: 640, y: 160, h: 1500 }))}`,
  'ST3-pays': `${brand(70, 170, 44)}<div style="position:absolute;left:70px;right:70px;top:340px"><h1 style="font-size:100px">Ton pays est <em>dedans</em> ?</h1><p class="muted" style="font-size:40px;margin-top:24px">Mentions, TVA et identifiants de 16 pays.</p><div style="display:flex;flex-wrap:wrap;gap:18px;margin-top:60px">${['🇫🇷 France', '🇧🇪 Belgique', '🇨🇭 Suisse', '🇱🇺 Luxembourg', '🇨🇦 Canada', '🇲🇦 Maroc', '🇹🇳 Tunisie', '🇩🇿 Algérie', '🇸🇳 Sénégal', '🇨🇮 Côte d’Ivoire', '🇬🇧 Royaume-Uni', '🇺🇸 États-Unis', '🇩🇪 Allemagne', '🇪🇸 Espagne', '🇮🇹 Italie', '🇳🇱 Pays-Bas'].map((c) => `<span class="box" style="font-size:40px;font-weight:700;padding:18px 28px">${c}</span>`).join('')}</div></div><div style="position:absolute;left:0;right:0;bottom:300px;text-align:center"><div class="pill" style="font-size:44px;padding:24px 44px">Générateur gratuit ⬆️</div></div>`,
  'ST4-compte-a-rebours': `${brand(70, 170, 44)}<div style="position:absolute;left:70px;right:70px;top:360px;text-align:center"><div class="tag" style="font-size:32px;padding:12px 28px">Fin dimanche 24 janv. · 23 h 59</div><h1 style="font-size:140px;margin-top:40px"><em>−20 %</em></h1><h2 style="font-size:70px;margin-top:10px">sur Margokit Pro annuel</h2><div class="box" style="margin:60px auto 0;padding:30px;font-family:'Plus Jakarta Sans';font-weight:800;font-size:76px;letter-spacing:.08em;border:3px dashed ${BRAND.lime};width:720px">${OFFER.code}</div><p class="muted" style="font-size:36px;margin-top:40px">(ajoute le sticker compte à rebours ici)</p></div><div style="position:absolute;left:70px;right:70px;bottom:300px">${offerCards(0.8)}</div>`,
  'N11-product-hunt': `${brand(70, 170, 44)}<div style="position:absolute;left:70px;right:70px;top:460px;text-align:center"><div class="k" style="font-size:180px">🚀</div><h1 style="font-size:104px;margin-top:30px">On est sur <em>Product Hunt</em> aujourd’hui</h1><p style="font-size:44px;color:#CBD5E1;margin-top:40px">Un vote ou un commentaire nous aide énormément.</p><p class="muted" style="font-size:36px;margin-top:40px">(ajoute le sticker lien ici)</p></div>`,
};

const BANNER = `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:space-between;padding:0 90px">
  <div style="display:flex;align-items:center;gap:30px">${LOGO_SVG(110)}<div><div class="k" style="font-size:62px">2027 commence par tes <em>vrais chiffres</em>.</div><div class="muted" style="font-size:28px;margin-top:8px">Margokit · factures, paiement en ligne, relances, marge · un produit VIT GLOBAL</div></div></div>
  <div class="pill" style="font-size:30px;padding:16px 30px">margokit.com</div></div>`;

// ---------------------------------------------------------------------------
const browser = await chromium.launch();
async function render(html, w, h, file) {
  mkdirSync(dirname(file), { recursive: true });
  const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await p.setContent(page({ w, h, body: html, css: CSS, bg: BRAND.ink }), { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: file });
  await p.close();
}
async function toPdf(files, w, h, out) {
  const p = await browser.newPage();
  await p.setContent(`<html><head><style>@page{size:${w}px ${h}px;margin:0}body{margin:0}img{display:block;width:${w}px;height:${h}px;page-break-after:always}</style></head><body>${files.map((f) => `<img src="data:image/png;base64,${readFileSync(f).toString('base64')}">`).join('')}</body></html>`);
  await p.pdf({ path: out, width: `${w}px`, height: `${h}px`, printBackground: true });
  await p.close();
}
const ONLY = process.argv.find((a) => a.startsWith('--only='))?.slice(7);
const want = (name) => !ONLY || name.includes(ONLY);
for (const [name, slides] of Object.entries(CAROUSELS)) {
  if (!want(name)) continue;
  const files = [];
  for (const [i, s] of slides.entries()) {
    const f = join(OUT, 'carrousels', name, `${String(i + 1).padStart(2, '0')}.png`);
    await render(s(i + 1, slides.length), 1080, 1350, f);
    files.push(f);
  }
  await toPdf(files, 1080, 1350, join(OUT, 'carrousels', `${name}.pdf`));
  console.log(`✓ carrousel ${name} (${slides.length} + PDF)`);
}
for (const [name, html] of Object.entries(POSTS)) if (want(name)) await render(html, 1080, 1350, join(OUT, 'posts', `${name}.png`));
console.log('✓ posts');
for (const [name, html] of Object.entries(STORIES)) if (want(name)) await render(html, 1080, 1920, join(OUT, 'stories', `${name}.png`));
console.log('✓ stories');
if (want('banniere')) await render(BANNER, 1584, 396, join(OUT, 'banniere-linkedin-1584x396.png'));
await browser.close();
