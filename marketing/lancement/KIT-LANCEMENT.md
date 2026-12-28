# Kit de lancement international : Product Hunt, annuaires, AppSumo

Tout ce qu'il faut pour présenter Margokit hors du Maroc : textes en anglais prêts à coller, visuels, ordre des opérations. Les textes à coller sont en anglais ; mes explications sont en français.

## Les visuels

Ils sont générés à partir de la vraie app, avec une base locale jetable et une freelance américaine fictive, « Brightline Studio ».

```bash
# 1. Captures (build local + base jetable, jamais margokit.com) — voir l'en-tête du script
node marketing/visuals/shoot-lancement.mjs --drop
# 2. Visuels
node marketing/visuals/visuels-lancement.mjs
```

| Fichier (`marketing/lancement/rendu/`) | Usage |
|---|---|
| `product-hunt/01.png` … `07.png` (1270×760) | Galerie Product Hunt, dans cet ordre : accroche, marge et bénéfice, paiement PayPal, règles du pays, relances, générateur gratuit, prix |
| `product-hunt/thumbnail-240.png` | Vignette Product Hunt |
| `social-card-1200x630.png` | Posts X, LinkedIn, Indie Hackers |
| `../captures/*-desktop.png`, `*-mobile.png`, `pdf.png` | Captures brutes pour Capterra, G2 et les annuaires |

Ces dossiers ne sont pas versionnés : relance les deux scripts pour les régénérer.

## Avant de lancer : 4 conditions

1. **Les produits Gumroad à 9 $ et 79 $ existent** (`private/A-FAIRE-tarifs-regionaux.md`). Le visuel de prix et les textes annoncent 9 $/79 $. Sans ces produits, les visiteurs américains et européens voient 5 $/49 $ : ce n'est pas grave en soi, mais c'est incohérent avec la page Product Hunt.
2. **Un vrai paiement PayPal a été testé** (1 € vers un autre compte, puis remboursé).
3. **Vercel Pro.** Le projet est encore en offre Hobby, réservée à un usage non commercial. Un jour de lancement attire du trafic : mieux vaut être en règle et sans limite.
4. **Un code promo de lancement sur Gumroad**, `PRODUCTHUNT` : −30 % sur la première année des abonnements annuels, du 12 au 17 janvier (détails dans `PRODUCT-HUNT.md`).

## Calendrier proposé

| Quand | Quoi |
|---|---|
| Dès maintenant | Crée ton compte Product Hunt (profil complet, photo, lien margokit.com) et sois actif quelques jours : commente et vote sur d'autres produits. |
| Semaine du 14 déc. | Annuaires gratuits (section plus bas) : ils apportent des liens vers le site et un peu de trafic, sans risque. |
| Après le 27 déc. | Produits Gumroad 9 $/79 $, code promo, Vercel Pro. |
| **Mardi 12 janvier 2027** | Lancement Product Hunt. Mardi à jeudi sont les meilleurs jours. On évite les fêtes, où le trafic est faible. |
| Jeudi 14 janvier | « Show HN » sur Hacker News avec le générateur gratuit (section plus bas). |

Le jour J, la journée Product Hunt commence à **00 h 01, heure du Pacifique, soit 8 h 01 au Maroc et 9 h 01 à Paris**. Programme la publication pour cette heure-là, puis reste disponible toute la journée pour répondre à chaque commentaire.

## Product Hunt

Textes à coller, règles et étapes : [PRODUCT-HUNT.md](PRODUCT-HUNT.md).

## Annuaires gratuits (à faire tout de suite)

Ils sont gratuits et durables : chaque fiche donne un lien vers le site (utile pour Google) et apporte quelques visiteurs qui cherchent déjà un outil de facturation.

| Site | Où | Remarques |
|---|---|---|
| Capterra, GetApp, Software Advice | digitalmarkets.gartner.com (portail éditeurs), fiche gratuite | Une fiche couvre les 3 sites. Catégories : Invoicing, Billing & Invoicing. |
| G2 | g2.com, « Get listed » (profil gratuit) | Demande ensuite des avis à tes premiers utilisateurs. |
| AlternativeTo | alternativeto.net | Ajoute Margokit comme alternative à FreshBooks, Wave, Zoho Invoice et Invoice Ninja. |
| SaaSHub | saashub.com/submit | Même logique d'alternatives. |
| BetaList | betalist.com/submit | File d'attente gratuite, souvent plusieurs semaines. |
| Indie Hackers | indiehackers.com, page produit | Publie ensuite tes chiffres et ton parcours : la communauté aime la transparence. |

**Texte court pour les fiches** (environ 50 mots)
```
Margokit is simple invoicing for freelancers, online sellers and small businesses. Create quotes and invoices with your country's tax rules built in, share them by link, get paid with PayPal, send automatic reminders, and see your real margin and yearly profit after costs and expenses. Free plan; Pro from $5/month depending on region.
```

**Texte long pour les fiches**
```
Margokit helps freelancers and small businesses price right, invoice fast, get paid and know what they keep.

• Quotes and invoices in a minute, converted in one click, with continuous numbering and credit notes.
• Built-in rules for 16 countries: tax IDs checked, VAT/sales-tax rates, mandatory invoice details. Documents in English, French or Spanish.
• Share invoices by link, email or WhatsApp. Clients pay online with PayPal; the invoice is marked paid automatically.
• Automatic, polite payment reminders after the due date.
• Cost price per line: see your margin on each invoice (never printed on it), and your yearly profit after costs and expenses.
• Free invoice generator with no sign-up.
• Exports: PDF, Factur-X and UBL.

Pricing: free plan (3 documents per month); Pro $9/month or $79/year in Europe and North America, lower prices in other regions; lifetime access $99.
```

**Fonctionnalités à cocher** (Capterra, G2) : Invoice management, Quotes/Estimates, Recurring billing, Payment reminders, Online payments, Multi-currency, Expense tracking, Reporting, Customer database, Product catalog.

## Hacker News : « Show HN »

Hacker News n'aime pas la publicité, mais apprécie les outils gratuits et utiles. On présente donc le générateur, pas l'abonnement.

```
Title: Show HN: Free invoice generator with country tax rules, no sign-up
URL: https://margokit.com/en/invoice-generator
```

Premier commentaire : explique comment c'est fait (PDF généré côté serveur, rien n'est stocké, règles de 16 pays), et ce que tu as appris. Reste factuel, sans lien d'achat.

## AppSumo : pas maintenant

Je te conseille d'attendre. Raisons :

- **Le modèle d'AppSumo :** il vend des accès à vie à prix cassé, et il garde une part importante des ventes. Tu encaisserais peu par client.
- **Le support :** ces clients restent à vie et demandent beaucoup de fonctionnalités et d'aide. C'est lourd pour une petite équipe.
- **Ton offre :** tu as déjà un paiement à vie à 99 $. Une offre AppSumo à 49–69 $ le dévaloriserait.

À revoir quand Margokit aura une cinquantaine de clients payants et des avis : AppSumo devient alors un accélérateur, pas une béquille.

## Après le lancement

- Réponds à chaque commentaire Product Hunt dans la journée.
- Ajoute le badge Product Hunt sur margokit.com si le classement est bon.
- Demande un avis Capterra ou G2 à chaque nouveau client Pro satisfait.
- Regarde dans Vercel Analytics quelles pages convertissent : générateur gratuit, guides ou accueil.
