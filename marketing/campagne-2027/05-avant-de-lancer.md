# À faire avant le lundi 28 décembre 2026

Préparation : du 21 au 27 décembre. Coche au fur et à mesure.

## 1. Gumroad (le plus important)

- [ ] **Créer le code `BONNEANNEE`** : Gumroad → Checkout → Discounts → New discount
  - Nom / code : `BONNEANNEE`
  - Réduction : **20 %**
  - Produits : **uniquement les deux abonnements annuels** (`pro-annual` à 49 $ et `pro-annual-std` à 79 $). Pas les mensuels ni le paiement à vie.
  - Validité : du **18 janvier 2027 à 00 h 00** au **24 janvier 2027 à 23 h 59** (heure de Paris). Si Gumroad ne propose pas de dates, active le code le 18 au matin et désactive-le le 24 à minuit (mets deux rappels).
  - Vérifie avec un achat test que le prix descend bien à 39,20 $ (et 63,20 $).
  - Vérifie s'il s'applique au premier paiement seulement ou à chaque renouvellement : les visuels disent « la première année ». Si Gumroad l'applique à chaque année, dis-le-moi : je corrige les textes.
- [x] **Produits du tarif standard créés** le 7 décembre : Pro mensuel **9 $** (`pro-monthly-std`) et Pro annuel **79 $** (`pro-annual-std`), clé de licence activée, vérifiés par le script.
- [ ] **Le 27 décembre au soir** (après la fin de la campagne Pro de décembre, qui annonce 5 $) : dans le Terminal, `cd ~/Desktop/Vit-SellerKit/app && bash scripts/gumroad-standard-setup.sh`, réponds **y**, puis dis à Claude « déploie ». Vérification : un visiteur de France voit 9 $, un visiteur du Maroc 5 $.

## 2. Le site

- [ ] Le nouveau design est en ligne (accueil, tarifs, tableau de bord, paramètres en onglets, parrainage) : c'est fait, déployé le 6 décembre.
- [ ] Faire toi-même une facture de bout en bout sur ton compte, depuis ton téléphone, et payer une facture test avec PayPal (en sandbox si possible).
- [ ] Vérifier que ton lien de parrainage apparaît bien sur le tableau de bord et sur la page Abonnement.

## 3. Réseaux sociaux

- [ ] Lien en bio Instagram et TikTok : `https://margokit.com/fr?utm_source=instagram&utm_medium=social&utm_campaign=vrais-chiffres-2027&utm_content=bio` (TikTok : remplace `instagram` par `tiktok`).
- [ ] Bannière LinkedIn de la page VIT GLOBAL : `03-Visuels/banniere-linkedin-1584x396.png`.
- [ ] Retirer ou archiver les posts épinglés de la campagne précédente (« Facture. Encaisse. Respire. ») le 27 au soir.
- [ ] Programmer la semaine 1 dans Meta Business Suite (Facebook + Instagram) et dans LinkedIn ; TikTok se publie à la main.

## 4. Contenu à préparer toi-même

- [ ] Filmer les vidéos **V1** (avant le 29 déc.) et **V2, V3** (avant le 5 janv.) : scripts dans `02-scripts-videos.md`. V4, V5 et V6 peuvent attendre la semaine précédente.
- [ ] Écrire les **4 posts fondateur** (F1 à F4) : les trames sont dans le calendrier, entre crochets. Uniquement des faits vrais.
- [ ] **E-mails** : rien à préparer ailleurs, les 4 sont prêts dans **Margokit → Admin → Newsletter**. Le 21 décembre, envoie-toi un test de E1 pour le relire. Chaque jour d'envoi : test, puis envoi (voir `04-emails.md`).
- [ ] Les comptes existants verront une seule fois « Recevoir les nouveautés de Margokit ? » sur leur tableau de bord. Le nombre d'abonnés s'affiche en haut de la page Newsletter : regarde-le avant chaque envoi.

## 5. Product Hunt (12 janvier)

- [ ] Le 12 au matin, coller le lien Product Hunt du jour dans les posts **N11** (Instagram, Facebook, LinkedIn), le post **F3** et la story **N11** : ils contiennent `[lien Product Hunt du jour, à coller le 12 janvier]`.
- [ ] Si la date du lancement change, déplace N11 et F3 au même jour et retire la dernière phrase de l'e-mail E3.

## 6. Publicité

Aucune : campagne 100 % organique (décidé le 7 décembre). Ne sponsorise aucun post.

## 7. Chaque lundi pendant la campagne

- [ ] Vercel Analytics : visites par `utm_content`, ouvertures du générateur, inscriptions, essais Pro.
- [ ] Gumroad : ventes, et à partir du 18, utilisations du code BONNEANNEE.
- [ ] Margokit → Admin → Newsletter : nombre d'abonnés.
- [ ] Republier en story le samedi le post qui a apporté le plus de visites.
