/**
 * Editorial guides (SEO). Written in French and English only: Arabic URLs point to the French
 * version rather than showing an unreviewed translation. Regulatory content quotes its source;
 * numbers in examples are checked against the calculator (guides.test.ts).
 */
export type GuideLang = 'fr' | 'en';
export type Block = { h2: string; p?: string[]; list?: string[] };
export type GuideText = { slug: string; title: string; description: string; intro: string; blocks: Block[]; sources?: { label: string; url: string }[]; cta: { label: string; href: string } };
export type Guide = { id: string; updated: string; text: Record<GuideLang, GuideText> };

/** Worked example of the margin guide (MAD, cash on delivery). Checked by guides.test.ts. */
export const MARGIN_EXAMPLE = { price: 250, productCost: 90, packaging: 5, shipping: 35, returnCost: 15, adCostPerOrder: 40, returnRate: 0.25, platformPct: 0, platformFixed: 0, paymentPct: 0, adBudget: 0 };
export const MARGIN_EXAMPLE_RESULTS = { naiveProfit: 80, profit: 48.33, margin: 19.3, breakEvenPrice: 201.67, maxAdCost: 76.25, breakEvenRoas: 3.28 };

export const GUIDES: Guide[] = [
  {
    id: 'morocco-invoice',
    updated: '2026-11-22',
    text: {
      fr: {
        slug: 'facture-maroc-mentions-obligatoires',
        title: 'Facture au Maroc : les mentions obligatoires (article 145 du CGI)',
        description: 'Ce qu’une facture doit contenir au Maroc selon l’article 145 du Code général des impôts : identité, IF, taxe professionnelle, ICE du client, TVA, paiement, numérotation continue.',
        intro: 'Au Maroc, le contenu des factures est fixé par l’article 145 du Code général des impôts (CGI). Voici ce que dit le texte, et comment l’appliquer sans rien oublier.',
        blocks: [
          { h2: 'Qui est concerné', p: ['Les contribuables qui vendent à des acheteurs ou clients doivent leur délivrer des factures ou mémoires. L’article 145-XI exclut de ces dispositions les personnes physiques relevant du régime de l’auto-entrepreneur ou de la contribution professionnelle unique (CPU).'] },
          {
            h2: 'Les mentions obligatoires (article 145-III)',
            p: ['En plus des indications habituelles d’ordre commercial, la facture doit mentionner :'],
            list: [
              '1° l’identité du vendeur ;',
              '2° le numéro d’identification fiscale (IF) attribué par le service local des impôts, ainsi que le numéro d’article d’imposition à la taxe professionnelle ;',
              '3° la date de l’opération ;',
              '4° les nom, prénoms ou raison sociale et adresse des acheteurs ou clients, et leur identifiant commun de l’entreprise (ICE) ;',
              '5° les prix, quantités et nature des marchandises vendues, des travaux exécutés ou des services rendus ;',
              '6° de manière distincte, le montant de la TVA réclamée en sus du prix ou comprise dans le prix — pour les opérations exonérées ou en régime suspensif (articles 91, 92 et 94), la mention de la taxe est remplacée par l’indication de l’exonération ou du régime ;',
              '7° les références et le mode de paiement se rapportant à la facture ;',
              '8° tous autres renseignements prescrits par les dispositions légales.',
            ],
          },
          { h2: 'Une numérotation continue', p: ['Les factures doivent être pré-numérotées et tirées d’une série continue, ou éditées par un système informatique selon une série continue : pas de trou, pas de doublon, pas de numéro réutilisé.'] },
          { h2: 'Ventes aux particuliers', p: ['Pour la vente de produits ou de marchandises à des particuliers, le ticket de caisse peut tenir lieu de facture. Il doit indiquer au moins la date, l’identification du vendeur, la désignation du produit, la quantité et le prix, avec la TVA le cas échéant.'] },
          {
            h2: 'Comment Margokit t’aide',
            list: [
              'Champs dédiés pour ton ICE (15 chiffres, vérifiés), ton IF, ton RC, ta taxe professionnelle et ta CNSS, enregistrés une fois et repris sur chaque facture.',
              'Avant l’émission : ton ICE et celui de ton client professionnel sont exigés ; un avertissement te signale un IF ou une taxe professionnelle manquants.',
              'Numéro attribué à l’émission depuis un compteur continu, puis facture verrouillée : une erreur se corrige par un avoir.',
              'TVA calculée par taux et affichée à part, mention d’exonération sur les lignes exonérées, montants en dirhams.',
              'Ton RIB et tes liens de paiement apparaissent sur la facture pour indiquer le mode de paiement.',
            ],
          },
          { h2: 'À vérifier de ton côté', p: ['Ce guide reprend l’article 145-III tel que publié par la DGI dans l’édition 2023 du CGI. Les lois de finances modifient régulièrement le code : vérifie l’édition en vigueur sur le site de la DGI et fais valider ta situation par ton comptable. Margokit t’aide à bien facturer mais ne remplace pas un conseil fiscal.'] },
        ],
        sources: [{ label: 'Direction générale des impôts — Code général des impôts', url: 'https://www.tax.gov.ma' }],
        cta: { label: 'Créer une facture marocaine gratuitement', href: '/invoice-generator?country=MA' },
      },
      en: {
        slug: 'morocco-invoice-requirements',
        title: 'Invoicing in Morocco: mandatory invoice details (tax code, article 145)',
        description: 'What an invoice must show in Morocco under article 145 of the General Tax Code: seller identity, tax ID, business tax number, client ICE, VAT, payment, sequential numbering.',
        intro: 'In Morocco, what an invoice must contain is set by article 145 of the General Tax Code (CGI). Here is what the text says, and how to apply it without missing anything.',
        blocks: [
          { h2: 'Who it applies to', p: ['Taxpayers selling to buyers or clients must issue them invoices. Article 145-XI excludes individuals under the auto-entrepreneur regime or the single professional contribution (CPU) regime.'] },
          {
            h2: 'Mandatory details (article 145-III)',
            p: ['On top of the usual commercial information, the invoice must show:'],
            list: [
              '1° the seller’s identity;',
              '2° the tax identification number (IF) given by the local tax office, and the business tax (taxe professionnelle) registration number;',
              '3° the date of the transaction;',
              '4° the buyer’s name or company name, address and common company identifier (ICE);',
              '5° prices, quantities and nature of the goods sold, work performed or services provided;',
              '6° separately, the VAT amount charged on top of or included in the price — for exempt or suspended operations (articles 91, 92 and 94), the exemption or regime is stated instead;',
              '7° the payment references and method for the invoice;',
              '8° any other information required by law.',
            ],
          },
          { h2: 'Sequential numbering', p: ['Invoices must be pre-numbered from a continuous series, or issued by a computer system following a continuous series: no gaps, no duplicates, no reused numbers.'] },
          { h2: 'Sales to individuals', p: ['When selling products to individuals, a till receipt can replace the invoice. It must show at least the date, the seller, the product, the quantity and the price, with VAT where applicable.'] },
          {
            h2: 'How Margokit helps',
            list: [
              'Dedicated fields for your ICE (15 digits, checked), tax ID (IF), trade register (RC), business tax number and CNSS, saved once and printed on every invoice.',
              'Before issuing: your ICE and your business client’s ICE are required; a warning tells you when the IF or business tax number is missing.',
              'The number is assigned at issue from a continuous counter, then the invoice is locked: mistakes are fixed with a credit note.',
              'VAT computed per rate and shown separately, exemption mention on exempt lines, amounts in dirhams.',
              'Your bank details and payment links are printed on the invoice to state the payment method.',
            ],
          },
          { h2: 'What to check yourself', p: ['This guide follows article 145-III as published by the tax administration (DGI) in the 2023 edition of the tax code. Finance laws change the code regularly: check the current edition on the DGI website and have your situation reviewed by your accountant. Margokit helps you invoice correctly but is not tax advice.'] },
        ],
        sources: [{ label: 'Direction générale des impôts — General Tax Code (French)', url: 'https://www.tax.gov.ma' }],
        cta: { label: 'Create a Moroccan invoice for free', href: '/invoice-generator?country=MA' },
      },
    },
  },
  {
    id: 'profit-margin',
    updated: '2026-11-22',
    text: {
      fr: {
        slug: 'calculer-marge-benefice-vente',
        title: 'Calculer sa marge et son vrai bénéfice sur chaque vente',
        description: 'La méthode pour connaître ton bénéfice réel par commande : coût du produit, livraison, publicité et colis refusés inclus, avec un exemple chiffré et le ROAS minimum.',
        intro: 'Vendre 250 dirhams un produit qui en coûte 90 ne veut pas dire gagner 160 dirhams. Livraison, publicité et colis refusés mangent une grande partie de l’écart. Voici comment calculer ce que tu gardes vraiment.',
        blocks: [
          { h2: 'Chiffre d’affaires, marge, bénéfice', p: ['Le chiffre d’affaires, c’est ce que paie le client. Le bénéfice, c’est ce qui reste une fois tous les coûts de la vente payés. La marge nette, c’est ce bénéfice divisé par le prix de vente : une marge de 20 % signifie que tu gardes 20 dirhams sur 100 encaissés.'] },
          {
            h2: 'Tous les coûts d’une commande',
            list: [
              'le coût du produit (achat ou fabrication) ;',
              'l’emballage ;',
              'la livraison, payée pour chaque colis expédié ;',
              'les frais de plateforme et de paiement, souvent un pourcentage du prix ;',
              'la publicité ramenée à une commande (budget publicitaire ÷ nombre de commandes) ;',
              'les colis refusés ou retournés : tu as payé l’envoi, parfois le retour, et tu n’encaisses rien.',
            ],
          },
          { h2: 'Le piège des colis refusés', p: ['Avec la livraison contre remboursement, une partie des colis revient. Si 1 colis sur 4 est refusé, il faut expédier 4 colis pour en livrer 3 : la livraison et la publicité de chaque colis perdu sont à payer par les ventes réussies. C’est la principale différence entre le bénéfice « sur le papier » et le vrai bénéfice.'] },
          {
            h2: 'Exemple chiffré',
            p: ['Prix 250 DH, produit 90 DH, emballage 5 DH, livraison 35 DH, frais de retour 15 DH, publicité 40 DH par commande, 25 % de colis refusés, sans frais de plateforme.'],
            list: [
              'Calcul naïf : 250 − 90 − 5 − 35 − 40 = 80 DH par vente (32 %).',
              'Vrai bénéfice par commande livrée, colis refusés inclus : 48,33 DH, soit une marge de 19,3 %.',
              'Prix minimum pour ne pas perdre d’argent : 201,67 DH.',
              'Coût publicitaire maximum par commande avant de perdre de l’argent : 76,25 DH, soit un ROAS minimum de 3,28 (prix ÷ coût publicitaire).',
            ],
          },
          { h2: 'Ce qu’il faut retenir', p: ['Suis ton taux de colis refusés et ton coût publicitaire par commande : ce sont les deux chiffres qui font le plus varier ta marge. En dessous de 20 % de marge, la moindre hausse du coût de la publicité ou des retours fait passer une vente en perte.'] },
        ],
        cta: { label: 'Calculer mon vrai bénéfice', href: '/calculator' },
      },
      en: {
        slug: 'calculate-profit-margin-per-sale',
        title: 'How to calculate your real profit margin on every sale',
        description: 'The method to know your real profit per order: product cost, shipping, ads and refused parcels included, with a worked example and the minimum ROAS.',
        intro: 'Selling a product for 250 dirhams that costs 90 doesn’t mean you earn 160. Shipping, ads and refused parcels eat a large part of the gap. Here is how to calculate what you really keep.',
        blocks: [
          { h2: 'Revenue, margin, profit', p: ['Revenue is what the client pays. Profit is what is left once every cost of the sale is paid. Net margin is that profit divided by the selling price: a 20% margin means you keep 20 for every 100 collected.'] },
          {
            h2: 'Every cost of an order',
            list: ['the product cost (purchase or production);', 'packaging;', 'shipping, paid for every parcel sent;', 'platform and payment fees, often a percentage of the price;', 'advertising per order (ad budget ÷ number of orders);', 'refused or returned parcels: you paid to send them, sometimes to bring them back, and collected nothing.'],
          },
          { h2: 'The refused-parcel trap', p: ['With cash on delivery, some parcels come back. If 1 parcel in 4 is refused, you ship 4 parcels to deliver 3: shipping and ads of every lost parcel are paid by the successful sales. That is the main difference between profit “on paper” and real profit.'] },
          {
            h2: 'Worked example',
            p: ['Price 250 MAD, product 90 MAD, packaging 5 MAD, shipping 35 MAD, return fee 15 MAD, ads 40 MAD per order, 25% refused parcels, no platform fees.'],
            list: ['Naive calculation: 250 − 90 − 5 − 35 − 40 = 80 MAD per sale (32%).', 'Real profit per delivered order, refused parcels included: 48.33 MAD, a 19.3% margin.', 'Minimum price to avoid losing money: 201.67 MAD.', 'Maximum ad cost per order before losing money: 76.25 MAD, i.e. a minimum ROAS of 3.28 (price ÷ ad cost).'],
          },
          { h2: 'Key takeaways', p: ['Track your refused-parcel rate and your ad cost per order: they move your margin the most. Below a 20% margin, the slightest rise in ad costs or returns turns a sale into a loss.'] },
        ],
        cta: { label: 'Calculate my real profit', href: '/calculator' },
      },
    },
  },
  {
    id: 'freelance-quote',
    updated: '2026-11-22',
    text: {
      fr: {
        slug: 'faire-un-devis-freelance',
        title: 'Faire un devis professionnel en freelance (et le transformer en facture)',
        description: 'Ce qu’un bon devis de freelance doit contenir, comment présenter les lignes et les conditions, puis passer du devis accepté à la facture sans ressaisie.',
        intro: 'Un devis clair rassure le client, évite les malentendus sur le prix et accélère la signature. Voici ce qu’il doit contenir et comment le transformer en facture une fois accepté.',
        blocks: [
          {
            h2: 'Ce que doit contenir un devis',
            list: [
              'ton identité et tes coordonnées professionnelles, avec tes identifiants (ICE, SIREN, n° de TVA… selon ton pays) ;',
              'l’identité et l’adresse du client ;',
              'un numéro et une date ;',
              'la description précise de chaque prestation, la quantité (heures, jours, forfait) et le prix unitaire ;',
              'le total hors taxes, la TVA et le total toutes taxes comprises ;',
              'la date de validité de l’offre ;',
              'les conditions : délai de réalisation, acompte éventuel, conditions et délai de paiement.',
            ],
          },
          { h2: 'Bien découper les lignes', p: ['Une ligne par livrable plutôt qu’un forfait unique : le client voit ce qu’il paie, et il peut retirer une option sans tout renégocier. Indique ce qui n’est pas inclus (révisions supplémentaires, frais de déplacement) pour éviter les discussions plus tard.'] },
          { h2: 'Prévoir un acompte', p: ['Pour un projet long, demande un acompte au démarrage (30 % est courant). Facture-le avec une facture d’acompte : le solde sera facturé à la livraison, en déduisant l’acompte déjà payé.'] },
          { h2: 'Du devis accepté à la facture', p: ['Dans Margokit, un devis accepté se transforme en facture en un clic : client, lignes, prix et TVA sont repris, la facture reçoit le numéro suivant de ta série à l’émission. Le devis passe au statut « accepté » et tu gardes l’historique.'] },
          { h2: 'Envoyer et suivre', p: ['Partage le devis par lien, e-mail ou WhatsApp, avec le PDF. Après l’émission de la facture, tu suis les paiements, les retards et, avec Pro, les relances automatiques.'] },
        ],
        cta: { label: 'Faire mon premier devis gratuitement', href: '/signup' },
      },
      en: {
        slug: 'how-to-write-a-freelance-quote',
        title: 'How to write a professional freelance quote (and turn it into an invoice)',
        description: 'What a good freelance quote must contain, how to present lines and terms, then turn an accepted quote into an invoice without retyping.',
        intro: 'A clear quote reassures the client, avoids price misunderstandings and gets signed faster. Here is what it must contain and how to turn it into an invoice once accepted.',
        blocks: [
          {
            h2: 'What a quote must contain',
            list: ['your identity and business details, with your identifiers (ICE, SIREN, VAT number… depending on your country);', 'the client’s identity and address;', 'a number and a date;', 'a precise description of each service, the quantity (hours, days, fixed fee) and unit price;', 'the total before tax, the VAT and the total including tax;', 'how long the offer is valid;', 'terms: delivery time, possible deposit, payment terms.'],
          },
          { h2: 'Split the lines well', p: ['One line per deliverable rather than one lump sum: the client sees what they pay for and can drop an option without renegotiating everything. State what is not included (extra revisions, travel costs) to avoid discussions later.'] },
          { h2: 'Ask for a deposit', p: ['For a long project, ask for a deposit at the start (30% is common). Invoice it with a deposit invoice: the balance is invoiced on delivery, minus the deposit already paid.'] },
          { h2: 'From accepted quote to invoice', p: ['In Margokit, an accepted quote becomes an invoice in one click: client, lines, prices and VAT are copied, and the invoice gets the next number of your series when issued. The quote is marked “accepted” and you keep the history.'] },
          { h2: 'Send and follow up', p: ['Share the quote by link, email or WhatsApp, with the PDF. Once the invoice is issued, you track payments, late invoices and, with Pro, automatic reminders.'] },
        ],
        cta: { label: 'Write my first quote for free', href: '/signup' },
      },
    },
  },
  {
    id: 'france-invoice',
    updated: '2026-12-06',
    text: {
      fr: {
        slug: 'facture-france-mentions-obligatoires',
        title: 'Facture en France : les mentions obligatoires en 2026 (avec les nouvelles)',
        description: 'Toutes les mentions obligatoires d’une facture en France : identité, SIREN, TVA, échéance, pénalités, indemnité de 40 €, franchise en base, et les 4 nouvelles mentions de la réforme.',
        intro: 'En France, une facture incomplète peut coûter cher : amende par mention manquante et TVA refusée à ton client. Voici la liste complète, à jour de la réforme de la facturation électronique.',
        blocks: [
          {
            h2: 'Les mentions de base',
            list: [
              'la date d’émission et un numéro unique, pris dans une série chronologique continue ;',
              'la date de la vente ou de la prestation ;',
              'ton identité : pour une entreprise individuelle, nom, prénom et la mention « Entrepreneur individuel » ou « EI », adresse et SIREN ; pour une société, raison sociale, forme juridique, capital, adresse du siège et SIREN ;',
              'l’identité de ton client (nom ou raison sociale, adresse) et son numéro de bon de commande s’il en a émis un ;',
              'ton numéro de TVA intracommunautaire et celui de ton client professionnel (sauf facture de 150 € HT ou moins) ;',
              'pour chaque ligne : désignation précise, quantité, prix unitaire HT et taux de TVA ;',
              'le total HT, la TVA et le total TTC, ainsi que les remises accordées ;',
              'la date d’échéance et les conditions d’escompte (« Escompte pour paiement anticipé : néant » s’il n’y en a pas) ;',
              'le taux des pénalités de retard et, pour un client professionnel, l’indemnité forfaitaire de 40 € pour frais de recouvrement.',
            ],
          },
          {
            h2: 'Les 4 nouvelles mentions de la réforme',
            p: ['La généralisation de la facture électronique ajoute quatre mentions :'],
            list: ['le SIREN de ton client professionnel ;', 'l’adresse de livraison des biens, si elle diffère de l’adresse de facturation ;', 'la nature des opérations : livraison de biens, prestation de services, ou les deux ;', 'la mention « Option pour le paiement de la taxe d’après les débits », si tu as choisi cette option.'],
          },
          {
            h2: 'Les mentions particulières',
            list: ['Franchise en base de TVA (micro-entrepreneur notamment) : « TVA non applicable, art. 293 B du CGI ».', 'Autoliquidation par ton client : « Autoliquidation ».', 'Activité artisanale : ton assurance professionnelle (assureur, contrat, zone couverte).', 'Vente de certains biens à un particulier : la garantie légale de conformité (2 ans minimum).'],
          },
          { h2: 'Délais de paiement et pénalités', p: ['Sans accord, ton client professionnel a 30 jours après réception de la marchandise ou la fin de la prestation. Un délai convenu ne peut pas dépasser 60 jours après la date de la facture, ou 45 jours fin de mois. Les pénalités de retard sont dues sans relance ; leur taux ne peut pas être inférieur à trois fois le taux d’intérêt légal.'] },
          { h2: 'Ce que tu risques', p: ['Une mention manquante ou inexacte est passible d’une amende fiscale de 15 € par omission, plafonnée au quart du montant de la facture, et ton client professionnel peut se voir refuser la déduction de la TVA.'] },
          { h2: 'Le calendrier de la facture électronique', p: ['Depuis le 1er septembre 2026, toutes les entreprises doivent pouvoir recevoir des factures électroniques, et les grandes entreprises et les ETI doivent en émettre. Les PME et micro-entreprises devront émettre leurs factures entre professionnels au format électronique à partir du 1er septembre 2027, via une plateforme agréée. D’ici là, une facture PDF reste valable pour elles.'] },
          {
            h2: 'Comment Margokit t’aide',
            list: [
              'Le générateur gratuit, sans inscription, ajoute les mentions françaises : franchise en base, nature de l’opération, pénalités de retard, indemnité de 40 € et escompte.',
              'SIREN, SIRET, TVA intracommunautaire et RCS sont vérifiés et repris sur chaque facture.',
              'Avec un compte, numérotation continue à l’émission, facture verrouillée et correction par avoir.',
              'Avec un compte, chaque facture émise s’exporte au format Factur-X (un PDF lisible par une personne et par un logiciel), l’un des formats retenus par la réforme.',
            ],
          },
          { h2: 'À vérifier de ton côté', p: ['Ce guide reprend les informations publiées par l’administration (service-public.fr, economie.gouv.fr). Les règles évoluent, en particulier le calendrier de la réforme : vérifie ces sources et ta situation avec ton expert-comptable. Margokit t’aide à bien facturer mais ne remplace pas un conseil fiscal.'] },
        ],
        sources: [
          { label: 'Service-public.fr (Entreprendre) — Mentions obligatoires sur une facture', url: 'https://entreprendre.service-public.gouv.fr/vosdroits/F31808' },
          { label: 'economie.gouv.fr — Factures : les mentions obligatoires', url: 'https://www.economie.gouv.fr/entreprises/factures-mentions-obligatoires' },
        ],
        cta: { label: 'Créer une facture française gratuitement', href: '/invoice-generator?country=FR' },
      },
      en: {
        slug: 'france-invoice-requirements',
        title: 'Invoicing in France: mandatory invoice details in 2026 (including the new ones)',
        description: 'Everything a French invoice must show: identity, SIREN, VAT, due date, late penalties, the €40 recovery fee, VAT franchise mention, and the 4 new details of the e-invoicing reform.',
        intro: 'In France, an incomplete invoice is costly: a fine per missing detail, and your client may lose the right to deduct VAT. Here is the full list, updated for the e-invoicing reform.',
        blocks: [
          {
            h2: 'The basic details',
            list: [
              'the issue date and a unique number from a continuous chronological series;',
              'the date of the sale or service;',
              'your identity: as a sole trader, your name with “Entrepreneur individuel” or “EI”, address and SIREN; as a company, company name, legal form, share capital, registered office and SIREN;',
              'your client’s name and address, and their purchase order number if they issued one;',
              'your EU VAT number and your business client’s (not needed for invoices of €150 or less before VAT);',
              'for each line: precise description, quantity, unit price before VAT and VAT rate;',
              'the total before VAT, the VAT and the total including VAT, plus any discount;',
              'the due date and early-payment discount terms (“Escompte pour paiement anticipé : néant” when there is none);',
              'the late-payment penalty rate and, for a business client, the €40 fixed recovery fee.',
            ],
          },
          {
            h2: 'The 4 new details of the reform',
            p: ['The move to e-invoicing adds four details:'],
            list: ['your business client’s SIREN;', 'the delivery address, if different from the billing address;', 'the nature of the transactions: goods, services, or both;', 'the statement “Option pour le paiement de la taxe d’après les débits” if you opted to pay VAT on invoicing.'],
          },
          {
            h2: 'Special statements',
            list: ['VAT franchise (most micro-entrepreneurs): “TVA non applicable, art. 293 B du CGI”.', 'Reverse charge by your client: “Autoliquidation”.', 'Craft businesses: your professional insurance (insurer, policy, area covered).', 'Some goods sold to consumers: the legal guarantee of conformity (at least 2 years).'],
          },
          { h2: 'Payment terms and penalties', p: ['Without an agreement, a business client has 30 days from receiving the goods or the end of the service. An agreed term cannot exceed 60 days from the invoice date, or 45 days end of month. Late penalties are due without any reminder, at a rate of at least three times the French legal interest rate.'] },
          { h2: 'What you risk', p: ['Each missing or wrong detail can be fined €15, capped at a quarter of the invoice amount, and your business client may be refused the VAT deduction.'] },
          { h2: 'The e-invoicing timeline', p: ['Since 1 September 2026, every French business must be able to receive e-invoices, and large and mid-sized companies must issue them. Small businesses and micro-enterprises must issue business-to-business e-invoices through an approved platform from 1 September 2027. Until then, a PDF invoice is still valid for them.'] },
          {
            h2: 'How Margokit helps',
            list: [
              'The free generator, no sign-up, adds the French statements: VAT franchise, nature of the transaction, late penalties, the €40 fee and early-payment discount.',
              'SIREN, SIRET, EU VAT number and trade register are checked and printed on every invoice.',
              'With an account: continuous numbering at issue, locked invoices, corrections by credit note.',
              'With an account, every issued invoice exports as Factur-X (a PDF readable by people and software), one of the formats accepted by the reform.',
            ],
          },
          { h2: 'What to check yourself', p: ['This guide follows what the French administration publishes (service-public.fr, economie.gouv.fr). Rules change, the reform timeline in particular: check these sources and your situation with your accountant. Margokit helps you invoice correctly but is not tax advice.'] },
        ],
        sources: [
          { label: 'Service-public.fr — Mandatory invoice details (French)', url: 'https://entreprendre.service-public.gouv.fr/vosdroits/F31808' },
          { label: 'economie.gouv.fr — Invoices: mandatory details (French)', url: 'https://www.economie.gouv.fr/entreprises/factures-mentions-obligatoires' },
        ],
        cta: { label: 'Create a French invoice for free', href: '/invoice-generator?country=FR' },
      },
    },
  },
  {
    id: 'uk-invoice',
    updated: '2026-12-06',
    text: {
      fr: {
        slug: 'facture-royaume-uni-mentions',
        title: 'Facture au Royaume-Uni : ce qu’elle doit contenir (avec ou sans TVA)',
        description: 'Ce qu’une facture doit indiquer au Royaume-Uni selon GOV.UK : numéro unique, identité, dates, montants, TVA, et ce qui change pour un sole trader, une limited company ou un retard de paiement.',
        intro: 'Tu factures des clients au Royaume-Uni, ou tu y as ton activité ? Voici ce que le gouvernement britannique (GOV.UK) demande sur une facture, et les règles de retard de paiement entre entreprises.',
        blocks: [
          {
            h2: 'Ce que toute facture doit contenir',
            list: ['un numéro d’identification unique ;', 'le nom de ton entreprise, son adresse et tes coordonnées ;', 'le nom et l’adresse de ton client ;', 'une description claire de ce que tu factures ;', 'la date de livraison ou de la prestation, et la date de la facture ;', 'le ou les montants facturés, la TVA s’il y en a, et le total dû.'],
          },
          { h2: 'Sole trader ou limited company', p: ['Un sole trader indique son nom et le nom commercial utilisé, avec une adresse où recevoir les documents juridiques s’il utilise un nom commercial. Une limited company indique sa dénomination complète, exactement comme sur son certificat de constitution ; si elle cite des administrateurs (directors), elle doit tous les citer.'] },
          { h2: 'Facture avec TVA', p: ['Si ton client et toi êtes immatriculés à la TVA, tu dois émettre une facture de TVA : elle ajoute notamment ton numéro de TVA, le taux appliqué à chaque ligne et le montant de la TVA indiqué à part. Les taux britanniques sont 20 % (normal), 5 % (réduit) et 0 %.'] },
          { h2: 'Délais et retards de paiement', p: ['Sans date convenue, un paiement est en retard 30 jours après la réception de la facture (ou de la marchandise, si c’est plus tard). Entre entreprises, un délai convenu est en général de 60 jours au plus. En cas de retard, tu peux réclamer des intérêts légaux de 8 % plus le taux de base de la Banque d’Angleterre, et une indemnité fixe : 40 £ jusqu’à 999,99 £ de dette, 70 £ jusqu’à 9 999,99 £, 100 £ au-delà.'] },
          { h2: 'Comment Margokit t’aide', list: ['Le générateur gratuit, sans inscription, prépare une facture en livres sterling avec ton numéro de TVA et ton numéro de société.', 'Numéro unique, TVA par ligne et total, en anglais, en français ou en espagnol.', 'Avec un compte : relances automatiques des factures en retard et paiement en ligne par PayPal.'] },
          { h2: 'À vérifier de ton côté', p: ['Ce guide reprend les pages GOV.UK sur la facturation et les retards de paiement. Fais valider ta situation par un comptable au Royaume-Uni. Margokit t’aide à bien facturer mais ne remplace pas un conseil fiscal.'] },
        ],
        sources: [
          { label: 'GOV.UK — Invoices: what they must include', url: 'https://www.gov.uk/invoicing-and-taking-payment-from-customers/invoices-what-they-must-include' },
          { label: 'GOV.UK — Late commercial payments', url: 'https://www.gov.uk/late-commercial-payments-interest-debt-recovery' },
        ],
        cta: { label: 'Créer une facture britannique gratuitement', href: '/invoice-generator?country=GB' },
      },
      en: {
        slug: 'uk-invoice-requirements',
        title: 'UK invoice requirements: what an invoice must include (VAT and non-VAT)',
        description: 'What a UK invoice must show according to GOV.UK: unique number, business and customer details, dates, amounts, VAT, sole trader and limited company rules, and late payment rights.',
        intro: 'Whether you are a sole trader or a limited company, GOV.UK sets out what your invoices must include. Here is the checklist, plus what you can claim when a business pays late.',
        blocks: [
          {
            h2: 'What every invoice must include',
            list: ['a unique identification number;', 'your company name, address and contact information;', 'the company name and address of the customer you are invoicing;', 'a clear description of what you are charging for;', 'the date the goods or service were provided (supply date) and the date of the invoice;', 'the amount(s) being charged, the VAT amount if applicable, and the total amount owed.'],
          },
          { h2: 'Sole traders and limited companies', p: ['Sole traders must also show their name and any business name they use, plus an address where legal documents can be delivered if they use a business name. Limited companies must show the full company name exactly as it appears on the certificate of incorporation; if directors’ names are shown, all of them must be.'] },
          { h2: 'VAT invoices', p: ['If you and your customer are both VAT registered, you must issue a VAT invoice, which includes more information: your VAT number, the rate on each line and the VAT shown separately. UK rates are 20% standard, 5% reduced and 0% zero-rated.'] },
          { h2: 'Payment terms and late payment', p: ['Without an agreed date, a payment is late 30 days after the customer receives the invoice (or the goods or service, if later). Between businesses, an agreed term is usually 60 days at most. When a business pays late you can claim statutory interest of 8% plus the Bank of England base rate, and fixed compensation: £40 for debts up to £999.99, £70 up to £9,999.99 and £100 above.'] },
          { h2: 'How Margokit helps', list: ['The free generator, no sign-up, makes a pound-sterling invoice with your VAT number and company number.', 'Unique number, VAT per line and totals, in English, French or Spanish.', 'With an account: automatic reminders for late invoices and online payment with PayPal.'] },
          { h2: 'What to check yourself', p: ['This guide follows the GOV.UK pages on invoicing and late commercial payments. Have your situation reviewed by a UK accountant. Margokit helps you invoice correctly but is not tax advice.'] },
        ],
        sources: [
          { label: 'GOV.UK — Invoices: what they must include', url: 'https://www.gov.uk/invoicing-and-taking-payment-from-customers/invoices-what-they-must-include' },
          { label: 'GOV.UK — Late commercial payments', url: 'https://www.gov.uk/late-commercial-payments-interest-debt-recovery' },
        ],
        cta: { label: 'Create a UK invoice for free', href: '/invoice-generator?country=GB' },
      },
    },
  },
  {
    id: 'canada-invoice',
    updated: '2026-12-06',
    text: {
      fr: {
        slug: 'facture-canada-tps-tvh',
        title: 'Facture au Canada : TPS/TVH et informations obligatoires selon le montant',
        description: 'Les informations qu’une facture doit contenir au Canada pour que ton client récupère la TPS/TVH : les trois paliers (moins de 100 $, 100 à 499 $, 500 $ et plus) et ce que chacun exige.',
        intro: 'Au Canada, ce que ta facture doit indiquer dépend de son montant : c’est ce qui permet à ton client de demander ses crédits de taxe sur les intrants (CTI). Voici les trois paliers fixés par le règlement fédéral.',
        blocks: [
          { h2: 'Moins de 100 $', list: ['ton nom ou ton nom commercial ;', 'la date de la facture ;', 'le montant total payé ou à payer.'] },
          { h2: 'De 100 $ à moins de 500 $', p: ['Tout ce qui précède, plus :'], list: ['ton numéro d’inscription à la TPS/TVH ;', 'le montant de la taxe, par article ou au total, ou une mention indiquant que la taxe est incluse, avec le taux applicable ;', 'si la facture mêle des articles taxables et non taxables, l’indication des articles taxables.'] },
          { h2: '500 $ et plus', p: ['Tout ce qui précède, plus :'], list: ['le nom de ton client (ou son nom commercial) ;', 'les conditions de paiement ;', 'une description de chaque article suffisante pour l’identifier.'] },
          { h2: 'Le palier se calcule taxes comprises', p: ['C’est le total payé ou à payer qui compte : une prestation de 450 $ avec 13 % de TVH fait 508,50 $, donc le palier de 500 $ et plus s’applique. Le plus simple est de toujours mettre toutes les informations.'] },
          { h2: 'Au Québec', p: ['La TVQ s’ajoute à la TPS. Revenu Québec gère les deux taxes au Québec et applique les mêmes paliers ; si la taxe facturée comprend TPS et TVQ, indique-le. La restauration et le taxi ont en plus des règles de facturation obligatoire.'] },
          { h2: 'Comment Margokit t’aide', list: ['Le générateur gratuit, sans inscription, prépare une facture en dollars canadiens avec ton numéro d’entreprise (TPS/TVH), taux 5 %, 13 % ou 15 %.', 'Nom du client, conditions de paiement et description par ligne : le palier de 500 $ est couvert d’office.', 'En français, en anglais ou en espagnol.'] },
          { h2: 'À vérifier de ton côté', p: ['Ce guide reprend l’article 3 du Règlement sur les renseignements nécessaires à une demande de crédit de taxe sur les intrants (TPS/TVH). Fais valider ta situation par un comptable au Canada. Margokit t’aide à bien facturer mais ne remplace pas un conseil fiscal.'] },
        ],
        sources: [
          { label: 'Justice Canada — Règlement sur les renseignements nécessaires à une demande de CTI (DORS/91-45), art. 3', url: 'https://laws-lois.justice.gc.ca/fra/reglements/DORS-91-45/page-1.html' },
          { label: 'Revenu Québec — Préparer les factures', url: 'https://www.revenuquebec.ca/fr/entreprises/taxes/tpstvh-et-tvq/perception-de-la-tps-et-de-la-tvq/preparation-des-factures/' },
        ],
        cta: { label: 'Créer une facture canadienne gratuitement', href: '/invoice-generator?country=CA' },
      },
      en: {
        slug: 'canada-gst-hst-invoice-requirements',
        title: 'Canada invoice requirements: GST/HST information by invoice amount',
        description: 'What a Canadian invoice must show so your client can claim GST/HST input tax credits: the three tiers (under $100, $100 to $499.99, $500 and over) and what each requires.',
        intro: 'In Canada, what your invoice must show depends on its amount: it is what lets your client claim input tax credits (ITCs). Here are the three tiers set by the federal regulations.',
        blocks: [
          { h2: 'Under $100', list: ['your name or trade name;', 'the invoice date;', 'the total amount paid or payable.'] },
          { h2: '$100 to under $500', p: ['All of the above, plus:'], list: ['your GST/HST registration number;', 'the tax charged, per item or in total, or a statement that tax is included with the applicable rate;', 'when the invoice mixes taxable and non-taxable items, which items are taxable.'] },
          { h2: '$500 and over', p: ['All of the above, plus:'], list: ['your client’s name (or trade name);', 'the terms of payment;', 'a description of each supply sufficient to identify it.'] },
          { h2: 'The tier counts tax included', p: ['What matters is the total paid or payable: a $450 service with 13% HST comes to $508.50, so the $500-and-over tier applies. The simplest is to always include everything.'] },
          { h2: 'In Quebec', p: ['QST is charged on top of GST. Revenu Québec administers both taxes in Quebec with the same tiers; if the tax shown includes both GST and QST, say so. Restaurants and taxis also have mandatory billing rules.'] },
          { h2: 'How Margokit helps', list: ['The free generator, no sign-up, makes a Canadian-dollar invoice with your business number (GST/HST) at 5%, 13% or 15%.', 'Client name, payment terms and a description per line: the $500 tier is covered by default.', 'In English, French or Spanish.'] },
          { h2: 'What to check yourself', p: ['This guide follows section 3 of the Input Tax Credit Information (GST/HST) Regulations. Have your situation reviewed by a Canadian accountant. Margokit helps you invoice correctly but is not tax advice.'] },
        ],
        sources: [
          { label: 'Justice Laws — Input Tax Credit Information (GST/HST) Regulations (SOR/91-45), s. 3', url: 'https://laws-lois.justice.gc.ca/eng/regulations/SOR-91-45/section-3.html' },
          { label: 'Revenu Québec — Preparing invoices', url: 'https://www.revenuquebec.ca/en/businesses/consumption-taxes/gsthst-and-qst/collecting-gst-and-qst/preparing-invoices/' },
        ],
        cta: { label: 'Create a Canadian invoice for free', href: '/invoice-generator?country=CA' },
      },
    },
  },
  {
    id: 'us-invoice',
    updated: '2026-12-06',
    text: {
      fr: {
        slug: 'facture-etats-unis-freelance',
        title: 'Facturer aux États-Unis : ce que doit contenir une facture (freelance, PME)',
        description: 'Comment faire une facture aux États-Unis : pas de modèle imposé au niveau fédéral, mais des informations indispensables, la sales tax selon l’État, et les règles de conservation de l’IRS.',
        intro: 'Aux États-Unis, aucune loi fédérale n’impose de modèle de facture. Mais ta facture sert de justificatif à l’IRS, et une facture claire est payée plus vite. Voici ce qu’il faut y mettre.',
        blocks: [
          { h2: 'Ce qu’une bonne facture contient', list: ['un numéro unique et la date ;', 'ton nom ou celui de ton entreprise, ton adresse et tes coordonnées (et ton EIN si tu en as un) ;', 'le nom et l’adresse de ton client ;', 'la description de chaque prestation ou produit, la quantité et le prix ;', 'la sales tax si elle s’applique, et le total ;', 'la date d’échéance et les moyens de paiement acceptés.'] },
          { h2: 'La sales tax dépend de l’État', p: ['Il n’y a pas de TVA fédérale : chaque État (et parfois chaque ville) fixe sa sales tax et ce qui y est soumis. Beaucoup de services n’y sont pas soumis, mais ce n’est pas une règle générale. Renseigne-toi auprès de l’administration fiscale de l’État où tu vends.'] },
          { h2: 'Garde tes factures', p: ['L’IRS cite les factures parmi les justificatifs de tes revenus et de tes dépenses. En règle générale, garde tes documents 3 ans après la déclaration ; c’est plus long dans certains cas (6 ans si un revenu de plus de 25 % a été omis, 7 ans pour une créance irrécouvrable).'] },
          { h2: 'Retards de paiement', p: ['Des frais de retard ne sont applicables que s’ils ont été convenus à l’avance, dans ton devis ou ton contrat, et dans les limites de la loi de l’État. Écris-les noir sur blanc avant de commencer.'] },
          { h2: 'Comment Margokit t’aide', list: ['Le générateur gratuit, sans inscription, prépare une facture en dollars avec ton EIN.', 'En anglais, en français ou en espagnol : pratique si ta clientèle est hispanophone.', 'Avec un compte : relances automatiques et paiement en ligne par PayPal.'] },
          { h2: 'À vérifier de ton côté', p: ['Ce guide reprend les recommandations de l’IRS sur la tenue des registres. Pour la sales tax, renseigne-toi auprès de ton État et d’un comptable. Margokit t’aide à bien facturer mais ne remplace pas un conseil fiscal.'] },
        ],
        sources: [
          { label: 'IRS — What kind of records should I keep', url: 'https://www.irs.gov/businesses/small-businesses-self-employed/what-kind-of-records-should-i-keep' },
          { label: 'IRS — How long should I keep records', url: 'https://www.irs.gov/businesses/small-businesses-self-employed/how-long-should-i-keep-records' },
        ],
        cta: { label: 'Créer une facture américaine gratuitement', href: '/invoice-generator?country=US' },
      },
      en: {
        slug: 'how-to-make-an-invoice-usa',
        title: 'How to make an invoice in the US: what to include (freelancers and small businesses)',
        description: 'How to write an invoice in the US: no federal template, but the details every invoice needs, sales tax by state, and how long the IRS says to keep your records.',
        intro: 'No federal law sets an invoice format in the US. But your invoices are records for the IRS, and a clear invoice gets paid faster. Here is what to put on it.',
        blocks: [
          { h2: 'What a good invoice includes', list: ['a unique invoice number and the date;', 'your name or business name, address and contact details (and your EIN if you have one);', 'your client’s name and address;', 'a description of each service or product, the quantity and the price;', 'sales tax if it applies, and the total;', 'the due date and the payment methods you accept.'] },
          { h2: 'Sales tax depends on the state', p: ['There is no federal VAT: each state (and sometimes each city) sets its own sales tax and what it covers. Many services are not taxed, but that is not a general rule. Check with the tax department of the state where you sell.'] },
          { h2: 'Keep your invoices', p: ['The IRS lists invoices among the supporting documents for your income and expenses. As a rule, keep records for 3 years after filing; longer in some cases (6 years if you left out more than 25% of your gross income, 7 years for a bad debt deduction).'] },
          { h2: 'Late payments', p: ['Late fees can only be charged if they were agreed in advance, in your quote or contract, and within your state’s legal limits. Put them in writing before you start.'] },
          { h2: 'How Margokit helps', list: ['The free generator, no sign-up, makes a US-dollar invoice with your EIN.', 'In English, French or Spanish: handy when your clients speak Spanish.', 'With an account: automatic reminders and online payment with PayPal.'] },
          { h2: 'What to check yourself', p: ['This guide follows IRS recordkeeping guidance. For sales tax, check with your state and an accountant. Margokit helps you invoice correctly but is not tax advice.'] },
        ],
        sources: [
          { label: 'IRS — What kind of records should I keep', url: 'https://www.irs.gov/businesses/small-businesses-self-employed/what-kind-of-records-should-i-keep' },
          { label: 'IRS — How long should I keep records', url: 'https://www.irs.gov/businesses/small-businesses-self-employed/how-long-should-i-keep-records' },
        ],
        cta: { label: 'Create a US invoice for free', href: '/invoice-generator?country=US' },
      },
    },
  },
];

export const guideLang = (locale: string): GuideLang => (locale === 'en' ? 'en' : 'fr');
export const findGuide = (lang: GuideLang, slug: string) => GUIDES.find((g) => g.text[lang].slug === slug);
/** Same guide in another language (for language switching and hreflang). */
export const findGuideAnyLang = (slug: string) => GUIDES.find((g) => g.text.fr.slug === slug || g.text.en.slug === slug);
