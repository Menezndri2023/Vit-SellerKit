/**
 * Calendrier de publication — campagne « 2027 commence par tes vrais chiffres » (28 déc 2026 → 24 janv 2027).
 * Source unique : node marketing/campagne-2027/build.mjs génère 03-calendrier.md, calendrier.csv et le dossier d'export.
 * Heures : heure de Paris (au Maroc, une heure de moins). Comptes VIT GLOBAL.
 */

export const SITE = 'https://margokit.com/fr';
export const CAMPAIGN = 'vrais-chiffres-2027';
export const link = (net, content, path = '') => {
  // The #anchor must come after the query string, or the UTM tags are lost
  const [p, hash] = path.split('#');
  return `${SITE}${p}${p.includes('?') ? '&' : '?'}utm_source=${net}&utm_medium=${net === 'email' ? 'email' : 'social'}&utm_campaign=${CAMPAIGN}&utm_content=${content}${hash ? `#${hash}` : ''}`;
};

export const TAGS = {
  ig: '#facture #freelance #autoentrepreneur #microentreprise #independant #bilan2026 #devis #petiteentreprise #margokit',
  tiktok: '#facture #freelance #entrepreneur #bilan #argent #astuce #business #margokit',
  fb: '#facture #freelance #entrepreneur #bilan2026',
  li: '#facturation #freelance #TPE #independants #entrepreneuriat',
};

/** Offre de fin de campagne (semaine 4) : code Gumroad à créer, voir 05-avant-de-lancer.md. */
export const OFFER = { code: 'BONNEANNEE', pct: 20, until: 'dimanche 24 janvier, 23 h 59 (heure de Paris)' };

/**
 * Légendes par contenu. ig = Instagram / Facebook / TikTok (tutoiement) · li = LinkedIn (vouvoiement).
 * `path` : page du site visée par le lien (par défaut l'accueil).
 */
