import { describe, expect, it } from 'vitest';
import { buildQuickInvoice, type QuickInvoiceInput } from './quick-invoice';

const base = (over: Partial<QuickInvoiceInput> = {}): QuickInvoiceInput => ({
  type: 'invoice',
  lang: 'fr',
  currency: 'EUR',
  number: '2026-001',
  issueDate: '2026-12-06',
  dueDate: '2027-01-05',
  seller: { name: 'Studio Lina', line1: '1 rue de Paris', postalCode: '75001', city: 'Paris', country: 'FR', vatRegime: 'standard', ids: [{ scheme: 'SIRET', value: '12345678900012' }, { scheme: 'ICE', value: 'nope' }] },
  buyer: { kind: 'business', name: 'Acme', line1: '2 avenue X', city: 'Lyon', country: 'FR', ids: [] },
  lines: [
    { description: 'Logo', qty: 1, unitPrice: '500', taxRate: 20 },
    { description: 'Cartes', qty: 2, unitPrice: '49,90', taxRate: 20 },
  ],
  ...over,
});

describe('buildQuickInvoice', () => {
  it('computes totals from the typed prices', () => {
    const r = buildQuickInvoice(base());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.view.totals.totalExclTax).toBe(59980);
    expect(r.view.totals.totalTax).toBe(11996);
    expect(r.view.totals.totalInclTax).toBe(71976);
    expect(r.view.amountDue).toBe(71976);
    expect(r.view.watermark).toBe(true);
  });

  it('keeps only the identifiers known for the seller country', () => {
    const r = buildQuickInvoice(base());
    if (!r.ok) throw new Error();
    expect(r.view.sellerIds).toEqual([{ label: 'SIRET', value: '12345678900012' }]);
  });

  it('prints the small-business mention and no VAT under the French franchise', () => {
    const r = buildQuickInvoice(base({ seller: { ...base().seller, vatRegime: 'franchise' } }));
    if (!r.ok) throw new Error();
    expect(r.view.totals.totalTax).toBe(0);
    expect(r.view.mentions).toContain('TVA non applicable, art. 293 B du CGI');
    // B2B French invoice: late payment mentions
    expect(r.view.mentions.some((m) => m.includes('40'))).toBe(true);
  });

  it('rejects an unreadable price and says which line', () => {
    const r = buildQuickInvoice(base({ lines: [{ description: 'x', qty: 1, unitPrice: '12abc', taxRate: 0 }] }));
    expect(r).toEqual({ ok: false, error: 'amount', line: 0 });
  });

  it('rejects missing required fields', () => {
    expect(buildQuickInvoice({ ...base(), number: '' }).ok).toBe(false);
    expect(buildQuickInvoice({ ...base(), lines: [] }).ok).toBe(false);
    expect(buildQuickInvoice(null).ok).toBe(false);
  });

  it('uses the due date as validity date on a quote', () => {
    const r = buildQuickInvoice(base({ type: 'quote' }));
    if (!r.ok) throw new Error();
    expect(r.view.dueDate).toBeUndefined();
    expect(r.view.validUntil).toBe('2027-01-05T00:00:00.000Z');
  });
});
