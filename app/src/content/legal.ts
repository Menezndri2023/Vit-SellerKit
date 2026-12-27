/**
 * Terms of service and privacy policy (EN/FR).
 * Publisher details come from environment variables (the repository is public).
 * Have these texts reviewed by a legal professional before relying on them.
 */
export type LegalSection = { title: string; body: string[] };
export type LegalDoc = { title: string; updated: string; sections: LegalSection[] };

type Publisher = { entity: string; address: string; email: string; publisherEmail?: string };

export function publisher(): Publisher {
  return {
    entity: process.env.LEGAL_ENTITY || '[Legal name / Nom légal]',
    address: process.env.LEGAL_ADDRESS || '[Address / Adresse]',
    email: process.env.CONTACT_EMAIL || '[contact email]',
    // Publishing company's own address (VIT GLOBAL); CONTACT_EMAIL stays the Margokit support address
    publisherEmail: process.env.PUBLISHER_EMAIL?.trim() || undefined,
  };
}

/** Date the texts last changed (also the sitemap lastmod of the legal pages) */
export const UPDATED = '2026-11-22';
/** Privacy policy only (Meta pixel, ad-measurement consent). */
export const PRIVACY_UPDATED = '2026-12-27';

export function terms(lang: 'en' | 'fr', p: Publisher): LegalDoc {
  if (lang === 'fr') {
    return {
      title: 'Conditions générales d’utilisation',
      updated: UPDATED,
      sections: [
        { title: '1. Éditeur', body: [`Margokit est édité par ${p.entity}, ${p.address}.${p.publisherEmail ? ` Contact de l’éditeur : ${p.publisherEmail}.` : ''} Support Margokit : ${p.email}.`] },
        { title: '2. Service', body: ['Margokit propose un calculateur de bénéfice gratuit et un logiciel en ligne de création de devis, factures et avoirs (« Margokit Pro »).', 'Le calculateur fournit des estimations à partir des chiffres que tu saisis ; il ne constitue pas un conseil financier.'] },
        { title: '3. Compte', body: ['Tu es responsable de l’exactitude des informations saisies et de la confidentialité de ton mot de passe. Un compte est personnel.', 'Nous pouvons suspendre un compte en cas d’usage frauduleux, abusif ou illégal.'] },
        { title: '4. Plans et paiement', body: ['Le plan gratuit permet d’émettre 3 documents par mois, avec la mention « Made with Margokit ».', 'Les abonnements Pro sont vendus par Gumroad, qui agit comme revendeur (merchant of record) : le paiement, la facturation et les taxes de vente sont gérés par Gumroad selon ses propres conditions. Certains accès peuvent aussi être activés par un code remis après un paiement direct.', 'L’abonnement mensuel se renouvelle jusqu’à son annulation depuis ton reçu Gumroad ; l’accès reste actif jusqu’à la fin de la période payée.', 'Remboursement : 14 jours après l’achat, sur simple demande.'] },
        { title: '5. Tes documents et ta responsabilité', body: ['Tu restes seul responsable du contenu de tes devis et factures, de leur conformité aux règles de ton pays (mentions obligatoires, TVA, numérotation, facture électronique) et de leur conservation pendant la durée légale.', 'Margokit t’aide à inclure les mentions usuelles et effectue des contrôles, mais ne remplace pas un expert-comptable ou un conseil juridique. Les exports Factur-X/UBL et la transmission via une plateforme agréée, lorsqu’ils sont proposés, dépendent aussi de ces prestataires.'] },
        { title: '6. Disponibilité', body: ['Nous faisons notre possible pour que le service soit disponible et tes données sauvegardées, sans pouvoir garantir une disponibilité ininterrompue. Pense à télécharger régulièrement tes PDF et à exporter tes données.'] },
        { title: '7. Propriété intellectuelle', body: ['Le logiciel, la marque et les contenus de Margokit restent notre propriété. Tes données et tes documents restent les tiens.'] },
        { title: '8. Responsabilité', body: ['Dans les limites permises par la loi, notre responsabilité est limitée au montant payé pour le service au cours des 12 derniers mois.'] },
        { title: '9. Résiliation', body: ['Tu peux supprimer ton compte à tout moment depuis Paramètres, après avoir exporté tes données.'] },
        { title: '10. Droit applicable', body: ['Ces conditions sont régies par le droit du pays de l’éditeur, sans préjudice des droits impératifs dont tu bénéficies comme consommateur dans ton pays de résidence.'] },
      ],
    };
  }
  return {
    title: 'Terms of service',
    updated: UPDATED,
    sections: [
      { title: '1. Publisher', body: [`Margokit is published by ${p.entity}, ${p.address}.${p.publisherEmail ? ` Publisher contact: ${p.publisherEmail}.` : ''} Margokit support: ${p.email}.`] },
      { title: '2. Service', body: ['Margokit provides a free profit calculator and online software to create quotes, invoices and credit notes (“Margokit Pro”).', 'The calculator gives estimates based on the numbers you enter; it is not financial advice.'] },
      { title: '3. Account', body: ['You are responsible for the accuracy of the information you enter and for keeping your password secret. An account is personal.', 'We may suspend an account in case of fraudulent, abusive or illegal use.'] },
      { title: '4. Plans and payment', body: ['The free plan lets you issue 3 documents per month, with the “Made with Margokit” mention.', 'Pro subscriptions are sold by Gumroad, acting as merchant of record: payment, receipts and sales taxes are handled by Gumroad under its own terms. Some access may also be activated with a code delivered after a direct payment.', 'The monthly plan renews until you cancel it from your Gumroad receipt; access stays active until the end of the paid period.', 'Refunds: within 14 days of purchase, on request.'] },
      { title: '5. Your documents and your responsibility', body: ['You alone are responsible for the content of your quotes and invoices, their compliance with the rules of your country (mandatory mentions, VAT, numbering, e-invoicing) and for keeping them for the legal period.', 'Margokit helps you include the usual mentions and runs checks, but it does not replace an accountant or legal advice. Factur-X/UBL exports and transmission through an approved platform, when offered, also depend on those providers.'] },
      { title: '6. Availability', body: ['We do our best to keep the service available and your data backed up, but cannot guarantee uninterrupted availability. Download your PDFs and export your data regularly.'] },
      { title: '7. Intellectual property', body: ['The software, brand and content of Margokit remain ours. Your data and documents remain yours.'] },
      { title: '8. Liability', body: ['To the extent permitted by law, our liability is limited to the amount you paid for the service in the last 12 months.'] },
      { title: '9. Termination', body: ['You can delete your account at any time from Settings, after exporting your data.'] },
      { title: '10. Governing law', body: ['These terms are governed by the law of the publisher’s country, without prejudice to the mandatory consumer rights you have in your country of residence.'] },
    ],
  };
}

