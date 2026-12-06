import { describe, expect, it } from 'vitest';
import { computeMargin, showsMargin } from './margin';

describe('private margin', () => {
  it('revenue excl. tax minus cost of sold units', () => {
    // 3 × 249.00 sold, cost 120.00 each → kept 387.00 (51.8 %)
    expect(computeMargin([{ qty: 3, net: 74700, unitCost: 12000 }])).toEqual({ revenue: 74700, cost: 36000, kept: 38700, pct: 51.8, missingCost: 0 });
  });
  it('a line without cost counts as 0 and is reported', () => {
    const m = computeMargin([{ qty: 1, net: 10000, unitCost: 4000 }, { qty: 2, net: 5000 }]);
    expect(m).toMatchObject({ revenue: 15000, cost: 4000, kept: 11000, missingCost: 1 });
  });
  it('fractional quantities are rounded to the minor unit', () => {
    expect(computeMargin([{ qty: 1.5, net: 1000, unitCost: 333 }]).cost).toBe(500);
  });
  it('can be negative (selling at a loss) and has no % without revenue', () => {
    expect(computeMargin([{ qty: 1, net: 1000, unitCost: 1500 }])).toMatchObject({ kept: -500, pct: -50 });
    expect(computeMargin([]).pct).toBeNull();
  });
  it('is shown only when a cost is known, never on credit notes', () => {
    expect(showsMargin('invoice', [{ qty: 1, net: 1, unitCost: 0 }])).toBe(true);
    expect(showsMargin('invoice', [{ qty: 1, net: 1 }])).toBe(false);
    expect(showsMargin('credit_note', [{ qty: 1, net: 1, unitCost: 1 }])).toBe(false);
  });
});
