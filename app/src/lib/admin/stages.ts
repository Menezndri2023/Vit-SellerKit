/**
 * Where an account stands on the way from sign-up to paying, and the message that helps it forward.
 * Pure (unit-tested): the figures come from lib/admin/people.ts.
 */
export const USER_STAGES = ['unverified', 'empty', 'ready', 'invoicing', 'paying'] as const;
export type UserStage = (typeof USER_STAGES)[number];

export const USER_STAGE_LABEL: Record<UserStage, string> = {
  unverified: 'E-mail à confirmer',
  empty: 'Compte vide',
  ready: 'Prêt, sans facture',
  invoicing: 'Facture émise',
  paying: 'Client Pro',
};

export type UserFacts = { verified: boolean; hasProfile: boolean; drafts: number; issued: number; paying: boolean };

export function stageOf(f: UserFacts): UserStage {
  if (f.paying) return 'paying';
  if (f.issued > 0) return 'invoicing';
  if (!f.verified) return 'unverified';
  return f.hasProfile || f.drafts > 0 ? 'ready' : 'empty';
}

const DAY = 86_400_000;

/** Worth a personal message today: stuck for 2 to 45 days, reachable, and not written to in the last 14 days. */
export function needsHelp(u: { stage: UserStage; createdAt: Date; optOut: boolean; lastEmailAt: Date | null }, now = new Date()): boolean {
  if (u.optOut || (u.stage !== 'empty' && u.stage !== 'ready')) return false;
  const age = (now.getTime() - u.createdAt.getTime()) / DAY;
  if (age < 2 || age > 45) return false;
  return !u.lastEmailAt || now.getTime() - u.lastEmailAt.getTime() > 14 * DAY;
}

type Lang = 'fr' | 'en' | 'ar';
/** Ready-made message for a stage, in the user's language: the owner reads it, changes it, then sends it. */
export function messageFor(stage: UserStage, lang: Lang, name: string, site: string): { subject: string; body: string } | null {
  const first = name.trim().split(/\s+/)[0] || '';
  const base = `${site}/${lang}/app`;
  const T = {
    empty: {
      fr: { subject: 'Un coup de main pour ta première facture ?', body: `Bonjour ${first},\n\nTu as créé ton compte Margokit, merci ! Il te manque juste les informations de ton entreprise pour faire ta première facture. Compte 2 minutes : ${base}/settings\n\nQuelque chose te bloque ? Réponds simplement à cet e-mail, je t’aide moi-même.` },
      en: { subject: 'A hand with your first invoice?', body: `Hello ${first},\n\nThank you for creating your Margokit account! Only your business details are missing to make your first invoice. It takes about 2 minutes: ${base}/settings\n\nIs something in the way? Just reply to this email and I will help you myself.` },
      ar: { subject: 'هل تحتاج مساعدة في فاتورتك الأولى؟', body: `مرحباً ${first}،\n\nشكراً لإنشاء حسابك على Margokit! تنقصك فقط بيانات نشاطك لإنشاء أول فاتورة. دقيقتان تكفيان: ${base}/settings\n\nهل يعيقك شيء؟ يكفي أن ترد على هذه الرسالة وسأساعدك بنفسي.` },
    },
    ready: {
      fr: { subject: 'Ta première facture est à deux clics', body: `Bonjour ${first},\n\nTon entreprise est enregistrée sur Margokit : il ne reste qu’à créer ta facture et à l’émettre. C’est ici : ${base}/documents/new?type=invoice\n\nSi une information te manque ou si un message te bloque, réponds à cet e-mail avec une capture : je regarde avec toi.` },
      en: { subject: 'Your first invoice is two clicks away', body: `Hello ${first},\n\nYour business is saved in Margokit: all that is left is to create your invoice and issue it. Here: ${base}/documents/new?type=invoice\n\nIf something is missing or a message stops you, reply with a screenshot and I will look at it with you.` },
      ar: { subject: 'فاتورتك الأولى على بُعد نقرتين', body: `مرحباً ${first}،\n\nبيانات نشاطك محفوظة على Margokit: لم يبق إلا إنشاء فاتورتك وإصدارها من هنا: ${base}/documents/new?type=invoice\n\nإذا أوقفتك رسالة أو نقصتك معلومة، رد على هذا البريد مع صورة للشاشة وسأراجعها معك.` },
    },
    invoicing: {
      fr: { subject: 'Que penses-tu de Margokit ?', body: `Bonjour ${first},\n\nTu as émis ta première facture avec Margokit, bravo ! Qu’est-ce qui t’a plu, et qu’est-ce qui t’a gêné ? Une phrase suffit : tes réponses décident de la suite.\n\nMerci d’avance.` },
      en: { subject: 'What do you think of Margokit?', body: `Hello ${first},\n\nYou issued your first invoice with Margokit, well done! What did you like, and what got in your way? One sentence is enough: your answers decide what comes next.\n\nThank you.` },
      ar: { subject: 'ما رأيك في Margokit؟', body: `مرحباً ${first}،\n\nأصدرت أول فاتورة لك على Margokit، أحسنت! ما الذي أعجبك وما الذي أزعجك؟ جملة واحدة تكفي: إجاباتك تحدد الخطوات القادمة.\n\nشكراً لك.` },
    },
    paying: {
      fr: { subject: 'Merci d’utiliser Margokit Pro', body: `Bonjour ${first},\n\nMerci d’utiliser Margokit Pro. Y a-t-il une chose que tu aimerais voir arriver, ou qui te fait encore perdre du temps ?\n\nRéponds à cet e-mail, je lis tout.` },
      en: { subject: 'Thank you for using Margokit Pro', body: `Hello ${first},\n\nThank you for using Margokit Pro. Is there something you would like to see, or that still costs you time?\n\nReply to this email, I read everything.` },
      ar: { subject: 'شكراً لاستخدامك Margokit Pro', body: `مرحباً ${first}،\n\nشكراً لاستخدامك Margokit Pro. هل هناك ميزة تتمنى إضافتها أو شيء ما زال يضيع وقتك؟\n\nرد على هذا البريد، أقرأ كل الرسائل.` },
    },
  };
  return stage === 'unverified' ? null : T[stage][lang];
}
