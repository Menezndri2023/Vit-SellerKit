/**
 * Regional pricing of Margokit Pro (USD, identical to the Gumroad products).
 *
 * - standard: Europe, North America and other high-income markets
 * - reduced: Africa, Latin America and the rest of the world (the launch prices)
 *
 * The lifetime offer is the same product and price everywhere.
 */
export type PriceTier = 'standard' | 'reduced';
export type PaidPlan = 'monthly' | 'annual' | 'lifetime';

export const PRICES: Record<PriceTier, Record<PaidPlan, number>> = {
  standard: { monthly: 9, annual: 79, lifetime: 99 },
  reduced: { monthly: 5, annual: 49, lifetime: 99 },
};

/** ISO 3166 codes of Europe (whole continent, incl. UK, Switzerland, Nordics, Balkans) and North America (US, Canada). */
const EUROPE = 'AD AL AT AX BA BE BG BY CH CY CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SJ SK SM UA VA XK';
const NORTH_AMERICA = 'US CA PM GL BM';
/** Other high-income markets: Oceania, East Asia, Gulf states, Israel. */
const OTHER_HIGH_INCOME = 'AU NZ JP KR SG HK MO TW IL AE QA KW BH SA OM BN';

const STANDARD = new Set(`${EUROPE} ${NORTH_AMERICA} ${OTHER_HIGH_INCOME}`.split(' '));

/** Unknown country (no geo header: local dev, tests) keeps the launch prices. */
export function priceTier(country: string | null | undefined): PriceTier {
  return country && STANDARD.has(country.toUpperCase()) ? 'standard' : 'reduced';
}

/** « $9 » in English, « 9 $ » in French and Arabic (same style as the rest of the site). */
export function formatUsd(amount: number, locale: string): string {
  return locale === 'en' ? `$${amount}` : `${amount} $`;
}
