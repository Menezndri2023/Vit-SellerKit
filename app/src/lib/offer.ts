import 'server-only';
import { headers } from 'next/headers';
import { activeBillingProvider } from './billing/providers';
import { withUtm } from './links';
import { PRICES, priceTier, type PaidPlan, type PriceTier } from './pricing';

export type PlanOffer = { usd: number; url: string | null };
export type Offer = {
  tier: PriceTier;
  /** Visitor's country (ISO code) from the edge, null when unknown */
  country: string | null;
  monthly: PlanOffer;
  /** null when the annual offer isn't configured for this tier */
  annual: PlanOffer | null;
  lifetime: PlanOffer;
};

/** Visitor's country as seen by Vercel's edge (cannot be set by the visitor in production). */
export async function visitorCountry(): Promise<string | null> {
  const c = (await headers()).get('x-vercel-ip-country');
  return c && /^[A-Z]{2}$/.test(c) ? c : null;
}

function offerFor(tier: PriceTier, country: string | null): Offer {
  const provider = activeBillingProvider();
  const url = (plan: PaidPlan) => withUtm(provider.checkoutUrl(plan, tier) ?? undefined, `pro-${plan}${tier === 'standard' ? '-standard' : ''}`);
  const annualUrl = url('annual');
  return {
    tier,
    country,
    monthly: { usd: PRICES[tier].monthly, url: url('monthly') },
    annual: annualUrl ? { usd: PRICES[tier].annual, url: annualUrl } : null,
    lifetime: { usd: PRICES[tier].lifetime, url: url('lifetime') },
  };
}

/**
 * Prices and checkout links for this visitor. Until the standard-tier Gumroad products are
 * configured, everybody gets the reduced (launch) offer: a price is never shown without the
 * product that sells it.
 */
export async function currentOffer(): Promise<Offer> {
  const country = await visitorCountry();
  const tier = priceTier(country);
  if (tier === 'standard' && activeBillingProvider().checkoutUrl('monthly', 'standard')) return offerFor('standard', country);
  return offerFor('reduced', country);
}
