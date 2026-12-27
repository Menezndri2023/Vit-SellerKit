/** Starting text of a prospecting campaign: edited by the admin before anything is sent. */
export const OUTREACH_TEMPLATE = {
  name: 'Studios créatifs — France',
  steps: [
    {
      day: 0,
      subject: 'Ce qu’il vous reste sur chaque projet',
      body: `Bonjour,

{accroche}

Je m’appelle Manasse et je développe Margokit, un outil de devis et de factures pour indépendants. Sur chaque ligne, vous notez ce qu’elle vous coûte, et vous voyez ce que vous gardez. Votre client ne le voit jamais.

Le compte gratuit permet 3 documents par mois : https://margokit.com/fr

Est-ce un sujet chez vous, ou votre outil actuel suffit ?

Manasse
Margokit`,
    },
    {
      day: 5,
      subject: 'Les mentions à vérifier sur une facture',
      body: `Bonjour,

Je vous laisse quelque chose d’utile, même si vous gardez votre outil : la liste des mentions obligatoires sur une facture en France, avec celles qui arrivent avec la réforme.

https://margokit.com/fr/guides/{guide}

Si une ligne n’est pas claire, répondez-moi, je regarde avec vous.

Manasse`,
    },
    {
      day: 8,
      subject: 'Je m’arrête là',
      body: `Bonjour,

C’est mon dernier message. Si un jour vous voulez voir ce que vous gardez sur chaque projet, Margokit est gratuit jusqu’à 3 documents par mois : https://margokit.com/fr

Bonne continuation,
Manasse`,
    },
  ],
};
