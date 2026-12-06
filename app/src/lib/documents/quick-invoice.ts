/**
 * Free invoice generator (no account): the visitor's form becomes a DocView that the regular PDF
 * renderer draws. Nothing is stored. Amounts arrive as typed text and are parsed in the document
 * currency, totals are computed here (never trusted from the browser).
 */
import { z } from 'zod';
import { DOC_LOCALES, type VatCategory } from '../catalog';
import { countryRules, displayId, SUPPORTED_COUNTRIES } from '../countries';
import { CURRENCY_OPTIONS, parseAmount } from '../money';
import { legalMentions } from './compliance';
import { computeTotals } from './totals';
import type { DocView } from './view-model';

const text = (max: number) => z.string().trim().max(max);
const optional = (max: number) => text(max).optional().transform((v) => v || undefined);
const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)));
const country = z.string().refine((c) => SUPPORTED_COUNTRIES.includes(c) || /^[A-Z]{2}$/.test(c));
const ids = z.array(z.object({ scheme: text(20).min(1), value: text(60) })).max(6).default([]);

const party = z.object({
  name: text(120).min(1),
  line1: text(200).min(1),
  postalCode: optional(20),
  city: text(80).min(1),
  country,
  email: z.union([z.literal(''), z.email().max(254)]).optional().transform((v) => v || undefined),
  phone: optional(40),
  ids,
});

export const QUICK_MAX_LINES = 30;

export const quickInvoiceSchema = z.object({
  type: z.enum(['invoice', 'quote']),
  lang: z.enum(DOC_LOCALES),
  currency: z.enum(CURRENCY_OPTIONS as [string, ...string[]]),
  number: text(40).min(1),
  issueDate: isoDay,
  dueDate: isoDay.optional().or(z.literal('').transform(() => undefined)),
  seller: party.extend({ vatRegime: z.enum(['standard', 'franchise', 'not_registered']) }),
  buyer: party.extend({ kind: z.enum(['business', 'individual']) }),
  lines: z
    .array(
      z.object({
        description: text(300).min(1),
        qty: z.number().positive().max(1_000_000),
        unitPrice: text(20).min(1),
        taxRate: z.number().min(0).max(100),
      }),
    )
    .min(1)
    .max(QUICK_MAX_LINES),
  notes: optional(1000),
  /** "Nature of the operation", printed for French sellers */
  operation: z.enum(['goods', 'services', 'mixed']).default('services'),
});

export type QuickInvoiceInput = z.input<typeof quickInvoiceSchema>;

/** Keeps only the identifiers the country registry knows for this role, with a value. */
function keepIds(countryCode: string, role: 'seller' | 'buyer', list: { scheme: string; value: string }[]) {
  const schemes = countryRules(countryCode).idSchemes.filter((s) => s[role]).map((s) => s.scheme);
  return list.filter((i) => i.value && schemes.includes(i.scheme));
}

/** VAT category from the rate and the seller's regime: 0 % is "zero-rated" for a VAT-registered seller, "outside scope" otherwise. */
const categoryFor = (rate: number, regime: 'standard' | 'franchise' | 'not_registered'): VatCategory => (rate > 0 && regime === 'standard' ? 'S' : regime === 'standard' ? 'Z' : 'O');

export type QuickResult = { ok: true; view: DocView } | { ok: false; error: 'invalid' | 'amount'; line?: number };

export function buildQuickInvoice(raw: unknown): QuickResult {
  const parsed = quickInvoiceSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: 'invalid' };
  const d = parsed.data;

  const prices: number[] = [];
  for (const [i, l] of d.lines.entries()) {
    const minor = parseAmount(l.unitPrice, d.currency);
    if (minor === null || minor < 0) return { ok: false, error: 'amount', line: i };
    prices.push(minor);
  }

  const regime = d.seller.vatRegime;
  const inputs = d.lines.map((l, i) => {
    const vatCategory = categoryFor(l.taxRate, regime);
    return { qty: l.qty, unitPrice: prices[i], discountPct: 0, vatCategory, taxRate: vatCategory === 'S' ? l.taxRate : 0 };
  });
  const totals = computeTotals(inputs);

  const address = (p: typeof d.seller | typeof d.buyer) => ({ line1: p.line1, postalCode: p.postalCode, city: p.city, country: p.country });
  const seller = {
    legalName: d.seller.name,
    address: address(d.seller),
    email: d.seller.email,
    phone: d.seller.phone,
    ids: keepIds(d.seller.country, 'seller', d.seller.ids),
    vatRegime: regime,
  };
  const buyer = {
    kind: d.buyer.kind,
    name: d.buyer.name,
    email: d.buyer.email,
    address: address(d.buyer),
    ids: d.buyer.kind === 'business' ? keepIds(d.buyer.country, 'buyer', d.buyer.ids) : [],
  };
  const lines = d.lines.map((l, i) => ({
    description: l.description,
    qty: l.qty,
    unitCode: 'C62',
    unitPrice: prices[i],
    discountPct: 0,
    vatCategory: inputs[i].vatCategory,
    taxRate: inputs[i].taxRate,
    net: totals.lines[i],
  }));
  const labels = (c: string, list: { scheme: string; value: string }[]) =>
    list.map((i) => {
      const s = countryRules(c).idSchemes.find((x) => x.scheme === i.scheme);
      return { label: s ? (d.lang === 'fr' ? s.label.fr : d.lang === 'es' ? (s.label.es ?? s.label.en) : s.label.en) : i.scheme, value: displayId(c, i.scheme, i.value) };
    });
  const day = (v?: string) => (v ? new Date(`${v}T00:00:00Z`).toISOString() : undefined);

  return {
    ok: true,
    view: {
      id: 'quick',
      type: d.type,
      status: 'issued' as DocView['status'],
      number: d.number,
      lang: d.lang,
      currency: d.currency,
      issueDate: day(d.issueDate)!,
      dueDate: d.type === 'invoice' ? day(d.dueDate) : undefined,
      validUntil: d.type === 'quote' ? day(d.dueDate) : undefined,
      notes: d.notes,
      lines,
      totals: { totalExclTax: totals.totalExclTax, totalTax: totals.totalTax, totalInclTax: totals.totalInclTax, taxBreakdown: totals.taxBreakdown },
      paid: 0,
      amountDue: totals.totalInclTax,
      seller,
      buyer,
      sellerIds: labels(d.seller.country, seller.ids),
      buyerIds: labels(d.buyer.country, buyer.ids),
      mentions: legalMentions({ type: d.type, lang: d.lang, seller, buyer, lines, operationCategory: d.operation }),
      // Every free document says "Made with Margokit", like the free plan
      watermark: true,
      isDraft: false,
      operationCategory: d.operation,
    },
  };
}