export function privacy(lang: 'en' | 'fr', p: Publisher): LegalDoc {
  if (lang === 'fr') {
    return {
      title: 'Politique de confidentialité',
      updated: PRIVACY_UPDATED,
      sections: [
        { title: '1. Responsable du traitement', body: [`${p.entity}, ${p.address}.${p.publisherEmail ? ` Contact de l’éditeur : ${p.publisherEmail}.` : ''} Pour tes données (accès, rectification, suppression…) : ${p.email}.`] },
        { title: '2. Données traitées', body: ['Compte : nom, e-mail, mot de passe (haché, jamais lisible), langue et fuseau horaire.', 'Contenu : informations de ton entreprise, clients, produits, devis, factures et paiements que tu saisis. Pour tes clients, tu agis comme responsable de traitement et Margokit comme sous-traitant.', 'Abonnement : informations d’achat transmises par Gumroad (e-mail, produit, montant, pays).', 'Technique : journaux de sécurité, adresse IP (limitation des abus), statistiques de visite anonymes (Vercel Analytics, sans cookie).', 'Mesure publicitaire, seulement si tu l’acceptes dans le bandeau : le pixel Meta enregistre les pages visitées et l’inscription (sans le contenu du formulaire) pour savoir si nos publicités Facebook et Instagram t’ont amené ici.', 'Le calculateur fonctionne dans ton navigateur : les chiffres saisis ne sont pas enregistrés. Le générateur de facture gratuit envoie tes saisies au serveur le temps de créer le PDF, sans les enregistrer ; tes coordonnées restent dans ton navigateur.', 'Avis : note, commentaire, nom, ville facultative et e-mail. Seuls la note, le commentaire, le prénom avec l’initiale du nom et la ville sont publiés, après relecture et avec ton accord. L’e-mail sert à confirmer l’avis et à vérifier un achat ; il n’est jamais publié. Tu peux demander la suppression d’un avis à tout moment.'] },
        { title: '3. Finalités et bases légales', body: ['Fournir le service (exécution du contrat) ; sécuriser le service et prévenir la fraude (intérêt légitime) ; gérer les abonnements (contrat) ; t’envoyer les e-mails liés au compte (contrat), quelques messages de prise en main dans les deux semaines qui suivent l’inscription (intérêt légitime, désinscription en un clic dans chaque e-mail) et, si tu t’inscris, la newsletter (consentement, désinscription à tout moment) ; mesurer l’efficacité de nos publicités (consentement donné dans le bandeau, retirable à tout moment via « Cookies » en bas de page).'] },
        { title: '4. Prestataires et transferts hors du Maroc', body: [
          'Margokit s’appuie sur des prestataires techniques liés par des engagements de protection des données (accords de traitement des données) :',
          'Vercel — hébergement du site et des serveurs (traitements exécutés à Paris, France ; société établie aux États-Unis) · MongoDB Atlas — base de données (Paris, France) · Resend — envoi des e-mails (États-Unis) · GitHub — sauvegardes chiffrées de la base, conservées 30 jours (États-Unis) · Google — connexion avec Google si tu la choisis, inscriptions à la newsletter (États-Unis) · Gumroad — paiement des abonnements, en tant que revendeur (États-Unis) · PayPal — paiement en ligne des factures, si le vendeur l’active : PayPal reçoit le montant, le numéro de facture, le nom et l’adresse PayPal du vendeur, et traite les données du payeur selon ses propres règles (Luxembourg) · Meta — mesure publicitaire, uniquement si tu l’acceptes dans le bandeau (Irlande et États-Unis).',
          'Ces transferts hors du Maroc reposent sur ton consentement exprès, recueilli avant ta première utilisation et enregistré avec sa date (loi 09-08, article 44), et sur les garanties contractuelles de ces prestataires. La France fait partie des pays reconnus par la CNDP comme offrant une protection suffisante.',
        ] },
        { title: '5. Durée de conservation', body: ['Tant que ton compte existe. À la suppression du compte, tes données sont effacées de la base active ; les sauvegardes chiffrées disparaissent au bout de 30 jours.', 'Sessions de connexion : expirées après 7 jours sans activité. Compteurs anti-abus : de quelques minutes à quelques heures. Ventes et paiements reçus via Gumroad : conservés pour la comptabilité de l’éditeur pendant la durée légale.', 'Tu dois conserver tes factures pendant la durée légale de ton pays : exporte-les avant de supprimer ton compte.'] },
        { title: '6. Tes droits', body: ['Accès, rectification, effacement, portabilité (export JSON dans Paramètres), opposition et limitation. Écris-nous à l’adresse ci-dessus.', 'Tu peux saisir l’autorité de protection des données de ton pays (par exemple la CNIL en France, la CNDP au Maroc).'] },
        { title: '7. Cookies', body: ['Les cookies nécessaires à la connexion (session sécurisée).', 'Le cookie publicitaire du pixel Meta (_fbp, 90 jours), déposé seulement si tu acceptes la mesure publicitaire dans le bandeau. Tu peux changer d’avis à tout moment avec le lien « Cookies » en bas de page.'] },
        { title: '8. Sécurité', body: ['Chiffrement des échanges (HTTPS), mots de passe hachés, liens de partage aléatoires révocables, clés de licence chiffrées, limitation des tentatives, contrôle d’accès sur chaque requête.'] },
        { title: '9. Si nous t’avons écrit sans que tu aies de compte', body: ['Nous écrivons parfois à des entreprises pour leur présenter Margokit. Nous utilisons alors leur nom, leur ville, leur site et l’adresse professionnelle qu’elles publient (site web, fiche Google), sur la base de notre intérêt légitime. Ces messages partent d’une boîte Gmail (Google, États-Unis).', 'Chaque message contient un lien pour ne plus être contacté : il prend effet tout de suite. Nous gardons alors seulement une empreinte de l’adresse, pour ne plus jamais lui écrire. Les autres données sont supprimées 12 mois après le dernier échange, ou plus tôt sur simple demande.'] },
      ],
    };
  }
  return {
    title: 'Privacy policy',
    updated: PRIVACY_UPDATED,
    sections: [
      { title: '1. Controller', body: [`${p.entity}, ${p.address}.${p.publisherEmail ? ` Publisher contact: ${p.publisherEmail}.` : ''} For your data (access, correction, deletion…): ${p.email}.`] },
      { title: '2. Data we process', body: ['Account: name, email, password (hashed, never readable), language and time zone.', 'Content: your business details, clients, products, quotes, invoices and payments you enter. For your clients’ data, you are the controller and Margokit acts as a processor.', 'Subscription: purchase information sent by Gumroad (email, product, amount, country).', 'Technical: security logs, IP address (abuse prevention), anonymous visit statistics (Vercel Analytics, cookieless).', 'Ad measurement, only if you accept it in the banner: the Meta pixel records the pages you visit and your sign-up (not the form contents) so we know whether our Facebook and Instagram ads brought you here.', 'The calculator runs in your browser: the numbers you type are not stored. The free invoice generator sends what you type to the server only to create the PDF, without storing it; your own details stay in your browser.', 'Reviews: rating, comment, name, optional city and email. Only the rating, comment, first name with last-name initial and city are published, after moderation and with your consent. The email is used to confirm the review and check a purchase; it is never published. You can ask for a review to be removed at any time.'] },
      { title: '3. Purposes and legal bases', body: ['Providing the service (contract); securing it and preventing fraud (legitimate interest); managing subscriptions (contract); sending account emails (contract), a few getting-started messages in the two weeks after sign-up (legitimate interest, one-click unsubscribe in each email) and, if you sign up, the newsletter (consent, unsubscribe anytime); measuring how well our ads work (consent given in the banner, withdrawable anytime via “Cookies” in the footer).'] },
      { title: '4. Providers and transfers outside Morocco', body: [
        'Margokit relies on technical providers bound by data protection commitments (data processing agreements):',
        'Vercel — website and server hosting (processing runs in Paris, France; company based in the United States) · MongoDB Atlas — database (Paris, France) · Resend — email delivery (United States) · GitHub — encrypted database backups, kept 30 days (United States) · Google — Sign in with Google if you use it, newsletter sign-ups (United States) · Gumroad — subscription payments, as merchant of record (United States) · PayPal — online payment of invoices, when the seller turns it on: PayPal receives the amount, the invoice number, the seller’s name and PayPal email, and handles the payer’s data under its own policy (Luxembourg) · Meta — ad measurement, only if you accept it in the banner (Ireland and United States).',
        'These transfers outside Morocco rely on your express consent, collected before your first use and recorded with its date (Moroccan law 09-08, article 44), and on these providers’ contractual safeguards. France is among the countries recognised by the CNDP as providing adequate protection.',
      ] },
      { title: '5. Retention', body: ['As long as your account exists. When you delete your account, your data is erased from the live database; encrypted backups disappear after 30 days.', 'Sign-in sessions: expire after 7 days without activity. Anti-abuse counters: from a few minutes to a few hours. Sales and payments received through Gumroad: kept for the publisher’s accounting for the legal period.', 'You must keep your invoices for the legal period of your country: export them before deleting your account.'] },
      { title: '6. Your rights', body: ['Access, rectification, erasure, portability (JSON export in Settings), objection and restriction. Write to us at the address above.', 'You can lodge a complaint with your data protection authority (for example the CNIL in France, the CNDP in Morocco).'] },
      { title: '7. Cookies', body: ['The cookies required to keep you signed in (secure session).', 'The Meta pixel advertising cookie (_fbp, 90 days), set only if you accept ad measurement in the banner. You can change your mind anytime with the “Cookies” link in the footer.'] },
      { title: '8. Security', body: ['Encrypted connections (HTTPS), hashed passwords, random revocable share links, encrypted license keys, rate limiting, access control on every request.'] },
      { title: '9. If we wrote to you and you have no account', body: ['We sometimes write to businesses to introduce Margokit. We then use their name, city, website and the business address they publish (website, Google listing), based on our legitimate interest. These messages are sent from a Gmail mailbox (Google, United States).', 'Every message has a link to stop being contacted, effective immediately. We then keep only a fingerprint of the address, so that we never write to it again. Other data is deleted 12 months after the last exchange, or sooner on request.'] },
    ],
  };
}
