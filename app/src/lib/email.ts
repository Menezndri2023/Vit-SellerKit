import 'server-only';
import { publisherLine } from './brand';
import { env } from './env';
import { logSystemEvent } from '@/models/SystemEvent';

type Email = { to: string; subject: string; html: string; text: string; replyTo?: string; attachments?: { filename: string; content: Buffer }[]; headers?: Record<string, string> };

/** Sends through Resend's HTTP API. Without RESEND_API_KEY (local dev), prints the email instead. */
export async function sendEmail({ to, subject, html, text, replyTo, attachments, headers }: Email) {
  const { RESEND_API_KEY, EMAIL_FROM } = env();
  if (!RESEND_API_KEY) {
    console.info(`\n[email] to=${to}\nsubject=${subject}\n${text}\n${attachments?.length ? `attachments=${attachments.map((a) => a.filename).join(', ')}\n` : ''}`);
    return;
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: EMAIL_FROM,
      to,
      subject,
      html,
      text,
      reply_to: replyTo,
      attachments: attachments?.map((a) => ({ filename: a.filename, content: a.content.toString('base64') })),
      headers,
    }),
  });
  if (!res.ok) {
    const error = `Resend error ${res.status}: ${await res.text()}`;
    // Shown in Admin → Santé (the provider's message can quote an address: it is masked)
    await logSystemEvent({ kind: 'email', ok: false, error: error.replace(/[^\s"'<>@]+@[^\s"'<>]+/g, '•••') });
    throw new Error(error);
  }
  await logSystemEvent({ kind: 'email', ok: true });
}


const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Minimal branded layout: one message, one button. */
export function layout(title: string, body: string, button: { label: string; url: string }, footer: string, lang = 'en', unsubscribe?: { label: string; url: string }) {
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  return `<!doctype html><html lang="${lang}" dir="${dir}"><body dir="${dir}" style="margin:0;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#0f172a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:520px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px" cellpadding="0" cellspacing="0">
<tr><td style="padding:32px">
<div style="font-weight:800;font-size:18px"><span style="display:inline-block;background:#a3e635;border-radius:8px;padding:2px 9px;margin-right:8px">M</span>Margokit</div>
<h1 style="font-size:22px;margin:28px 0 12px">${escapeHtml(title)}</h1>
<p style="font-size:15px;line-height:1.6;color:#475569;margin:0 0 24px">${escapeHtml(body)}</p>
<a href="${escapeHtml(button.url)}" style="display:inline-block;background:#a3e635;color:#0f172a;font-weight:700;text-decoration:none;padding:12px 22px;border-radius:12px">${escapeHtml(button.label)}</a>
<p style="font-size:12px;color:#94a3b8;margin:28px 0 0">${escapeHtml(footer)}${unsubscribe ? ` <a href="${escapeHtml(unsubscribe.url)}" style="color:#64748b">${escapeHtml(unsubscribe.label)}</a>` : ''}</p>
</td></tr></table>
<p style="font-size:11px;color:#94a3b8;margin:16px 0 0">${escapeHtml(publisherLine(lang))}</p>
</td></tr></table></body></html>`;
}

const copy = {
  en: {
    verify: { subject: 'Confirm your email — Margokit', title: 'Confirm your email', body: 'Click the button below to confirm your email address and open your Margokit account.', button: 'Confirm my email' },
    reset: { subject: 'Reset your password — Margokit', title: 'Reset your password', body: 'Someone (hopefully you) asked to reset your Margokit password. This link expires in 1 hour.', button: 'Choose a new password' },
    footer: "If you didn't ask for this, you can ignore this email.",
  },
  ar: {
    verify: { subject: 'أكّد بريدك الإلكتروني — Margokit', title: 'أكّد بريدك الإلكتروني', body: 'انقر على الزر أدناه لتأكيد بريدك الإلكتروني وفتح حسابك في Margokit.', button: 'تأكيد بريدي' },
    reset: { subject: 'إعادة تعيين كلمة المرور — Margokit', title: 'إعادة تعيين كلمة المرور', body: 'طلب أحدهم (نتمنى أن تكون أنت) إعادة تعيين كلمة مرور حسابك في Margokit. تنتهي صلاحية هذا الرابط بعد ساعة.', button: 'اختيار كلمة مرور جديدة' },
    footer: 'إن لم تطلب ذلك، يمكنك تجاهل هذه الرسالة.',
  },
  fr: {
    verify: { subject: 'Confirme ton e-mail — Margokit', title: 'Confirme ton e-mail', body: 'Clique sur le bouton ci-dessous pour confirmer ton adresse e-mail et ouvrir ton compte Margokit.', button: 'Confirmer mon e-mail' },
    reset: { subject: 'Réinitialise ton mot de passe — Margokit', title: 'Réinitialise ton mot de passe', body: 'Quelqu’un (toi, on l’espère) a demandé à réinitialiser ton mot de passe Margokit. Ce lien expire dans 1 heure.', button: 'Choisir un nouveau mot de passe' },
    footer: 'Si tu n’es pas à l’origine de cette demande, ignore cet e-mail.',
  },
} as const;

const langOf = (locale: string | null | undefined) => (locale === 'fr' || locale === 'ar' ? locale : 'en');

export function authEmail(kind: 'verify' | 'reset', locale: string | null | undefined, to: string, url: string): Email {
  const lang = langOf(locale);
  const c = copy[lang];
  const k = c[kind];
  return {
    to,
    subject: k.subject,
    html: layout(k.title, k.body, { label: k.button, url }, c.footer, lang),
    text: `${k.title}\n\n${k.body}\n\n${url}\n\n${c.footer}`,
  };
}

const planCopy = {
  en: {
    j7: { subject: 'Your Margokit Pro access ends in 7 days', body: 'Your Pro access ends on {date}. Renew now to keep unlimited invoices without watermark.' },
    j1: { subject: 'Your Margokit Pro access ends tomorrow', body: 'Your Pro access ends on {date}. Renew now so your next invoices stay unlimited and without watermark.' },
    expired: { subject: 'Your Margokit Pro access has ended', body: 'Your Pro access ended on {date}. Your documents are safe; you are back on the free plan (3 documents per month).' },
    button: 'Renew Pro',
    trial: {
      j1: { subject: 'Your Margokit Pro trial ends tomorrow', body: 'Your 7-day Pro trial ends on {date}. Choose a plan (monthly, annual or lifetime) to keep unlimited invoices without watermark, automatic reminders and recurring invoices.' },
      expired: { subject: 'Your Margokit Pro trial has ended', body: 'Your Pro trial ended on {date}. Your documents are safe; you are on the free plan (3 documents per month). Go Pro whenever you need unlimited invoices again.' },
      button: 'Choose a plan',
    },
    footer: 'You receive this email because you have a Margokit account.',
  },
  ar: {
    j7: { subject: 'ينتهي وصولك إلى Margokit Pro بعد 7 أيام', body: 'ينتهي وصولك إلى Pro في {date}. جدّده الآن لتحتفظ بفواتير غير محدودة وبدون علامة.' },
    j1: { subject: 'ينتهي وصولك إلى Margokit Pro غدًا', body: 'ينتهي وصولك إلى Pro في {date}. جدّده الآن لتبقى فواتيرك القادمة غير محدودة وبدون علامة.' },
    expired: { subject: 'انتهى وصولك إلى Margokit Pro', body: 'انتهى وصولك إلى Pro في {date}. مستنداتك محفوظة، وقد عدت إلى الخطة المجانية (3 مستندات شهريًا).' },
    button: 'تجديد Pro',
    trial: {
      j1: { subject: 'تنتهي تجربتك لـ Margokit Pro غدًا', body: 'تنتهي تجربتك المجانية لـ Pro (7 أيام) في {date}. اختر خطة (شهرية أو سنوية أو مدى الحياة) لتحتفظ بفواتير غير محدودة وبدون علامة، والتذكيرات التلقائية والفواتير المتكررة.' },
      expired: { subject: 'انتهت تجربتك لـ Margokit Pro', body: 'انتهت تجربتك لـ Pro في {date}. مستنداتك محفوظة، وأنت الآن على الخطة المجانية (3 مستندات شهريًا). انتقل إلى Pro متى احتجت إلى فواتير غير محدودة من جديد.' },
      button: 'اختر خطة',
    },
    footer: 'تصلك هذه الرسالة لأن لديك حسابًا في Margokit.',
  },
  fr: {
    j7: { subject: 'Ton accès Margokit Pro se termine dans 7 jours', body: 'Ton accès Pro se termine le {date}. Renouvelle-le pour garder des factures illimitées et sans filigrane.' },
    j1: { subject: 'Ton accès Margokit Pro se termine demain', body: 'Ton accès Pro se termine le {date}. Renouvelle-le pour que tes prochaines factures restent illimitées et sans filigrane.' },
    expired: { subject: 'Ton accès Margokit Pro est terminé', body: 'Ton accès Pro s’est terminé le {date}. Tes documents sont conservés ; tu repasses au plan gratuit (3 documents par mois).' },
    button: 'Renouveler Pro',
    trial: {
      j1: { subject: 'Ton essai Margokit Pro se termine demain', body: 'Ton essai Pro de 7 jours se termine le {date}. Choisis une offre (mensuelle, annuelle ou à vie) pour garder les factures illimitées sans filigrane, les relances automatiques et les factures récurrentes.' },
      expired: { subject: 'Ton essai Margokit Pro est terminé', body: 'Ton essai Pro s’est terminé le {date}. Tes documents sont conservés ; tu es sur le plan gratuit (3 documents par mois). Passe à Pro dès que tu as de nouveau besoin de factures illimitées.' },
      button: 'Choisir une offre',
    },
    footer: 'Tu reçois cet e-mail car tu as un compte Margokit.',
  },
} as const;

export function planEmail(kind: 'j7' | 'j1' | 'expired', locale: string | null | undefined, to: string, date: Date, url: string, trial = false): Email {
  const lang = langOf(locale);
  const c = planCopy[lang];
  // The trial has its own wording ("choose a plan", not "renew"); it never gets the 7-day email
  const k = trial && kind !== 'j7' ? c.trial[kind] : c[kind];
  const button = trial ? c.trial.button : c.button;
  const body = k.body.replace('{date}', new Intl.DateTimeFormat(lang === 'ar' ? 'ar-u-nu-latn' : lang, { dateStyle: 'long' }).format(date));
  return { to, subject: k.subject, html: layout(k.subject, body, { label: button, url }, c.footer, lang), text: `${body}\n\n${url}` };
}

const reviewCopy = {
  en: { subject: 'Confirm your review — Margokit', title: 'Confirm your review', body: 'Thanks for your review of {kit}! Click the button to confirm it. We read every review before publishing it. This link is valid for 7 days.', button: 'Confirm my review', footer: "If you didn't write a review, ignore this email: nothing will be published." },
  ar: { subject: 'أكّد تقييمك — Margokit', title: 'أكّد تقييمك', body: 'شكرًا على تقييمك لـ {kit}! انقر على الزر لتأكيده. نقرأ كل تقييم قبل نشره. الرابط صالح لمدة 7 أيام.', button: 'تأكيد تقييمي', footer: 'إن لم تكتب تقييمًا، تجاهل هذه الرسالة: لن يُنشر شيء.' },
  fr: { subject: 'Confirme ton avis — Margokit', title: 'Confirme ton avis', body: 'Merci pour ton avis sur {kit} ! Clique sur le bouton pour le confirmer. On lit chaque avis avant de le publier. Ce lien est valable 7 jours.', button: 'Confirmer mon avis', footer: 'Si tu n’as pas écrit d’avis, ignore cet e-mail : rien ne sera publié.' },
} as const;

export function reviewConfirmEmail(locale: string | null | undefined, to: string, kitName: string, url: string): Email {
  const c = reviewCopy[langOf(locale)];
  const body = c.body.replace('{kit}', kitName);
  return { to, subject: c.subject, html: layout(c.title, body, { label: c.button, url }, c.footer, langOf(locale)), text: `${c.title}\n\n${body}\n\n${url}\n\n${c.footer}` };
}

/** Personal message written by the admin to one user: plain paragraphs, no button, replies go to the admin. */
export function personalEmail({ to, lang, subject, body, replyTo, unsubscribe }: { to: string; lang: 'fr' | 'en' | 'ar'; subject: string; body: string; replyTo: string; unsubscribe: string }): Email {
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const stop = { fr: 'Ne plus recevoir nos messages', en: 'Stop receiving our messages', ar: 'إيقاف رسائلنا' }[lang];
  const html = body
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 16px">${escapeHtml(p).replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}" style="color:#4d7c0f">${u}</a>`).replace(/\n/g, '<br>')}</p>`)
    .join('');
  return {
    to,
    subject,
    replyTo,
    html: `<!doctype html><html lang="${lang}" dir="${dir}"><body dir="${dir}" style="margin:0;padding:24px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#0f172a"><div style="max-width:560px">${html}<p style="font-size:12px;color:#64748b;margin:28px 0 0">${escapeHtml(publisherLine(lang))} · <a href="${escapeHtml(unsubscribe)}" style="color:#64748b">${stop}</a></p></div></body></html>`,
    text: `${body}\n\n${publisherLine(lang)}\n${stop}: ${unsubscribe}`,
    headers: { 'List-Unsubscribe': `<${unsubscribe}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  };
}

// ── Onboarding series (sent by the daily cron; one-click unsubscribe) ──────────────────────

export type OnboardingKind = 'first' | 'share' | 'pro';

const onboardingCopy = {
  fr: {
    first: { subject: 'Ta première facture en 2 minutes', title: 'Ta première facture en 2 minutes', body: 'Ton compte Margokit est prêt. Renseigne une fois ton entreprise, ajoute un client, puis crée ta facture : les totaux, la TVA et les mentions légales sont calculés pour toi. Le plan gratuit comprend 3 documents par mois.', button: 'Créer ma première facture', path: '/app' },
    share: { subject: 'Fais-toi payer plus vite', title: 'Fais-toi payer plus vite', body: 'Ajoute ton RIB et tes liens de paiement (Stripe, PayPal, Wise…) dans Paramètres : ils apparaissent sur chaque facture, avec un QR code de virement pour les factures en euros. Ensuite, envoie la facture par lien, e-mail ou WhatsApp, et suis ce qui est payé ou en retard.', button: 'Ajouter mes moyens de paiement', path: '/app/settings' },
    pro: { subject: 'Ce que Margokit Pro débloque', title: 'Ce que Margokit Pro débloque', body: 'Avec Pro, tu émets autant de devis, factures et avoirs que tu veux, sans la mention « Réalisé avec Margokit », et Margokit relance automatiquement tes clients en retard de paiement. Au mois sans engagement, à l’année, ou une fois pour toujours, au prix de ton pays. Paiement par carte, ou par un autre moyen si ta carte n’est pas acceptée.', button: 'Voir les offres Pro', path: '/activate' },
    footer: 'Tu reçois ces conseils de prise en main car tu as créé un compte Margokit.',
    unsubscribe: 'Ne plus recevoir ces conseils',
  },
  en: {
    first: { subject: 'Your first invoice in 2 minutes', title: 'Your first invoice in 2 minutes', body: 'Your Margokit account is ready. Fill in your business once, add a client, then create your invoice: totals, VAT and legal mentions are calculated for you. The free plan includes 3 documents per month.', button: 'Create my first invoice', path: '/app' },
    share: { subject: 'Get paid faster', title: 'Get paid faster', body: 'Add your bank details and payment links (Stripe, PayPal, Wise…) in Settings: they appear on every invoice, with a transfer QR code on euro invoices. Then send the invoice by link, email or WhatsApp, and track what is paid or overdue.', button: 'Add my payment methods', path: '/app/settings' },
    pro: { subject: 'What Margokit Pro unlocks', title: 'What Margokit Pro unlocks', body: 'With Pro, you issue as many quotes, invoices and credit notes as you want, without the “Made with Margokit” mention, and Margokit automatically reminds clients who pay late. Monthly with no commitment, yearly, or once and forever, at your country’s price. Pay by card, or another way if your card isn’t accepted.', button: 'See Pro plans', path: '/activate' },
    footer: 'You receive these getting-started tips because you created a Margokit account.',
    unsubscribe: 'Stop these tips',
  },
  ar: {
    first: { subject: 'فاتورتك الأولى في دقيقتين', title: 'فاتورتك الأولى في دقيقتين', body: 'حسابك في Margokit جاهز. املأ معلومات نشاطك مرة واحدة، أضف عميلًا، ثم أنشئ فاتورتك: المجاميع والضريبة والبيانات القانونية تُحسب لك. الخطة المجانية تشمل 3 مستندات شهريًا.', button: 'أنشئ فاتورتي الأولى', path: '/app' },
    share: { subject: 'احصل على أموالك أسرع', title: 'احصل على أموالك أسرع', body: 'أضف معلوماتك البنكية وروابط الدفع (Stripe وPayPal وWise…) في الإعدادات: تظهر في كل فاتورة، مع رمز QR للتحويل في الفواتير باليورو. ثم أرسل الفاتورة عبر رابط أو بريد إلكتروني أو واتساب، وتابع المدفوع والمتأخر.', button: 'أضف وسائل الدفع', path: '/app/settings' },
    pro: { subject: 'ما يتيحه لك Margokit Pro', title: 'ما يتيحه لك Margokit Pro', body: 'مع Pro، تصدر عددًا غير محدود من عروض الأسعار والفواتير والإشعارات الدائنة، بدون عبارة «Made with Margokit»، ويذكّر Margokit تلقائيًا عملاءك المتأخرين في الدفع. اشتراك شهري بدون التزام، أو سنوي، أو دفعة واحدة للأبد، بسعر بلدك. الدفع بالبطاقة، أو بوسيلة أخرى إذا لم تُقبل بطاقتك.', button: 'اطّلع على عروض Pro', path: '/activate' },
    footer: 'تصلك نصائح البدء هذه لأنك أنشأت حسابًا في Margokit.',
    unsubscribe: 'إيقاف هذه النصائح',
  },
} as const;

export function onboardingEmail(kind: OnboardingKind, locale: string | null | undefined, to: string, site: string, unsubscribeUrl: string): Email {
  const lang = langOf(locale);
  const c = onboardingCopy[lang];
  const k = c[kind];
  const url = `${site}/${lang}${k.path}?utm_source=email&utm_medium=onboarding&utm_campaign=${kind}`;
  return {
    to,
    subject: k.subject,
    html: layout(k.title, k.body, { label: k.button, url }, c.footer, lang, { label: c.unsubscribe, url: unsubscribeUrl }),
    text: `${k.title}\n\n${k.body}\n\n${url}\n\n${c.footer}\n${c.unsubscribe}: ${unsubscribeUrl}`,
    // One-click unsubscribe (RFC 8058), required by Gmail/Yahoo for bulk senders
    headers: { 'List-Unsubscribe': `<${unsubscribeUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  };
}

// ── Overdue invoice reminders (sent to the user's client, on behalf of the user) ─────────────

const reminderCopy = {
  fr: {
    subject: { 1: 'Rappel : facture {number} — {seller}', 7: 'Deuxième rappel : facture {number} — {seller}', 15: 'Dernier rappel : facture {number} — {seller}' },
    lead: { 1: 'Bonjour,', 7: 'Bonjour,', 15: 'Bonjour,' },
    body: {
      1: 'Sauf erreur de notre part, la facture {number} de {seller}, arrivée à échéance le {due}, n’est pas encore réglée. Reste à payer : {amount}. Vous pouvez la consulter et la régler en suivant le lien ci-dessous. Si le paiement a déjà été effectué, merci de ne pas tenir compte de ce message.',
      7: 'Nous revenons vers vous au sujet de la facture {number} de {seller}, échue depuis le {due}. Reste à payer : {amount}. Vous trouverez la facture et les moyens de paiement en suivant le lien ci-dessous. Si le paiement a déjà été effectué, merci de ne pas tenir compte de ce message.',
      15: 'Malgré nos précédents rappels, la facture {number} de {seller}, échue depuis le {due}, reste impayée. Reste à payer : {amount}. Merci de procéder au règlement ou de répondre à cet e-mail si vous rencontrez une difficulté.',
    },
    button: 'Voir la facture',
    footer: 'Message envoyé par Margokit pour le compte de {seller}. Pour toute question, répondez simplement à cet e-mail.',
  },
  en: {
    subject: { 1: 'Reminder: invoice {number} — {seller}', 7: 'Second reminder: invoice {number} — {seller}', 15: 'Final reminder: invoice {number} — {seller}' },
    lead: { 1: 'Hello,', 7: 'Hello,', 15: 'Hello,' },
    body: {
      1: 'Unless we are mistaken, invoice {number} from {seller}, due on {due}, has not been paid yet. Amount due: {amount}. You can view and pay it from the link below. If you have already paid, please disregard this message.',
      7: 'We are following up on invoice {number} from {seller}, due since {due}. Amount due: {amount}. The invoice and the payment options are available from the link below. If you have already paid, please disregard this message.',
      15: 'Despite our previous reminders, invoice {number} from {seller}, due since {due}, remains unpaid. Amount due: {amount}. Please settle it, or reply to this email if anything prevents you from doing so.',
    },
    button: 'View the invoice',
    footer: 'Message sent by Margokit on behalf of {seller}. For any question, simply reply to this email.',
  },
  es: {
    subject: { 1: 'Recordatorio: factura {number} — {seller}', 7: 'Segundo recordatorio: factura {number} — {seller}', 15: 'Último recordatorio: factura {number} — {seller}' },
    lead: { 1: 'Hola:', 7: 'Hola:', 15: 'Hola:' },
    body: {
      1: 'Salvo error por nuestra parte, la factura {number} de {seller}, con vencimiento el {due}, todavía no ha sido pagada. Importe pendiente: {amount}. Puede consultarla y pagarla desde el enlace siguiente. Si ya ha realizado el pago, por favor ignore este mensaje.',
      7: 'Le escribimos de nuevo en relación con la factura {number} de {seller}, vencida desde el {due}. Importe pendiente: {amount}. Encontrará la factura y las formas de pago en el enlace siguiente. Si ya ha realizado el pago, por favor ignore este mensaje.',
      15: 'A pesar de nuestros recordatorios anteriores, la factura {number} de {seller}, vencida desde el {due}, sigue pendiente de pago. Importe pendiente: {amount}. Le rogamos que proceda al pago o que responda a este correo si algo se lo impide.',
    },
    button: 'Ver la factura',
    footer: 'Mensaje enviado por Margokit en nombre de {seller}. Para cualquier pregunta, responda simplemente a este correo.',
  },
} as const;

export function reminderEmail(
  step: 1 | 7 | 15,
  lang: string,
  v: { to: string; seller: string; sellerEmail?: string; number: string; amount: string; due: string; url: string },
): Email {
  const l = lang === 'fr' || lang === 'es' ? lang : 'en';
  const c = reminderCopy[l];
  const fill = (s: string) => s.replaceAll('{number}', v.number).replaceAll('{seller}', v.seller).replaceAll('{amount}', v.amount).replaceAll('{due}', v.due);
  const subject = fill(c.subject[step]);
  const body = `${c.lead[step]} ${fill(c.body[step])}`;
  return {
    to: v.to,
    subject,
    html: layout(subject, body, { label: c.button, url: v.url }, fill(c.footer), l),
    text: `${body}\n\n${v.url}\n\n${fill(c.footer)}`,
    replyTo: v.sellerEmail,
  };
}

// ── Recurring invoices: a new draft is ready (to the user) ───────────────────────────────────

const recurringCopy = {
  fr: { subject: 'Ta facture récurrente est prête à émettre', body: 'Margokit a préparé le brouillon de ta facture récurrente{client}. Vérifie-le (lignes, dates, montants), puis émets-le et envoie-le à ton client.', button: 'Voir le brouillon', footer: 'Tu reçois cet e-mail car tu as programmé une facture récurrente dans Margokit.' },
  en: { subject: 'Your recurring invoice is ready to issue', body: 'Margokit prepared the draft of your recurring invoice{client}. Check it (lines, dates, amounts), then issue it and send it to your client.', button: 'Open the draft', footer: 'You receive this email because you scheduled a recurring invoice in Margokit.' },
  ar: { subject: 'فاتورتك المتكررة جاهزة للإصدار', body: 'أعدّ Margokit مسودة فاتورتك المتكررة{client}. تحقق منها (الأسطر والتواريخ والمبالغ)، ثم أصدرها وأرسلها إلى عميلك.', button: 'عرض المسودة', footer: 'تصلك هذه الرسالة لأنك برمجت فاتورة متكررة في Margokit.' },
} as const;

export function recurringReadyEmail(locale: string | null | undefined, to: string, clientName: string, url: string): Email {
  const lang = langOf(locale);
  const c = recurringCopy[lang];
  const client = clientName ? (lang === 'fr' ? ` pour ${clientName}` : lang === 'ar' ? ` لـ ${clientName}` : ` for ${clientName}`) : '';
  const body = c.body.replace('{client}', client);
  return { to, subject: c.subject, html: layout(c.subject, body, { label: c.button, url }, c.footer, lang), text: `${body}\n\n${url}` };
}

// ── Online payment received (to the user) ─────────────────────────────────────────────────────

const paidCopy = {
  fr: {
    subject: { full: 'Facture {number} payée en ligne', partial: 'Paiement reçu sur la facture {number}', pending: 'Paiement PayPal en attente sur la facture {number}' },
    body: { full: '{client} a payé la facture {number} en ligne : {amount}. L’argent est sur ton compte PayPal et la facture est marquée payée dans Margokit.', partial: '{client} a payé {amount} sur la facture {number}. L’argent est sur ton compte PayPal ; le paiement est enregistré dans Margokit.', pending: '{client} a payé {amount} sur la facture {number}, mais PayPal retient l’argent : ouvre ton compte PayPal pour accepter ce paiement (souvent une devise à accepter). Ensuite, enregistre-le dans Margokit depuis la facture.' },
    button: 'Voir la facture',
    footer: 'Tu reçois cet e-mail car tu as activé le paiement en ligne de tes factures.',
  },
  en: {
    subject: { full: 'Invoice {number} paid online', partial: 'Payment received on invoice {number}', pending: 'PayPal payment pending on invoice {number}' },
    body: { full: '{client} paid invoice {number} online: {amount}. The money is in your PayPal account and the invoice is marked paid in Margokit.', partial: '{client} paid {amount} on invoice {number}. The money is in your PayPal account; the payment is recorded in Margokit.', pending: '{client} paid {amount} on invoice {number}, but PayPal is holding the money: open your PayPal account to accept this payment (often a currency to accept). Then record it in Margokit from the invoice.' },
    button: 'Open the invoice',
    footer: 'You receive this email because you turned on online payment of your invoices.',
  },
  ar: {
    subject: { full: 'تم دفع الفاتورة {number} عبر الإنترنت', partial: 'تم استلام دفعة على الفاتورة {number}', pending: 'دفعة PayPal معلقة على الفاتورة {number}' },
    body: { full: 'دفع {client} الفاتورة {number} عبر الإنترنت: {amount}. المبلغ في حسابك على PayPal والفاتورة مسجلة كمدفوعة في Margokit.', partial: 'دفع {client} مبلغ {amount} على الفاتورة {number}. المبلغ في حسابك على PayPal والدفعة مسجلة في Margokit.', pending: 'دفع {client} مبلغ {amount} على الفاتورة {number}، لكن PayPal يحتفظ بالمبلغ: افتح حسابك على PayPal لقبول هذه الدفعة (غالبا عملة يجب قبولها). بعد ذلك سجّلها في Margokit من الفاتورة.' },
    button: 'عرض الفاتورة',
    footer: 'تصلك هذه الرسالة لأنك فعّلت الدفع عبر الإنترنت لفواتيرك.',
  },
} as const;

export function paymentReceivedEmail(locale: string | null | undefined, to: string, v: { number: string; client: string; amount: string; fullyPaid: boolean; pending?: boolean; url: string }): Email {
  const lang = langOf(locale);
  const c = paidCopy[lang];
  const kind = v.pending ? 'pending' : v.fullyPaid ? 'full' : 'partial';
  const fill = (s: string) => s.replaceAll('{number}', v.number).replaceAll('{client}', v.client || (lang === 'fr' ? 'Ton client' : lang === 'ar' ? 'عميلك' : 'Your client')).replaceAll('{amount}', v.amount);
  const subject = fill(c.subject[kind]);
  const body = fill(c.body[kind]);
  return { to, subject, html: layout(subject, body, { label: c.button, url: v.url }, c.footer, lang), text: `${body}\n\n${v.url}` };
}

// ── Newsletter (opt-in subscribers only; one-click unsubscribe) ───────────────────────────

export type NewsletterContent = {
  lang: 'fr' | 'en' | 'ar';
  subject: string;
  /** Inbox preview line (hidden in the body) */
  preview: string;
  /** Plain text: blank line = new paragraph, lines starting with "- " = list, **bold**, [text](https://…) */
  body: string;
  button: { label: string; url: string };
  signature: string;
};

const newsletterFooter = {
  fr: { why: 'Tu reçois cet e-mail car tu as accepté de recevoir les nouveautés de Margokit.', unsubscribe: 'Se désinscrire' },
  en: { why: 'You receive this email because you agreed to receive Margokit news.', unsubscribe: 'Unsubscribe' },
  ar: { why: 'تصلك هذه الرسالة لأنك وافقت على تلقي مستجدات Margokit.', unsubscribe: 'إلغاء الاشتراك' },
} as const;

/** Escapes, then turns **bold** into <strong>. */
const inline = (s: string) =>
  escapeHtml(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong style="color:#0f172a">$1</strong>')
    // [text](https://…) — https links only
    .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2" style="color:#4d7c0f;font-weight:600">$1</a>');

/** A [placeholder] left in a text (brackets not followed by a link): the send is refused. */
export const hasPlaceholder = (s: string) => /\[[^\]]*\](?!\()/.test(s);

export function newsletterBodyHtml(body: string): string {
  return body
    .trim()
    .split(/\n\s*\n/)
    .map((block) => {
      const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
      if (lines.length && lines.every((l) => /^[-•]\s+/.test(l))) {
        return `<ul style="font-size:15px;line-height:1.6;color:#475569;margin:0 0 16px;padding-inline-start:20px">${lines.map((l) => `<li style="margin:0 0 6px">${inline(l.replace(/^[-•]\s+/, ''))}</li>`).join('')}</ul>`;
      }
      return `<p style="font-size:15px;line-height:1.6;color:#475569;margin:0 0 16px">${lines.map(inline).join('<br>')}</p>`;
    })
    .join('');
}

export function newsletterEmail(c: NewsletterContent, to: string, site: string, unsubscribeUrl: string): Email {
  const f = newsletterFooter[c.lang];
  const dir = c.lang === 'ar' ? 'rtl' : 'ltr';
  const html = `<!doctype html><html lang="${c.lang}" dir="${dir}"><body dir="${dir}" style="margin:0;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#0f172a">
<div style="display:none;max-height:0;overflow:hidden">${escapeHtml(c.preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:560px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px" cellpadding="0" cellspacing="0">
<tr><td style="padding:32px">
<div style="font-weight:800;font-size:18px;margin:0 0 28px"><span style="display:inline-block;background:#a3e635;border-radius:8px;padding:2px 9px;margin-inline-end:8px">M</span>Margokit</div>
${newsletterBodyHtml(c.body)}
<a href="${escapeHtml(c.button.url)}" style="display:inline-block;background:#a3e635;color:#0f172a;font-weight:700;text-decoration:none;padding:12px 22px;border-radius:12px;margin:8px 0 24px">${escapeHtml(c.button.label)}</a>
${newsletterBodyHtml(c.signature)}
<p style="font-size:12px;color:#94a3b8;margin:28px 0 0;border-top:1px solid #e2e8f0;padding-top:16px">${escapeHtml(f.why)} <a href="${escapeHtml(unsubscribeUrl)}" style="color:#64748b">${escapeHtml(f.unsubscribe)}</a></p>
</td></tr></table>
<p style="font-size:11px;color:#94a3b8;margin:16px 0 0">${escapeHtml(publisherLine(c.lang))} · <a href="${escapeHtml(site)}" style="color:#94a3b8">margokit.com</a></p>
</td></tr></table></body></html>`;
  const plain = (s: string) => s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '$1 : $2').trim();
  return {
    to,
    subject: c.subject,
    html,
    text: `${plain(c.body)}\n\n${c.button.label} : ${c.button.url}\n\n${plain(c.signature)}\n\n${f.why}\n${f.unsubscribe} : ${unsubscribeUrl}`,
    headers: { 'List-Unsubscribe': `<${unsubscribeUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  };
}