export const CAPTIONS = {
  // ---------------------------------------------------------------- Semaine 1 — Ton bilan 2026
  'N1-lancement': {
    ig: `2027 commence par tes vrais chiffres. 📊\n\nCombien as-tu facturé en 2026 ? Facile.\nCombien t’en reste-t-il, une fois tes coûts et tes dépenses payés ? Beaucoup moins facile.\n\nPendant 4 semaines, on t’aide à répondre, puis à mieux facturer et à être payé plus vite en 2027.\n\nMargokit, par VIT GLOBAL. Sache ce que tu gardes.\n\n👉 Lien en bio.`,
    li: `Une question simple pour commencer 2027 : combien avez-vous réellement gardé en 2026 ?\n\nLe chiffre d’affaires, chacun le connaît. Ce qui reste une fois les coûts et les dépenses payés, beaucoup moins.\n\nPendant quatre semaines, VIT GLOBAL partage ici une méthode simple pour faire ce bilan, puis pour mieux facturer et être payé plus vite en 2027, avec Margokit.\n\nSache ce que tu gardes.`,
  },
  'K1-bilan-5-chiffres': {
    ig: `Ton bilan 2026 en 5 chiffres, avant d’appeler ton comptable 🗂️\n\n📌 Enregistre ce post et fais-le ce week-end.\n\nLe 5e est celui que presque personne ne connaît : ce que tu as vraiment gardé.\n\nMargokit les calcule pour toi (page Revenus, gratuite). Lien en bio.`,
    li: `Cinq chiffres pour faire le bilan de 2026 avant votre rendez-vous comptable :\n\n1. Le total facturé\n2. Le total réellement encaissé\n3. Ce qui reste à encaisser, dont la part en retard\n4. Vos dépenses, par catégorie\n5. Ce que vous avez gardé : facturé − coûts − dépenses\n\nLa page Revenus de Margokit affiche les cinq, mois par mois. Elle est gratuite.`,
  },
  'N2-formule': {
    ig: `La seule formule qui compte en 2027 👇\n\nFacturé − coûts − dépenses = ce que tu gardes.\n\nTon chiffre d’affaires te flatte. Ce chiffre-là te dit la vérité.\n\nMargokit le calcule tout seul, mois par mois. Gratuit. Lien en bio.`,
    li: `Chiffre d’affaires ≠ revenu.\n\nFacturé − coût de ce que vous avez vendu − dépenses = ce que vous gardez.\n\nC’est ce chiffre que Margokit affiche, mois par mois, sur sa page Revenus.`,
  },
  'N9-bonne-annee': {
    ig: `Bonne année 2027 ✨\n\nOn te souhaite des clients qui paient à l’heure, des devis acceptés du premier coup et une année où tu sais exactement ce que tu gardes.\n\nL’équipe VIT GLOBAL.`,
    li: `Toute l’équipe VIT GLOBAL vous souhaite une très belle année 2027.\n\nQue vos clients paient à l’heure, et que vos chiffres soient clairs.`,
  },
  'N8-question': {
    ig: `Question du jour 👇\n\nTu sais combien tu as VRAIMENT gardé en 2026 ?\n\nA · Oui, au centime près\nB · À peu près\nC · Aucune idée 😅\nD · Je préfère ne pas savoir\n\nRéponds en commentaire. Ceux qui répondent C : notre page Revenus est faite pour vous (lien en bio).`,
  },
  'ST1-ton-chiffre': { ig: `Ton chiffre 2026 ? Sondage en story : « Je connais ce que j’ai gardé » / « Pas vraiment ». Lien : page d’accueil.` },
  'V1-vrai-benefice': {
    ig: `Ton vrai bénéfice 2026 en 30 secondes ⏱️\n\nFacturé, coûts, dépenses : Margokit fait le calcul. Gratuit, lien en bio.`,
  },
  'E1-bilan': { ig: `E-mail 1 — « Ton bilan 2026 en 10 minutes » (texte complet dans 04-emails.md).`, path: '/app/revenue' },
  'F1-fondateur': {
    li: `Margokit ne s’appelait pas Margokit.

Au départ, c’était « SellerKit » : des tableaux Google Sheets pour aider les vendeurs en ligne à suivre leurs commandes, leurs stocks et leur rentabilité. Puis un calculateur de marge gratuit.

Ce que 2026 m’a appris, c’est l’ampleur de la demande. Des indépendants, des vendeurs, des petites entreprises cherchent un outil simple pour faire un devis, une facture propre et savoir où ils en sont. Pas un logiciel de comptabilité : un outil qu’on ouvre sur son téléphone entre deux clients.

Alors nous avons construit une vraie application. Et quand il a fallu la renommer (les domaines « SellerKit » étaient tous pris), j’ai choisi un nom autour de ce qui manque le plus : la marge. Ce qu’on garde vraiment.

C’est pour cela que Margokit ne s’arrête pas à la facture : la page Revenus et la marge sur chaque facture répondent à une seule question, combien vous reste-t-il vraiment ?

Et vous, connaissez-vous votre vrai chiffre de 2026 ?

N’DRI N’GUESSAN Manasse
Fondateur et CEO, VIT GLOBAL TECHNOLOGIES GROUP`,
  },

  // ---------------------------------------------------------------- Semaine 2 — Payé plus vite
  'N3-paypal': {
    ig: `Nouveau 💳 Ton client paie depuis la facture.\n\nTu envoies le lien (WhatsApp, e-mail). Il ouvre la facture sur son téléphone, clique sur « Payer avec PayPal » : carte ou compte PayPal.\n\nL’argent arrive sur ton PayPal, la facture passe « payée » toute seule, tu reçois un e-mail.\n\nEssai Pro 7 jours sans carte : lien en bio.`,
    li: `Nouveauté Margokit : le paiement en ligne depuis la facture.\n\nVotre client ouvre la facture partagée, règle par carte ou avec son compte PayPal ; l’argent va directement sur votre compte PayPal. La facture est marquée payée automatiquement et vous êtes prévenu par e-mail.\n\nDisponible avec Margokit Pro (essai de 7 jours, sans carte).`,
  },
  'K2-paye-plus-vite': {
    ig: `5 réflexes pour être payé plus vite en 2027 💸\n\nLequel tu appliques déjà ? Dis-le en commentaire 👇\n\nLes réflexes 3 et 4 sont automatiques avec Margokit Pro. Essai 7 jours sans carte, lien en bio.`,
    li: `Cinq réflexes pour réduire vos délais de paiement en 2027 :\n\n1. Une échéance écrite sur chaque facture\n2. La facture envoyée le jour même, sur le canal où le client répond\n3. Un bouton de paiement directement sur la facture\n4. Des relances programmées à J+1, J+7 et J+15\n5. Un point chaque semaine sur le reste à encaisser\n\nMargokit automatise les réflexes 3, 4 et 5.`,
  },
  'N10-relances': {
    ig: `Relancer un client, c’est gênant. Alors ne le fais plus toi-même 😌\n\nJ+1, J+7, J+15 : un e-mail poli, à ton nom, avec le lien de la facture et le bouton pour payer. Ça s’arrête dès qu’elle est payée.\n\nMargokit Pro, essai 7 jours sans carte. Lien en bio.`,
    li: `Relancer un client est souvent la partie la plus inconfortable du métier. Margokit Pro envoie des relances par e-mail à J+1, J+7 et J+15 après l’échéance, au nom de votre entreprise, avec le lien de paiement. Elles s’arrêtent dès que la facture est payée.`,
  },
  'N12-question-delai': {
    ig: `Sondage 👇 En moyenne, tes clients te paient…\n\nA · Avant l’échéance 🙌\nB · Dans la semaine qui suit\nC · Après une relance\nD · Après plusieurs relances 😩\n\nRéponds en commentaire.`,
  },
  'ST2-bouton-payer': { ig: `Story : capture du bouton « Payer avec PayPal » sur téléphone. Texte : « Ton client paie en 2 clics. » Lien : page d’accueil.` },
  'V2-client-paie': { ig: `Ton client paie depuis la facture, en 2 clics 📲\n\nLien → facture → « Payer avec PayPal » → payée ✓. Lien en bio.` },
  'V3-relances': { ig: `Laisse Margokit relancer à ta place 😌 J+1, J+7, J+15. Lien en bio.` },
  'E2-paye-plus-vite': { ig: `E-mail 2 — « Être payé plus vite en 2027 » (04-emails.md).`, path: '/app/settings?tab=payment' },
  'F2-fondateur': {
    li: `Un exemple que beaucoup d’indépendants reconnaîtront.

Une graphiste livre un projet le 5 du mois. Facture envoyée le jour même, à 30 jours. Le 5 du mois suivant, rien. Elle n’ose pas relancer : c’est un bon client, elle ne veut pas paraître insistante. Elle attend encore deux semaines, puis écrit un message gêné. Le paiement arrive au bout de 60 jours.

Le problème n’est pas seulement l’argent qui arrive tard. C’est le temps passé à surveiller, la gêne de relancer, et les décisions qu’on repousse en attendant.

Deux choses changent tout, et elles sont désormais dans Margokit Pro :
• un bouton « Payer » directement sur la facture : le client paie par carte ou PayPal en un clic, et la facture passe « payée » toute seule ;
• des relances automatiques et polies, à J+1, J+7 et J+15, envoyées à votre nom. Personne n’a à se sentir insistant.

Quel est le plus long retard de paiement que vous ayez connu ?

N’DRI N’GUESSAN Manasse
Fondateur et CEO, VIT GLOBAL TECHNOLOGIES GROUP`,
  },

  // ---------------------------------------------------------------- Semaine 3 — La bonne facture, dans ton pays
  'N4-generateur': {
    ig: `Une facture propre, sans créer de compte ✍️\n\nLe générateur gratuit de Margokit connaît les mentions de ton pays (France, Canada, Maroc, Sénégal, Côte d’Ivoire…). Tu remplis, tu télécharges le PDF. Rien n’est enregistré.\n\n👉 Lien en bio.`,
    li: `Besoin d’une seule facture, sans créer de compte ? Le générateur gratuit de Margokit prépare un PDF avec les mentions de votre pays, en français, anglais ou espagnol. Rien n’est enregistré.`,
    path: '/invoice-generator',
  },
  'K3-facture-france': {
    ig: `Facture en France : ce qu’on oublie le plus souvent 🇫🇷\n\n📌 Enregistre ce post.\n\nSources : service-public.gouv.fr (Entreprendre) et economie.gouv.fr. Vérifie ta situation avec ton comptable.\n\nLe générateur gratuit ajoute ces mentions pour toi : lien en bio.`,
    li: `Facturation en France : les mentions que nous voyons le plus souvent oubliées.\n\n• La date de la prestation, en plus de la date de facture\n• Le SIREN du client professionnel (nouvelle mention de la réforme)\n• La nature de l’opération : biens, services ou les deux\n• Le taux des pénalités de retard et l’indemnité forfaitaire de 40 €\n• « TVA non applicable, art. 293 B du CGI » en franchise en base\n\nUne mention manquante peut coûter 15 € d’amende par omission. Le guide complet est gratuit sur margokit.com.`,
    path: '/guides/facture-france-mentions-obligatoires',
  },
  'K4-facture-canada': {
    ig: `Facture au Canada et au Québec : ce que la loi demande selon le montant 🇨🇦\n\nMoins de 100 $, de 100 à 499 $, 500 $ et plus : 3 paliers, taxes comprises. Glisse 👉\n\nSource : règlement fédéral sur les CTI (DORS/91-45, art. 3) et Revenu Québec. Fais valider ta situation par un comptable.\n\nGuide complet et générateur gratuit : lien en bio.`,
    li: `Facturation au Canada : les informations obligatoires dépendent du montant, taxes comprises (moins de 100 $, 100 à 499 $, 500 $ et plus). C’est ce qui permet à votre client de récupérer la TPS/TVH, et la TVQ au Québec.\n\nNotre guide gratuit reprend les trois paliers, avec les sources officielles.`,
    path: '/guides/facture-canada-tps-tvh',
  },
  'N11-product-hunt': {
    ig: `Aujourd’hui, Margokit part à la conquête du monde anglophone 🚀\n\nOn est sur Product Hunt. Dis-nous franchement ce que tu en penses, en anglais ou en français : chaque avis nous aide à l’améliorer.\n\n👉 [lien Product Hunt du jour, à coller le 12 janvier]`,
    li: `Margokit est lancé aujourd’hui sur Product Hunt, la vitrine internationale des nouveaux produits.\n\nVotre avis nous intéresse : ce qui vous plaît, ce qui vous manque. Chaque commentaire nous aide à l’améliorer.\n\n[lien Product Hunt du jour, à coller le 12 janvier]`,
  },
  'ST3-pays': { ig: `Story : « Ton pays est dedans ? » + liste des 16 pays. Lien : générateur gratuit.`, path: '/invoice-generator' },
  'V4-facture-sans-compte': { ig: `Une facture conforme en 1 minute, sans compte 🧾 Lien en bio.`, path: '/invoice-generator' },
  'E3-ton-pays': { ig: `E-mail 3 — « La bonne facture, dans ton pays » (04-emails.md).`, path: '/invoice-generator' },
  'F3-fondateur': {
    li: `Aujourd’hui, Margokit est sur Product Hunt.

Pour une équipe comme la nôtre, c’est un test grandeur nature : une communauté internationale qui découvre chaque jour de nouveaux produits va regarder notre travail, et le juger sans complaisance.

Ce que nous y présentons : une application pour fixer le bon prix, facturer vite, se faire payer et savoir ce qu’on garde. Les règles de facturation de 16 pays, une interface en français, en anglais et en arabe, des documents en français, en anglais et en espagnol, et un plan gratuit.

Un choix dont je suis fier : nous ne proposons pas notre générateur de factures gratuit pour la Belgique. Depuis le 1er janvier 2026, les factures entre entreprises y passent par le réseau Peppol, et un simple PDF aurait induit nos utilisateurs en erreur. Nous préférons dire « pas encore » plutôt que promettre ce que l’outil ne fait pas.

Venez nous dire ce que vous en pensez : une question, une critique, une idée. Nous répondons à tout le monde aujourd’hui.

👉 [lien Product Hunt du jour, à coller le 12 janvier]

Merci.

N’DRI N’GUESSAN Manasse
Fondateur et CEO, VIT GLOBAL TECHNOLOGIES GROUP`,
  },

  // ---------------------------------------------------------------- Semaine 4 — Ta marge sur chaque facture + offre
  'N5-marge': {
    ig: `900 € facturés. Combien tu gardes ? 🤔\n\nAjoute ton coût de revient sur la ligne : Margokit calcule ta marge en direct. Elle n’apparaît jamais sur la facture, ton client ne la voit pas.\n\nLien en bio.`,
    li: `Sur chaque ligne de facture, Margokit permet d’indiquer un coût de revient : sous-traitance, matière, impression, licence. La marge s’affiche pendant la saisie, et ne figure jamais sur le document envoyé au client.\n\nVous savez ce que chaque facture vous rapporte, avant de l’envoyer.`,
  },
  'K5-avant-apres': {
    ig: `Avant / après Margokit 👀\n\nWord + Excel + WhatsApp + calculette… ou un seul outil qui facture, encaisse, relance et te dit ce que tu gardes.\n\nLien en bio.`,
    li: `Avant : un modèle Word, un tableur pour le suivi, des relances WhatsApp et une calculette pour savoir ce qui reste.\nAprès : un seul outil qui facture, encaisse en ligne, relance et calcule ce que vous gardez.\n\nC’est ce que nous construisons avec Margokit.`,
  },
  'N6-parrainage': {
    ig: `Nouveau 🎁 Invite un ami : un mois de Pro offert pour vous deux.\n\nTon lien est dans l’app (Abonnement). Dès que ton ami émet sa première facture, vous recevez chacun un mois de Margokit Pro.\n\nTague l’indépendant qui facture encore sur Word 👇`,
    li: `Nouveauté Margokit : le parrainage. Chaque utilisateur dispose d’un lien personnel ; quand une personne invitée émet sa première facture, chacun reçoit un mois de Margokit Pro.`,
  },
  'N7-offre': {
    ig: `−20 % sur Margokit Pro annuel 🎉\n\nCode BONNEANNEE, jusqu’au dimanche 24 janvier à 23 h 59 (heure de Paris).\n\n• Europe et Amérique du Nord : 79 $ → 63,20 $ l’année\n• Afrique et autres pays : 49 $ → 39,20 $ l’année\n\nDocuments illimités, paiement en ligne, relances, marge et bénéfice.\nPas sûr ? L’essai de 7 jours reste gratuit et sans carte.\n\n👉 Lien en bio.`,
    li: `Fin de campagne : −20 % sur l’abonnement annuel Margokit Pro avec le code BONNEANNEE, jusqu’au dimanche 24 janvier 2027 à 23 h 59 (heure de Paris).\n\n79 $ → 63,20 $ par an en Europe et en Amérique du Nord ; 49 $ → 39,20 $ dans les autres régions. L’essai gratuit de 7 jours, sans carte, reste disponible.`,
    path: '#pricing',
  },
  'ST4-compte-a-rebours': { ig: `Story compte à rebours : « −20 % sur l’annuel, code BONNEANNEE, fin dimanche 23 h 59 ». Lien : tarifs.`, path: '#pricing' },
  'N13-dernier-jour': {
    ig: `Dernier jour ⏳\n\nLe code BONNEANNEE (−20 % sur Pro annuel) s’arrête ce soir à 23 h 59, heure de Paris.\n\nMerci d’avoir suivi la campagne. On espère que tu commences 2027 en sachant ce que tu gardes. 💚\n\nLien en bio.`,
    li: `Dernier jour pour l’offre de lancement 2027 : −20 % sur Margokit Pro annuel avec le code BONNEANNEE, jusqu’à ce soir 23 h 59 (heure de Paris).\n\nMerci à toutes celles et ceux qui ont suivi cette campagne.`,
    path: '#pricing',
  },
  'V5-marge': { ig: `Ta marge, ligne par ligne, avant d’envoyer la facture 💡 Lien en bio.` },
  'V6-offre': { ig: `−20 % sur l’annuel, code BONNEANNEE, jusqu’à dimanche 23 h 59 ⏳ Lien en bio.`, path: '#pricing' },
  'E4-offre': { ig: `E-mail 4 — « −20 % sur l’annuel jusqu’à dimanche » (04-emails.md).`, path: '/activate' },
  'F4-fondateur': {
    li: `[Bilan de la campagne, rédigé avec Claude le 24 janvier à partir des vrais chiffres (visites, inscriptions, abonnés newsletter). Ne pas publier avant.]

Trame : ce que ces 4 semaines nous ont appris · un ou deux vrais chiffres · un merci · la suite.

N’DRI N’GUESSAN Manasse
Fondateur et CEO, VIT GLOBAL TECHNOLOGIES GROUP`,
  },
};

