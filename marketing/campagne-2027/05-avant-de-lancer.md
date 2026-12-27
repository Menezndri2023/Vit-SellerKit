# À faire avant le lundi 28 décembre 2026

Préparation : du 21 au 27 décembre. Coche au fur et à mesure.

## 1. Gumroad (le plus important)

- [x] **Code `BONNEANNEE` créé** le 7 décembre : −20 %, uniquement les deux annuels (49 $ et 79 $), du 18 janvier 2027 00:00 au 24 janvier 23:59 (compte Gumroad réglé sur l'heure de Paris), réduction sur le **premier paiement seulement**.
- [ ] **Le 18 janvier au matin**, avant l'e-mail E4 de 10 h, ouvre sans acheter :
  - `https://margokit.gumroad.com/l/pro-annual-std?offer_code=BONNEANNEE` → doit afficher **63,20 $** ;
  - `https://margokit.gumroad.com/l/pro-annual?offer_code=BONNEANNEE` → doit afficher **39,20 $** ;
  - `https://margokit.gumroad.com/l/pro-monthly?offer_code=BONNEANNEE` → prix inchangé (5 $).
  Si un prix est faux, ne publie pas N7 ni E4 et préviens Claude.
- [x] **Produits du tarif standard créés** le 7 décembre : Pro mensuel **9 $** (`pro-monthly-std`) et Pro annuel **79 $** (`pro-annual-std`), clé de licence activée, vérifiés par le script.
- [x] **Fait le 27 décembre** (les 4 variables enregistrées, site déployé ; vu des États-Unis : 79 $, vu du Maroc : 49 $). Consigne d’origine : **le 27 décembre au soir** (après la fin de la campagne Pro de décembre, qui annonce 5 $) : dans le Terminal, `cd ~/Desktop/Vit-SellerKit/app && bash scripts/gumroad-standard-setup.sh`, réponds **y**, puis dis à Claude « déploie ». Vérification : un visiteur de France voit 9 $, un visiteur du Maroc 5 $.

## 2. Le site

- [ ] Le nouveau design est en ligne (accueil, tarifs, tableau de bord, paramètres en onglets, parrainage) : c'est fait, déployé le 6 décembre.
- [ ] Faire toi-même une facture de bout en bout sur ton compte, depuis ton téléphone, et payer une facture test avec PayPal (en sandbox si possible).
- [ ] Vérifier que ton lien de parrainage apparaît bien sur le tableau de bord et sur la page Abonnement.

## 3. Réseaux sociaux

- [ ] Lien en bio Instagram et TikTok : `https://margokit.com/fr?utm_source=instagram&utm_medium=social&utm_campaign=vrais-chiffres-2027&utm_content=bio` (TikTok : remplace `instagram` par `tiktok`).
- [ ] Bannière LinkedIn de la page VIT GLOBAL : `03-Visuels/banniere-linkedin-1584x396.png`.
- [ ] Retirer ou archiver les posts épinglés de la campagne précédente (« Facture. Encaisse. Respire. ») le 27 au soir.
- [x] Facebook, semaine 1 : N1 (28 déc.), N2 (31 déc.), N9 (1er janv.) et N8 (2 janv.) programmés le 27 décembre. Le carrousel K1 du 30 décembre reste à programmer à la main.
- [ ] Programmer le reste de la semaine 1 dans Meta Business Suite (Facebook + Instagram) et dans LinkedIn ; TikTok se publie à la main.

## 4. Contenu à préparer toi-même

- [ ] Filmer les vidéos **V1** (avant le 29 déc.) et **V2, V3** (avant le 5 janv.) : scripts dans `02-scripts-videos.md`. V4, V5 et V6 peuvent attendre la semaine précédente.
- [x] **Posts fondateur** F1, F2 et F3 écrits (dans le calendrier, signés N’DRI N’GUESSAN Manasse). Relis-les ; F3 attend le lien Product Hunt du 12 janvier. **F4** (bilan) s’écrit avec Claude le 24 janvier, à partir des vrais chiffres.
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
