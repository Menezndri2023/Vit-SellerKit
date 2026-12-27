/**
 * The two Google Sheets products (sold on Gumroad). Facts follow marketing/gumroad/*.md: change both together.
 * Prices are the public Gumroad prices in USD; Gumroad may show less (purchasing power parity).
 */
export type PackLang = 'fr' | 'en' | 'ar';
type Text = {
  name: string;
  title: string;
  lead: string;
  description: string;
  points: string[];
  screens: { img: string; title: string; text: string }[];
  included: string[];
  faq: { q: string; a: string }[];
};
export type Pack = { slug: 'seller-pack' | 'tracker'; usd: number; tabs: number; kit: 'pack' | 'tracker'; text: Record<PackLang, Text> };

/** The sheets exist in French and English: Arabic readers see the English screens. */
export const screenUrl = (img: string, lang: PackLang) => `/packs/${img}-${lang === 'fr' ? 'fr' : 'en'}.webp`;

const faqCommon = {
  fr: [
    { q: 'Il me faut Excel ?', a: 'Non. Tout fonctionne dans Google Sheets, avec un compte Google gratuit, sur ordinateur et sur téléphone.' },
    { q: 'C’est un abonnement ?', a: 'Non. Tu paies une fois, le fichier est à toi, et les mises à jour sont gratuites.' },
    { q: 'Ma carte est refusée, comment faire ?', a: 'Écris-nous sur WhatsApp : au Maroc et ailleurs, on trouve avec toi un paiement local.' },
    { q: 'Et si ça ne me convient pas ?', a: 'Écris-nous sous 14 jours : remboursement complet.' },
  ],
  en: [
    { q: 'Do I need Excel?', a: 'No. Everything runs in Google Sheets with a free Google account, on computer and phone.' },
    { q: 'Is it a subscription?', a: 'No. You pay once, the file is yours, and updates are free.' },
    { q: 'My card is declined, what can I do?', a: 'Write to us on WhatsApp: in Morocco and elsewhere, we find a local payment with you.' },
    { q: 'What if it is not for me?', a: 'Write to us within 14 days for a full refund.' },
  ],
  ar: [
    { q: 'هل أحتاج إلى Excel؟', a: 'لا. كل شيء يعمل في Google Sheets بحساب Google مجاني، على الحاسوب والهاتف.' },
    { q: 'هل هو اشتراك؟', a: 'لا. تدفع مرة واحدة، والملف لك، والتحديثات مجانية.' },
    { q: 'بأي لغة الملف؟', a: 'الملف متوفر بالفرنسية والإنجليزية، مع نسخة خاصة بالمغرب (بالفرنسية وبالدرهم).' },
    { q: 'بطاقتي مرفوضة، ما الحل؟', a: 'راسلنا على واتساب: نجد معك طريقة دفع محلية.' },
    { q: 'وإن لم يناسبني؟', a: 'راسلنا خلال 14 يوماً لاسترداد كامل المبلغ.' },
  ],
};

