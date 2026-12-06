import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
const { fromPaypalAmount, paypalAmount } = await import('./paypal');

describe('PayPal amounts', () => {
  it('writes minor units the way PayPal expects', () => {
    expect(paypalAmount(120000, 'EUR')).toBe('1200.00');
    expect(paypalAmount(4990, 'USD')).toBe('49.90');
    expect(paypalAmount(1500, 'JPY')).toBe('1500');
  });
  it('refuses currencies PayPal does not take, and empty amounts', () => {
    expect(paypalAmount(10000, 'MAD')).toBeNull();
    expect(paypalAmount(10000, 'XOF')).toBeNull();
    expect(paypalAmount(0, 'EUR')).toBeNull();
  });
  it('reads PayPal amounts back into minor units', () => {
    expect(fromPaypalAmount('1200.00', 'EUR')).toBe(120000);
    expect(fromPaypalAmount('0.29', 'USD')).toBe(29);
    expect(fromPaypalAmount('1500', 'JPY')).toBe(1500);
  });
});