/**
 * [date, heure, réseau, contenu, format]
 * Réseaux : ig, fb, li, tiktok, story, email. Formats : image, carrousel, document (PDF LinkedIn),
 * story, video (à filmer, script dans 02-scripts-videos.md), email, texte.
 */
export const SCHEDULE = [
  // S1 — Ton bilan 2026
  ['2026-12-28', '09:00', 'li', 'N1-lancement', 'image'],
  ['2026-12-28', '13:00', 'fb', 'N1-lancement', 'image'],
  ['2026-12-28', '19:30', 'ig', 'N1-lancement', 'image'],
  ['2026-12-29', '12:00', 'story', 'ST1-ton-chiffre', 'story'],
  ['2026-12-29', '19:30', 'ig', 'K1-bilan-5-chiffres', 'carrousel'],
  ['2026-12-29', '20:00', 'tiktok', 'V1-vrai-benefice', 'video'],
  ['2026-12-30', '09:00', 'li', 'K1-bilan-5-chiffres', 'document'],
  ['2026-12-30', '10:00', 'email', 'E1-bilan', 'email'],
  ['2026-12-30', '13:00', 'fb', 'K1-bilan-5-chiffres', 'carrousel'],
  ['2026-12-31', '19:30', 'ig', 'N2-formule', 'image'],
  ['2026-12-31', '13:00', 'fb', 'N2-formule', 'image'],
  ['2027-01-01', '11:00', 'ig', 'N9-bonne-annee', 'image'],
  ['2027-01-01', '11:00', 'fb', 'N9-bonne-annee', 'image'],
  ['2027-01-01', '11:00', 'li', 'N9-bonne-annee', 'image'],
  ['2027-01-02', '13:00', 'fb', 'N8-question', 'texte'],
  ['2027-01-02', '20:00', 'ig', 'V1-vrai-benefice', 'video'],
  ['2027-01-03', '09:00', 'li', 'F1-fondateur', 'texte'],

  // S2 — Payé plus vite en 2027
  ['2027-01-04', '09:00', 'li', 'N3-paypal', 'image'],
  ['2027-01-04', '13:00', 'fb', 'N3-paypal', 'image'],
  ['2027-01-04', '19:30', 'ig', 'N3-paypal', 'image'],
  ['2027-01-05', '12:00', 'story', 'ST2-bouton-payer', 'story'],
  ['2027-01-05', '20:00', 'tiktok', 'V2-client-paie', 'video'],
  ['2027-01-06', '09:00', 'li', 'K2-paye-plus-vite', 'document'],
  ['2027-01-06', '13:00', 'fb', 'K2-paye-plus-vite', 'carrousel'],
  ['2027-01-06', '19:30', 'ig', 'K2-paye-plus-vite', 'carrousel'],
  ['2027-01-07', '10:00', 'email', 'E2-paye-plus-vite', 'email'],
  ['2027-01-07', '09:00', 'li', 'F2-fondateur', 'texte'],
  ['2027-01-08', '19:30', 'ig', 'N10-relances', 'image'],
  ['2027-01-08', '13:00', 'fb', 'N10-relances', 'image'],
  ['2027-01-08', '20:00', 'tiktok', 'V3-relances', 'video'],
  ['2027-01-09', '13:00', 'fb', 'N12-question-delai', 'texte'],
  ['2027-01-09', '20:00', 'ig', 'V2-client-paie', 'video'],

  // S3 — La bonne facture, dans ton pays (Product Hunt le 12)
  ['2027-01-11', '09:00', 'li', 'N4-generateur', 'image'],
  ['2027-01-11', '13:00', 'fb', 'N4-generateur', 'image'],
  ['2027-01-11', '19:30', 'ig', 'N4-generateur', 'image'],
  ['2027-01-12', '09:30', 'li', 'F3-fondateur', 'texte'],
  ['2027-01-12', '10:00', 'li', 'N11-product-hunt', 'image'],
  ['2027-01-12', '10:00', 'fb', 'N11-product-hunt', 'image'],
  ['2027-01-12', '12:00', 'ig', 'N11-product-hunt', 'image'],
  ['2027-01-12', '12:30', 'story', 'N11-product-hunt', 'story'],
  ['2027-01-13', '09:00', 'li', 'K3-facture-france', 'document'],
  ['2027-01-13', '19:30', 'ig', 'K3-facture-france', 'carrousel'],
  ['2027-01-13', '20:00', 'tiktok', 'V4-facture-sans-compte', 'video'],
  ['2027-01-14', '10:00', 'email', 'E3-ton-pays', 'email'],
  ['2027-01-14', '12:00', 'story', 'ST3-pays', 'story'],
  ['2027-01-15', '09:00', 'li', 'K4-facture-canada', 'document'],
  ['2027-01-15', '13:00', 'fb', 'K4-facture-canada', 'carrousel'],
  ['2027-01-15', '19:30', 'ig', 'K4-facture-canada', 'carrousel'],
  ['2027-01-16', '20:00', 'ig', 'V4-facture-sans-compte', 'video'],

  // S4 — Ta marge sur chaque facture + offre BONNEANNEE (18 → 24)
  ['2027-01-18', '09:00', 'li', 'N7-offre', 'image'],
  ['2027-01-18', '13:00', 'fb', 'N7-offre', 'image'],
  ['2027-01-18', '19:30', 'ig', 'N7-offre', 'image'],
  ['2027-01-18', '10:00', 'email', 'E4-offre', 'email'],
  ['2027-01-19', '09:00', 'li', 'N5-marge', 'image'],
  ['2027-01-19', '19:30', 'ig', 'N5-marge', 'image'],
  ['2027-01-19', '20:00', 'tiktok', 'V5-marge', 'video'],
  ['2027-01-20', '09:00', 'li', 'K5-avant-apres', 'document'],
  ['2027-01-20', '13:00', 'fb', 'K5-avant-apres', 'carrousel'],
  ['2027-01-20', '19:30', 'ig', 'K5-avant-apres', 'carrousel'],
  ['2027-01-21', '12:00', 'story', 'ST4-compte-a-rebours', 'story'],
  ['2027-01-21', '19:30', 'ig', 'N6-parrainage', 'image'],
  ['2027-01-21', '13:00', 'fb', 'N6-parrainage', 'image'],
  ['2027-01-21', '09:00', 'li', 'N6-parrainage', 'image'],
  ['2027-01-22', '20:00', 'tiktok', 'V6-offre', 'video'],
  ['2027-01-23', '12:00', 'story', 'ST4-compte-a-rebours', 'story'],
  ['2027-01-23', '20:00', 'ig', 'V5-marge', 'video'],
  ['2027-01-24', '10:00', 'ig', 'N13-dernier-jour', 'image'],
  ['2027-01-24', '10:00', 'fb', 'N13-dernier-jour', 'image'],
  ['2027-01-24', '10:00', 'li', 'N13-dernier-jour', 'image'],
  ['2027-01-24', '18:00', 'story', 'ST4-compte-a-rebours', 'story'],
  ['2027-01-24', '18:30', 'li', 'F4-fondateur', 'texte'],
];
