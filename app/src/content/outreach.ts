/**
 * Starting text of a prospecting campaign: edited by the admin before anything is sent.
 * Signed by the brand, not by a person. Every fact comes from the product or from the guide it links to.
 */
export const OUTREACH_TEMPLATE = {
  name: 'Studios créatifs — France',
  steps: [
    {
      day: 0,
      subject: 'Ce qu’il vous reste vraiment sur chaque projet',
      body: `Bonjour,

{accroche}

Prenons un exemple : un projet facturé 1 200 €, avec 350 € de sous-traitance et 80 € de déplacement. Il reste 770 €, avant de compter vos heures. Ce chiffre n’apparaît presque jamais sur un devis, alors que c’est le moment où vous pouvez encore ajuster votre prix.

Margokit est un outil de devis et de factures qui vous le montre avant l’envoi :
• vous notez ce que chaque ligne vous coûte, et votre marge s’affiche. Votre client ne la voit jamais ;
• le devis accepté devient une facture en un clic ;
• les mentions obligatoires en France sont ajoutées à vos factures.

Le compte est gratuit jusqu’à 3 documents par mois, sans carte bancaire : https://margokit.com/fr

Comment suivez-vous ce qu’il vous reste aujourd’hui : un tableau, un logiciel, ou au feeling ? Une réponse d’une ligne nous aide déjà.

Margokit`,
    },
    {
      day: 5,
      subject: 'Vos factures avant septembre 2027 : deux points à vérifier',
      body: `Bonjour,

Voici deux points à vérifier sur vos factures, quel que soit votre outil.

1. La facture électronique. À partir du 1er septembre 2027, les PME et les micro-entreprises devront émettre leurs factures entre professionnels au format électronique, via une plateforme agréée. De nouvelles mentions s’ajoutent, dont le SIREN de votre client.

2. Les retards de paiement. Sans délai convenu, un client professionnel a 30 jours pour vous payer. Votre facture doit indiquer les pénalités de retard et l’indemnité de 40 €.

La liste complète des mentions, en accès libre : https://margokit.com/fr/guides/{guide}

Margokit ajoute ces mentions et exporte vos factures en Factur-X, l’un des formats retenus par la réforme. La transmission par une plateforme agréée restera à prévoir de votre côté. L’essai Pro de 7 jours, sans carte bancaire, relance aussi vos clients en retard par e-mail, à votre place.

Une question sur une mention ? Répondez à ce message.

Margokit`,
    },
    {
      day: 8,
      subject: 'Un test simple sur votre dernier devis',
      body: `Bonjour,

C’est notre dernier message. Si vous voulez vous faire une idée, reprenez un devis récent dans Margokit : entrez vos prix, puis ce que chaque ligne vous a coûté. Vous verrez ce que ce projet vous a vraiment laissé.

C’est gratuit jusqu’à 3 documents par mois : https://margokit.com/fr

Si ce n’est pas le moment, nous ne vous écrirons plus. Bonne continuation,

Margokit`,
    },
  ],
};
