import { describe, expect, it } from 'vitest';
import { formatUsd, PRICES, priceTier } from './pricing';

describe('regional pricing', () => {
  it('Europe and North America pay the standard price', () => {
    for (const c of ['FR', 'BE', 'DE', 'GB', 'CH', 'ES', 'PL', 'US', 'CA', 'fr']) expect(priceTier(c)).toBe('standard');
  });
  it('Africa and Latin America keep the launch prices', () => {
    for (const c of ['MA', 'SN', 'CI', 'DZ', 'TN', 'NG', 'EG', 'ZA', 'BR', 'MX', 'AR', 'CO', 'PE']) expect(priceTier(c)).toBe('reduced');
  });
  it('unknown country keeps the launch prices', () => {
    expect(priceTier(null)).toBe('reduced');
    expect(priceTier(undefined)).toBe('reduced');
  });
  it('prices: 9/79 standard, 5/49 reduced, lifetime 99 everywhere', () => {
    expect(PRICES.standard).toEqual({ monthly: 9, annual: 79, lifetime: 99 });
    expect(PRICES.reduced).toEqual({ monthly: 5, annual: 49, lifetime: 99 });
  });
  it('formats like the rest of the site', () => {
    expect(formatUsd(9, 'en')).toBe('$9');
    expect(formatUsd(9, 'fr')).toBe('9 $');
    expect(formatUsd(9, 'ar')).toBe('9 $');
  });
});