export const PACKS: Pack[] = [
  {
    slug: 'seller-pack',
    usd: 34,
    tabs: 11,
    kit: 'pack',
    text: {
      fr: {
        name: 'Pack Vendeur',
        title: 'Vois quelles pubs te rapportent vraiment',
        lead: 'Tes commandes, ta pub, ton contenu et ta trésorerie dans un seul Google Sheet, avec ton vrai bénéfice : colis refusés compris.',
        description: 'Google Sheets pour vendeurs en ligne : bénéfice réel par commande et par campagne, stock, contenu, trésorerie, budget et calculateur de prix. 11 onglets, en français et en anglais.',
        points: ['Bénéfice réel par campagne', 'Colis refusés comptés', 'Prix calculés avant de vendre'],
        screens: [
          { img: 'pack-ads', title: 'Publicité : rentable ou pas', text: 'Une ligne par campagne. Le ROAS ne suffit pas : tu vois le bénéfice réel, avec un verdict clair.' },
          { img: 'pack-dashboard', title: 'Tout ton business sur un écran', text: 'Chiffre d’affaires, bénéfice net, bénéfice après pub, trésorerie, taux de livraison, stock.' },
          { img: 'pack-pricing', title: 'Le bon prix avant de lancer', text: 'Saisis tes coûts : prix minimum, prix pour 30 % ou 50 % de marge, coût pub maximum par commande.' },
          { img: 'pack-budget', title: 'Budget et trésorerie', text: 'Un budget par catégorie, ce qui est dépensé, ce qu’il reste, et une alerte à 80 %.' },
        ],
        included: ['Tout le Tracker Commandes & Stock', '5 onglets en plus : Publicité, Contenu, Trésorerie, Budget, Calculateur de prix', '3 versions : France (€), Maroc (MAD), anglais ($)', 'Données d’exemple et mode d’emploi', 'Paiement unique, mises à jour gratuites'],
        faq: [
          { q: 'Il se connecte à mon compte publicitaire ?', a: 'Non. Tu recopies 2 chiffres par campagne (dépense et commandes) : environ 1 minute par semaine.' },
          { q: 'J’ai déjà le Tracker, je paie deux fois ?', a: 'Non. Le code UPGRADE, sur ta page d’achat du Tracker, déduit son prix.' },
          ...faqCommon.fr,
        ],
      },
      en: {
        name: 'Seller Pack',
        title: 'See which ads really make you money',
        lead: 'Your orders, ads, content and cash in one Google Sheet, with your real profit: refused parcels included.',
        description: 'Google Sheets for online sellers: real profit per order and per campaign, stock, content, cash, budget and price calculator. 11 tabs, in English and French.',
        points: ['Real profit per campaign', 'Refused parcels counted', 'Prices worked out before you sell'],
        screens: [
          { img: 'pack-ads', title: 'Ads: profitable or not', text: 'One line per campaign. ROAS is not enough: you see the real profit, with a clear verdict.' },
          { img: 'pack-dashboard', title: 'Your whole business on one screen', text: 'Revenue, net profit, profit after ads, cash, delivery rate, stock.' },
          { img: 'pack-pricing', title: 'The right price before you launch', text: 'Enter your costs: minimum price, price for a 30% or 50% margin, maximum ad cost per order.' },
          { img: 'pack-budget', title: 'Budget and cash', text: 'A budget per category, what is spent, what is left, and an alert at 80%.' },
        ],
        included: ['Everything in the Order & Inventory Tracker', '5 more tabs: Ads, Content, Cash, Budget, Price calculator', '3 versions: English ($), France (€), Morocco (MAD)', 'Sample data and step-by-step guide', 'One-time payment, free updates'],
        faq: [
          { q: 'Does it connect to my ads account?', a: 'No. You copy 2 numbers per campaign (spend and orders): about 1 minute a week.' },
          { q: 'I already have the Tracker, do I pay twice?', a: 'No. The UPGRADE code, on your Tracker purchase page, takes its price off.' },
          ...faqCommon.en,
        ],
      },
      ar: {
        name: 'حزمة البائع',
        title: 'اعرف أي الإعلانات تربحك فعلاً',
        lead: 'طلباتك وإعلاناتك ومحتواك وسيولتك في ملف Google Sheets واحد، مع ربحك الحقيقي: الطرود المرفوضة محسوبة.',
        description: 'ملف Google Sheets للبائعين عبر الإنترنت: الربح الحقيقي لكل طلب ولكل حملة، المخزون، المحتوى، السيولة، الميزانية وحاسبة الأسعار. 11 تبويباً، بالفرنسية والإنجليزية.',
        points: ['الربح الحقيقي لكل حملة', 'الطرود المرفوضة محسوبة', 'السعر المناسب قبل البيع'],
        screens: [
          { img: 'pack-ads', title: 'الإعلانات: مربحة أم لا', text: 'سطر لكل حملة. ROAS وحده لا يكفي: ترى الربح الحقيقي مع حكم واضح.' },
          { img: 'pack-dashboard', title: 'نشاطك كله في شاشة واحدة', text: 'المبيعات، صافي الربح، الربح بعد الإعلانات، السيولة، نسبة التسليم والمخزون.' },
          { img: 'pack-pricing', title: 'السعر المناسب قبل الإطلاق', text: 'أدخل تكاليفك: السعر الأدنى، سعر هامش 30% أو 50%، وأقصى تكلفة إعلان لكل طلب.' },
          { img: 'pack-budget', title: 'الميزانية والسيولة', text: 'ميزانية لكل فئة، ما صُرف وما تبقى، وتنبيه عند 80%.' },
        ],
        included: ['كل ما في متتبّع الطلبات والمخزون', '5 تبويبات إضافية: الإعلانات، المحتوى، السيولة، الميزانية، حاسبة الأسعار', '3 نسخ: المغرب (بالدرهم)، فرنسا (€)، الإنجليزية ($)', 'بيانات تجريبية ودليل استخدام', 'دفعة واحدة وتحديثات مجانية'],
        faq: [{ q: 'هل يتصل بحسابي الإعلاني؟', a: 'لا. تنسخ رقمين لكل حملة (المصروف وعدد الطلبات): نحو دقيقة في الأسبوع.' }, ...faqCommon.ar],
      },
    },
  },
  {
    slug: 'tracker',
    usd: 12,
    tabs: 6,
    kit: 'tracker',
    text: {
      fr: {
        name: 'Tracker Commandes & Stock',
        title: 'Ton vrai bénéfice sur chaque commande',
        lead: 'Note une commande en 10 secondes : le Google Sheet calcule ton bénéfice, met ton stock à jour et repère les clients qui refusent leurs colis.',
        description: 'Google Sheets pour suivre commandes, stock et clients, avec le bénéfice réel de chaque commande, livraison, frais et colis refusés compris. En français et en anglais.',
        points: ['Bénéfice calculé tout seul', 'Stock à jour', 'Clients à risque signalés'],
        screens: [
          { img: 'tracker-orders', title: 'Une ligne par commande', text: 'La couleur suit le statut et le bénéfice s’affiche tout seul. Un colis refusé montre ce qu’il t’a coûté.' },
          { img: 'tracker-dashboard', title: 'Un tableau de bord toujours à jour', text: 'Bénéfice net, taux de livraison, panier moyen, meilleur canal, meilleur produit.' },
          { img: 'tracker-customers', title: 'Tes clients fidèles et ceux à risque', text: 'Deux colis refusés : le client est signalé, tu peux lui demander un acompte.' },
        ],
        included: ['6 onglets : tableau de bord, commandes, produits, clients, paramètres, mode d’emploi', '3 versions : France (€), Maroc (MAD), anglais ($)', 'Données d’exemple pour comprendre en 1 minute', 'Paiement unique, mises à jour gratuites'],
        faq: [
          { q: 'Il se connecte à Shopify ou YouCan ?', a: 'Non. Tu saisis chaque commande (environ 10 secondes). C’est pour ça qu’il marche aussi pour Instagram, WhatsApp et le paiement à la livraison.' },
          { q: 'Et si je veux le Pack Vendeur plus tard ?', a: 'Le code UPGRADE, sur ta page d’achat, déduit le prix du Tracker.' },
          ...faqCommon.fr,
        ],
      },
      en: {
        name: 'Order & Inventory Tracker',
        title: 'Your real profit on every order',
        lead: 'Log an order in 10 seconds: the Google Sheet works out your profit, updates your stock and flags customers who refuse parcels.',
        description: 'Google Sheets to track orders, stock and customers, with the real profit of each order: shipping, fees and refused parcels included. In English and French.',
        points: ['Profit calculated for you', 'Stock always up to date', 'Risky customers flagged'],
        screens: [
          { img: 'tracker-orders', title: 'One line per order', text: 'The colour follows the status and the profit appears by itself. A refused parcel shows what it cost you.' },
          { img: 'tracker-dashboard', title: 'A dashboard that stays up to date', text: 'Net profit, delivery rate, average order, best channel, best product.' },
          { img: 'tracker-customers', title: 'Loyal customers and risky ones', text: 'Two refused parcels: the customer is flagged, so you can ask for a deposit.' },
        ],
        included: ['6 tabs: dashboard, orders, products, customers, settings, guide', '3 versions: English ($), France (€), Morocco (MAD)', 'Sample data to understand it in 1 minute', 'One-time payment, free updates'],
        faq: [
          { q: 'Does it connect to Shopify or Etsy?', a: 'No. You enter each order (about 10 seconds). That is why it also works for Instagram, WhatsApp and cash on delivery.' },
          { q: 'What if I want the Seller Pack later?', a: 'The UPGRADE code, on your purchase page, takes the Tracker price off.' },
          ...faqCommon.en,
        ],
      },
      ar: {
        name: 'متتبّع الطلبات والمخزون',
        title: 'ربحك الحقيقي في كل طلب',
        lead: 'سجّل الطلب في 10 ثوانٍ: يحسب الملف ربحك، ويحدّث مخزونك، ويشير إلى العملاء الذين يرفضون الطرود.',
        description: 'ملف Google Sheets لتتبّع الطلبات والمخزون والعملاء، مع الربح الحقيقي لكل طلب: الشحن والعمولات والطرود المرفوضة محسوبة. بالفرنسية والإنجليزية.',
        points: ['الربح يُحسب تلقائياً', 'مخزون محدّث', 'تنبيه للعملاء كثيري الرفض'],
        screens: [
          { img: 'tracker-orders', title: 'سطر لكل طلب', text: 'اللون يتبع الحالة والربح يظهر وحده. الطرد المرفوض يبيّن ما كلّفك.' },
          { img: 'tracker-dashboard', title: 'لوحة محدّثة دائماً', text: 'صافي الربح، نسبة التسليم، متوسط الطلب، أفضل قناة وأفضل منتج.' },
          { img: 'tracker-customers', title: 'العملاء الأوفياء والعملاء كثيرو الرفض', text: 'بعد طردين مرفوضين يُشار إلى العميل، فتطلب منه عربوناً.' },
        ],
        included: ['6 تبويبات: اللوحة، الطلبات، المنتجات، العملاء، الإعدادات، الدليل', '3 نسخ: المغرب (بالدرهم)، فرنسا (€)، الإنجليزية ($)', 'بيانات تجريبية للفهم في دقيقة', 'دفعة واحدة وتحديثات مجانية'],
        faq: [{ q: 'هل يتصل بـ Shopify أو YouCan؟', a: 'لا. تُدخل كل طلب بنفسك (نحو 10 ثوانٍ)، لذلك يصلح أيضاً لإنستغرام وواتساب والدفع عند التسليم.' }, ...faqCommon.ar],
      },
    },
  },
];

export const packLang = (locale: string): PackLang => (locale === 'fr' || locale === 'ar' ? locale : 'en');
export const findPack = (slug: string) => PACKS.find((p) => p.slug === slug);
