import { normalizeHeader, parseCsv } from '../csv';

export const PROSPECT_KINDS = ['seller', 'freelance', 'agency', 'other'] as const;
export const PROSPECT_TARGETS = ['packs', 'pro'] as const;
export const CHANNELS = ['whatsapp', 'instagram', 'facebook', 'linkedin', 'email', 'website', 'other'] as const;
export const PROSPECT_STAGES = ['new', 'contacted', 'replied', 'trial', 'won', 'lost'] as const;
export type Channel = (typeof CHANNELS)[number];
export type ProspectStage = (typeof PROSPECT_STAGES)[number];

export const KIND_LABEL: Record<(typeof PROSPECT_KINDS)[number], string> = { seller: 'Vendeur en ligne', freelance: 'Freelance', agency: 'Agence / PME', other: 'Autre' };
export const TARGET_LABEL: Record<(typeof PROSPECT_TARGETS)[number], string> = { packs: 'Packs Google Sheets', pro: 'Margokit Pro' };
export const CHANNEL_LABEL: Record<Channel, string> = { whatsapp: 'WhatsApp', instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn', email: 'E-mail', website: 'Site web', other: 'Autre' };
export const STAGE_LABEL: Record<ProspectStage, string> = { new: 'À contacter', contacted: 'Contacté', replied: 'A répondu', trial: 'En essai', won: 'Gagné', lost: 'Perdu' };

/** Days before the next follow-up when a prospect enters a stage (null: nothing to do). */
export const FOLLOW_UP_DAYS: Record<ProspectStage, number | null> = { new: 0, contacted: 4, replied: 1, trial: 3, won: null, lost: null };

const DAY = 86_400_000;
export const nextFollowUp = (stage: ProspectStage, now = new Date()): Date | null => {
  const days = FOLLOW_UP_DAYS[stage];
  return days === null ? null : new Date(now.getTime() + days * DAY);
};

const handle = (v: string) => v.trim().replace(/^https?:\/\/(www\.)?[^/]+\//, '').replace(/^@/, '').replace(/\/+$/, '');
const httpUrl = (v: string | undefined) => (v && /^https?:\/\/[^\s]+$/.test(v) ? v : null);

/** Link that opens the right app, with the message ready where the app allows it. Nothing is ever sent by Margokit. */
export function openLink(p: { channel?: string | null; contact?: string | null; url?: string | null; message?: string | null }): string | null {
  const contact = p.contact?.trim() ?? '';
  const text = encodeURIComponent(p.message ?? '');
  if (p.channel === 'whatsapp') {
    const phone = contact.replace(/\D/g, '');
    return phone.length >= 8 ? `https://wa.me/${phone}${text ? `?text=${text}` : ''}` : null;
  }
  if (p.channel === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) ? `mailto:${contact}${text ? `?body=${text}` : ''}` : null;
  if (p.channel === 'instagram' && contact) return `https://ig.me/m/${encodeURIComponent(handle(contact))}`;
  if (p.channel === 'facebook' && contact) return httpUrl(contact) ?? `https://m.me/${encodeURIComponent(handle(contact))}`;
  return httpUrl(contact) ?? httpUrl(p.url ?? undefined);
}

export type ProspectInput = { name: string; kind: (typeof PROSPECT_KINDS)[number]; target: (typeof PROSPECT_TARGETS)[number]; channel: Channel; contact?: string; url?: string; country?: string; city?: string; message?: string };

const COLUMNS: Record<keyof ProspectInput, string[]> = {
  name: ['nom', 'name', 'boutique', 'entreprise', 'company', 'shop'],
  kind: ['type', 'kind', 'profil'],
  target: ['cible', 'target', 'offre'],
  channel: ['canal', 'channel'],
  contact: ['contact', 'telephone', 'phone', 'whatsapp', 'email', 'instagram'],
  url: ['url', 'site', 'lien', 'website', 'link'],
  country: ['pays', 'country'],
  city: ['ville', 'city'],
  message: ['message', 'texte'],
};
const pick = <T extends string>(value: string, labels: Record<T, string>, fallback: T): T => {
  const v = normalizeHeader(value);
  return (Object.keys(labels) as T[]).find((k) => normalizeHeader(k) === v || normalizeHeader(labels[k]) === v) ?? fallback;
};
const guessChannel = (contact: string): Channel => (/@[^\s]+\.[a-z]{2,}$/i.test(contact) ? 'email' : /^@/.test(contact) ? 'instagram' : /^\+?[\d\s().-]{8,}$/.test(contact) ? 'whatsapp' : 'website');

export const IMPORT_ERROR = {
  empty: 'Ce fichier est vide, ou n’a pas de titres de colonnes sur la première ligne.',
  noName: 'Il manque une colonne « nom » sur la première ligne.',
} as const;

/** File or pasted table (Sheets, Excel or CSV, first line = column names) → prospects. Rows without a name are skipped. */
export function parseProspects(text: string): { rows: ProspectInput[]; skipped: number; error?: 'empty' | 'noName' } {
  const table = parseCsv(text);
  if (table.length < 2) return { rows: [], skipped: 0, error: 'empty' };
  const header = table[0].map(normalizeHeader);
  const col = (f: keyof ProspectInput) => header.findIndex((h) => COLUMNS[f].includes(h));
  if (col('name') < 0) return { rows: [], skipped: 0, error: 'noName' };
  const rows: ProspectInput[] = [];
  let skipped = 0;
  for (const cells of table.slice(1)) {
    const get = (f: keyof ProspectInput, max: number) => (col(f) < 0 ? '' : (cells[col(f)] ?? '').trim().slice(0, max));
    const name = get('name', 150);
    if (!name) {
      skipped++;
      continue;
    }
    const contact = get('contact', 254);
    const country = get('country', 2).toUpperCase();
    rows.push({
      name,
      kind: pick(get('kind', 40), KIND_LABEL, 'seller'),
      target: pick(get('target', 40), TARGET_LABEL, 'packs'),
      channel: pick(get('channel', 40), CHANNEL_LABEL, guessChannel(contact)),
      contact: contact || undefined,
      url: httpUrl(get('url', 500)) ?? undefined,
      country: /^[A-Z]{2}$/.test(country) ? country : undefined,
      city: get('city', 100) || undefined,
      message: get('message', 3000) || undefined,
    });
  }
  return { rows, skipped };
}
