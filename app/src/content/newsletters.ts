/**
 * Ready-made mailings for the admin Newsletter page (texts from marketing/campagne-2027/04-emails.md).
 * `path` is relative to the site; the page adds the origin. Recipients have an account, so each
 * button opens the page the email talks about. Body format: see newsletterBodyHtml (lib/email.ts).
 */
export type NewsletterPreset = {
  key: string;
  label: string;
  lang: 'fr' | 'en' | 'ar';
  /** Planned sending day (Paris time, 10:00) */
  date: string;
  subject: string;
  preview: string;
  body: string;
  button: { label: string; path: string };
  note?: string;
};

const utm = (content: string) => `utm_source=email&utm_medium=email&utm_campaign=vrais-chiffres-2027&utm_content=${content}`;

export const NEWSLETTER_PRESETS: NewsletterPreset[] = [
  {
    key: 'E1-bilan',
    label: 'E1 · Ton bilan 2026 en 10 minutes',
    lang: 'fr',
    date: '2026-12-30',
    subject: 'Combien as-tu vraiment gardé en 2026 ?',
    preview: '5 chiffres, 10 minutes, avant ton rendez-vous comptable.',
    body: `Bonjour,

Fin d’année : le moment où l’on regarde ses chiffres. Le chiffre d’affaires, tu le connais sûrement. Mais ce qu’il t’est vraiment resté, une fois tes coûts et tes dépenses payés ?

Voici les 5 chiffres à sortir avant ton rendez-vous comptable :

- **Ce que tu as facturé** en 2026 ;
- **Ce que tu as vraiment encaissé** ;
- **Ce qui reste à encaisser**, dont la part en retard ;
- **Tes dépenses**, par catégorie ;
- **Ce que tu as gardé** : facturé − coût de ce que tu as vendu − dépenses.

Dans Margokit, la page **Revenus** affiche les cinq, mois par mois. Elle est gratuite. Si tu n’as pas tout saisi cette année, tu peux ajouter tes dépenses en quelques minutes depuis la page Dépenses.`,
    button: { label: 'Voir mes vrais chiffres', path: `/fr/app/revenue?${utm('E1-bilan')}` },
  },
  {
    key: 'E2-paye-plus-vite',
    label: 'E2 · Être payé plus vite en 2027',
    lang: 'fr',
    date: '2027-01-07',
    subject: 'Ton client peut maintenant payer depuis la facture',
    preview: 'Bouton PayPal sur la facture, relances automatiques.',
    body: `Bonjour,

Bonne année ! Première résolution utile : arrêter d’attendre ses paiements.

Deux nouveautés de Margokit Pro t’y aident :

- **Le paiement en ligne** : ton client ouvre la facture que tu lui as envoyée (WhatsApp, e-mail ou lien) et clique sur **Payer avec PayPal**, par carte ou avec son compte PayPal. L’argent arrive sur ton PayPal, la facture passe « payée » toute seule et tu reçois un e-mail.
- **Les relances automatiques** : un e-mail poli, à ton nom, à J+1, J+7 et J+15 après l’échéance, avec le bouton pour payer. Elles s’arrêtent dès que la facture est payée.

Pour activer le paiement : **Paramètres → Paiement**, puis ton adresse PayPal. C’est tout.

Tu n’as pas encore Pro ? L’essai dure 7 jours, sans carte bancaire, en un clic depuis ton compte.`,
    button: { label: 'Activer le paiement en ligne', path: `/fr/app/settings?tab=payment&${utm('E2-paye-plus-vite')}` },
  },
  {
    key: 'E3-ton-pays',
    label: 'E3 · La bonne facture, dans ton pays',
    lang: 'fr',
    date: '2027-01-14',
    subject: 'Les mentions de ton pays, déjà dans ta facture',
    preview: 'France, Canada, Maroc, Sénégal… et un générateur sans compte.',
    body: `Bonjour,

Une facture à qui il manque une mention, c’est au mieux un client qui la renvoie, au pire une amende. Les règles changent d’un pays à l’autre : SIREN et pénalités de retard en France, numéro de TPS/TVH au Canada, ICE au Maroc, NINEA au Sénégal…

Margokit connaît les règles de 16 pays. Tu choisis le tien une fois ; tes identifiants sont vérifiés et les mentions s’ajoutent toutes seules.

Pour dépanner un ami (ou toi-même) : le **générateur gratuit** fait une facture PDF en une minute, sans compte, et n’enregistre rien.

Nos guides gratuits, avec les sources officielles :

- [Facture en France : les mentions obligatoires](https://margokit.com/fr/guides/facture-france-mentions-obligatoires?${utm('E3-ton-pays')})
- [Facture au Canada : TPS/TVH et les 3 paliers selon le montant](https://margokit.com/fr/guides/facture-canada-tps-tvh?${utm('E3-ton-pays')})
- [Facture au Maroc : les mentions de l’article 145 du CGI](https://margokit.com/fr/guides/facture-maroc-mentions-obligatoires?${utm('E3-ton-pays')})

Petite nouvelle : le 12 janvier, Margokit a été lancé sur Product Hunt. Merci à celles et ceux qui nous ont soutenus.`,
    button: { label: 'Faire une facture gratuite', path: `/fr/invoice-generator?${utm('E3-ton-pays')}` },
    note: 'Retire la dernière phrase (Product Hunt) si le lancement n’a pas eu lieu le 12 janvier.',
  },
  {
    key: 'E4-offre',
    label: 'E4 · −20 % sur l’annuel jusqu’à dimanche',
    lang: 'fr',
    date: '2027-01-18',
    subject: '−20 % sur Margokit Pro annuel (jusqu’à dimanche)',
    preview: 'Code BONNEANNEE, valable jusqu’au 24 janvier à 23 h 59.',
    body: `Bonjour,

Pour finir notre campagne de début d’année, nous offrons **−20 % sur l’abonnement annuel Margokit Pro** avec le code **BONNEANNEE**, jusqu’au **dimanche 24 janvier 2027 à 23 h 59 (heure de Paris)**.

Selon ton pays :

- Europe et Amérique du Nord : **79 $ → 63,20 $** la première année ;
- Afrique et autres pays : **49 $ → 39,20 $** la première année.

Le prix affiché sur le site correspond à ton pays ; saisis le code au moment de payer.

Ce que Pro débloque : documents illimités, sans filigrane, paiement en ligne sur tes factures, relances automatiques, factures récurrentes, et ta marge sur chaque facture.

Pas encore sûr ? L’essai de 7 jours reste gratuit, sans carte.`,
    button: { label: 'Profiter de −20 %', path: `/fr/activate?${utm('E4-offre')}` },
    note: 'N’envoie pas de relance « dernière chance » le 24 : le post « Dernier jour » sur les réseaux suffit.',
  },
];
