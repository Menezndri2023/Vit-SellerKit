/** Rules of the prospecting campaigns. Pure and unit-tested: the sending itself is in outreach.ts. */
const DAY = 86_400_000;

export const CAMPAIGN_STATUS = { draft: { label: 'Brouillon', tone: 'muted' }, active: { label: 'En cours', tone: 'good' }, paused: { label: 'En pause', tone: 'warn' } } as const;

/**
 * Countries where a business may be emailed without prior consent, if the subject relates to its work and it can
 * refuse at any time. Morocco, for instance, requires consent and a prior declaration (law 09-08, art. 10).
 */
export const OPT_OUT_COUNTRIES = ['FR'];

/** Published business addresses (contact@, bonjour@…): never someone's personal or named address. */
const GENERIC = ['contact', 'contactpro', 'hello', 'bonjour', 'info', 'infos', 'studio', 'agence', 'pro', 'atelier', 'production', 'prod', 'bureau', 'accueil'];
const FREE_MAIL = /^(gmail|googlemail|hotmail|outlook|live|yahoo|icloud|orange|wanadoo|free|sfr|laposte|gmx|proton(mail)?)\./i;
export function isBusinessAddress(email: string | null | undefined): boolean {
  const [local, domain] = (email ?? '').trim().toLowerCase().split('@');
  return Boolean(domain && /^[^\s@]+\.[a-z]{2,}$/.test(domain) && !FREE_MAIL.test(domain) && GENERIC.includes(local));
}

type Target = { channel?: string | null; contact?: string | null; country?: string | null; stage?: string | null; optedOut?: boolean | null; message?: string | null };
/** Why a prospect can't join a campaign (null: it can). */
export function blockedReason(p: Target): string | null {
  if (p.optedOut) return 'a refusé d’être contacté';
  if (p.channel !== 'email') return 'pas d’adresse e-mail';
  if (!OPT_OUT_COUNTRIES.includes(p.country ?? '')) return 'accord préalable obligatoire dans son pays';
  if (!isBusinessAddress(p.contact)) return 'adresse personnelle ou nominative';
  if (p.stage !== 'new') return 'déjà contacté';
  if (!p.message?.trim()) return 'phrase d’accroche manquante';
  return null;
}

export type Step = { day?: number | null; subject?: string | null; body?: string | null };
/** Index of the message to send now, or null. `sent`: number already sent. */
export function dueStep(p: { sent: number; lastSentAt?: Date | null }, steps: Step[], now: Date): number | null {
  if (p.sent >= steps.length) return null;
  if (p.sent === 0) return 0;
  if (!p.lastSentAt) return null;
  return now.getTime() - p.lastSentAt.getTime() >= Math.max(2, steps[p.sent].day ?? 5) * DAY - DAY / 4 ? p.sent : null;
}

/** Monday to Friday, once the campaign's first day has come. */
export const sendingDay = (startAt: Date, now: Date) => now >= startAt && now.getUTCDay() >= 1 && now.getUTCDay() <= 5;

export const VARIABLES = ['accroche', 'nom', 'ville', 'guide'] as const;
/** Campaigns speak for Margokit: an opener written in the first person, for a message sent by hand, is adapted. */
export function render(text: string, p: { name: string; city?: string | null; message?: string | null }): string {
  const values: Record<string, string> = { accroche: (p.message?.trim() ?? '').replace(/^J[’']ai vu\b/, 'Nous avons vu'), nom: p.name, ville: p.city ?? '', guide: 'facture-france-mentions-obligatoires' };
  return text.replace(/\{(\w+)\}/g, (all, k: string) => values[k] ?? all);
}
export const unknownVariables = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).filter((k) => !(VARIABLES as readonly string[]).includes(k));
