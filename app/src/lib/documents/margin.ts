import { fmtLocale } from '../intl';

/**
 * Private margin of a quote or invoice: what the seller keeps once the cost of what was sold is
 * paid. Based on amounts excluding tax (tax is collected for the state, not kept).
 * A line without a cost counts as cost 0 (typical for services) and is reported, so the
 * seller knows the margin may be overstated.
 */
export type MarginLine = { qty: number; net: number; unitCost?: number | null };
export type Margin = {
  /** Total excluding tax, minor units */
  revenue: number;
  /** Cost of what was sold, minor units */
  cost: number;
  /** revenue − cost */
  kept: number;
  /** kept / revenue in %, one decimal; null when revenue is 0 */
  pct: number | null;
  /** Lines without a cost price */
  missingCost: number;
};

export function computeMargin(lines: MarginLine[]): Margin {
  let revenue = 0;
  let cost = 0;
  let missingCost = 0;
  for (const l of lines) {
    revenue += l.net;
    if (l.unitCost == null) missingCost += 1;
    else cost += Math.round(l.qty * l.unitCost);
  }
  const kept = revenue - cost;
  return { revenue, cost, kept, pct: revenue > 0 ? Math.round((kept / revenue) * 1000) / 10 : null, missingCost };
}

/** No margin for credit notes (they cancel a sale) or when no line has a cost at all. */
export const showsMargin = (type: string, lines: MarginLine[]) => type !== 'credit_note' && lines.some((l) => l.unitCost != null);

/** « 51,8 % » in French, « 51.8 % » in English (Latin digits in Arabic). */
export const formatPct = (pct: number, locale: string) => `${new Intl.NumberFormat(fmtLocale(locale), { maximumFractionDigits: 1 }).format(pct)} %`;
