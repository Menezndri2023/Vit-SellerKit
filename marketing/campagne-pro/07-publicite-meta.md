# Publicité Meta (Facebook + Instagram) — premier test

Budget : **70 $ / mois** (≈ 2,30 $ / jour). Objectif : savoir **quel message** fait venir des freelances et petites entreprises du Maroc sur margokit.com, puis mettre tout le budget dessus.

## Les vidéos

Dossier : `~/Desktop/Campagne Margokit Pro — Décembre 2026/09-Publicite-Meta/`

| Pub | Angle | Femme (Audrey) | Homme (Léo) |
|---|---|---|---|
| A1 | La douleur : « Tu factures encore sur Word ? » | 9x16 + 4x5 | 9x16 + 4x5 |
| A2 | WhatsApp : « Ton client a dit oui sur WhatsApp ? » | 9x16 + 4x5 | 9x16 + 4x5 |
| A3 | Conformité : « Ta facture respecte l'article 145 ? » | 9x16 + 4x5 | 9x16 + 4x5 |

Dans chaque publicité, mets **les deux formats** de la même vidéo : 9x16 pour Reels/Stories, 4x5 pour le fil. Meta choisit le bon selon l'emplacement.

## Plan sur 4 semaines

| Semaine | Ce qu'on fait | Budget |
|---|---|---|
| 1 | 1 campagne, 1 ensemble de pubs, **3 pubs** : A1, A2, A3 (voix Audrey) | 2,30 $/j |
| 2 | On coupe les 2 moins bonnes. On ajoute la version **Léo** de la meilleure (femme vs homme) | 2,30 $/j |
| 3–4 | Tout le budget sur la meilleure vidéo. Si le pixel est installé : objectif « Prospects » (inscriptions) | 2,30 $/j |

« Meilleure » = le **coût par vue de page de destination** le plus bas, puis le plus d'inscriptions réelles (onglet Admin de Margokit).

## Réglages pas à pas (Gestionnaire de publicités)

1. **Créer** → objectif **Trafic**. Nom : `Margokit — Test messages — Déc 2026`.
   (Pas « Ventes » ni « Prospects » au début : avec 2 $/jour, Meta n'a pas assez de conversions pour apprendre.)
2. Catégorie de pub spéciale : **aucune**. Budget de campagne (Advantage) : **2,30 $ / jour**.
3. **Ensemble de publicités**
   - Destination : **Site web** · Optimisation : **Vues de la page de destination**.
   - Lieu : **Maroc**. Âge : **22–55**. Langue : **Français** (+ Arabe).
   - Audience : Advantage+ avec ces suggestions d'intérêts : *Auto-entrepreneur, Travailleur indépendant, Petites et moyennes entreprises, Entrepreneuriat, WhatsApp Business, Comptabilité, Graphisme, Développement web, Photographie, Marketing digital*.
   - Placements : **Advantage+** (laisser Meta choisir).
4. **Publicités** — page **Vit Global Technologies Group**, compte Instagram VIT GLOBAL si relié.
   - Média : la vidéo 9x16 + la vidéo 4x5 (« Personnaliser selon l'emplacement » si demandé).
   - Bouton : **S'inscrire**.
   - Lien : voir le tableau ci-dessous (chaque pub a son lien pour savoir d'où viennent les visiteurs).

## Textes des publicités

### A1 — Word
- **Texte principal** : Numéro de facture oublié, ICE à recopier, TVA à recalculer… Avec Margokit, ta facture est prête en 1 minute, envoyée sur WhatsApp, et tes clients en retard sont relancés automatiquement. Gratuit pour commencer.
- **Titre** : Tes factures en 1 minute
- **Description** : Gratuit · sans carte bancaire
- **Lien** : `https://margokit.com/fr?utm_source=meta&utm_medium=paid&utm_campaign=test-dec26&utm_content=A1-word`

### A2 — WhatsApp
- **Texte principal** : Ton client dit oui sur WhatsApp ? Un clic et ton devis devient une facture avec un numéro continu. Il la reçoit sur WhatsApp et l'ouvre sur son téléphone. Fait pour les freelances et petites entreprises au Maroc.
- **Titre** : Devis → facture en 1 clic
- **Description** : Gratuit pour commencer
- **Lien** : `https://margokit.com/fr?utm_source=meta&utm_medium=paid&utm_campaign=test-dec26&utm_content=A2-whatsapp`

### A3 — Article 145
- **Texte principal** : Au Maroc, une facture doit contenir certaines mentions (article 145 du CGI) : ICE du client, identifiant fiscal, TVA, numérotation continue… Margokit les remplit pour toi et te prévient s'il manque quelque chose. Vérifie toujours ta situation avec ton comptable.
- **Titre** : Des factures complètes, sans oubli
- **Description** : 3 documents / mois gratuits
- **Lien** : `https://margokit.com/fr?utm_source=meta&utm_medium=paid&utm_campaign=test-dec26&utm_content=A3-article-145`

Versions Léo (semaine 2) : même texte, ajouter `-leo` à la fin du lien (`…utm_content=A1-word-leo`).

## Chiffres à regarder (chaque lundi, je fais le point)

| Indicateur | Bon signe | À couper si |
|---|---|---|
| CTR (taux de clic sur le lien) | > 1 % | < 0,5 % après 1 000 impressions |
| Coût par vue de page de destination | < 0,15 $ | > 0,40 $ |
| Taux d'accroche (lectures 3 s / impressions) | > 25 % | < 15 % |
| Inscriptions (Admin Margokit) | ≥ 1 / 20 visiteurs | 0 après 150 visiteurs → le problème est la page, pas la pub |

## Avant de lancer (à faire par toi)

- [ ] **Activer Vercel Web Analytics** sur le projet `margokit-pro` (Vercel → projet → Analytics → Enable), sinon on ne voit pas les visites par `utm_content`.
- [ ] Moyen de paiement dans le Gestionnaire de publicités Meta.
- [ ] Créer un **pixel Meta** (Gestionnaire d'événements → Connecter des données → Web) et m'envoyer son **identifiant** (15–16 chiffres). Je l'installe sur margokit.com avec l'événement « Inscription » (et je mets à jour la politique de confidentialité, Meta devenant un destinataire de données).
