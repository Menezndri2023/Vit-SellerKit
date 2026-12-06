import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { startTestDb, stopTestDb } from '@/test/db';
import { Document } from '@/models/Document';
import { Expense } from '@/models/Expense';
import { getRevenue } from './revenue';

const TODAY = new Date(Date.UTC(2026, 10, 22)); // 22 Nov 2026
const userId = 'u1';
let n = 0;

const doc = (extra: Record<string, unknown>) =>
  Document.create({
    userId, type: 'invoice', status: 'issued', number: `F-${++n}`, currency: 'EUR', issueDate: new Date(Date.UTC(2026, 0, 10)),
    totals: { totalExclTax: 10000, totalTax: 2000, totalInclTax: 12000, taxBreakdown: [] }, amountDue: 12000,
    buyer: { kind: 'business', name: 'Alpha', address: { line1: 'x', city: 'Paris', country: 'FR' } },
    ...extra,
  });

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(() => Promise.all([Document.deleteMany({}), Expense.deleteMany({})]));

describe('getRevenue', () => {
  it('returns null without any issued invoice', async () => {
    await doc({ status: 'draft', number: undefined });
    expect(await getRevenue(userId, { today: TODAY })).toBeNull();
  });

  it('sums invoiced per month minus credit notes, payments by payment date, outstanding and top clients', async () => {
    // January: paid invoice (paid in February, 31 days later)
    await doc({ status: 'paid', amountDue: 0, paid: 12000, payments: [{ amount: 12000, date: new Date(Date.UTC(2026, 1, 10)) }] });
    // March: open invoice past due, other client
    await doc({ issueDate: new Date(Date.UTC(2026, 2, 5)), dueDate: new Date(Date.UTC(2026, 3, 5)), totals: { totalExclTax: 50000, totalTax: 0, totalInclTax: 50000, taxBreakdown: [] }, amountDue: 50000, buyer: { kind: 'business', name: 'Beta', address: { line1: 'x', city: 'Lyon', country: 'FR' } } });
    // March: credit note on Alpha
    await doc({ type: 'credit_note', issueDate: new Date(Date.UTC(2026, 2, 20)), totals: { totalExclTax: 4000, totalTax: 800, totalInclTax: 4800, taxBreakdown: [] }, amountDue: 0 });
    // Ignored: draft, other currency, other user
    await doc({ status: 'draft', number: undefined, issueDate: new Date(Date.UTC(2026, 4, 1)) });
    await doc({ currency: 'MAD', issueDate: new Date(Date.UTC(2026, 4, 1)) });
    await doc({ userId: 'u2' });
    // Previous year, same period (Jan–Nov) and December (not compared)
    await doc({ issueDate: new Date(Date.UTC(2025, 5, 1)), status: 'paid', amountDue: 0 });
    await doc({ issueDate: new Date(Date.UTC(2025, 11, 15)), status: 'paid', amountDue: 0 });

    const r = (await getRevenue(userId, { today: TODAY, defaultCurrency: 'EUR' }))!;
    expect(r.currency).toBe('EUR');
    expect(r.currencies.sort()).toEqual(['EUR', 'MAD']);
    expect(r.years).toEqual([2026, 2025]);
    expect(r.invoiced[0]).toBe(10000);
    expect(r.invoiced[2]).toBe(46000);
    expect(r.invoicedTotal).toBe(56000);
    expect(r.invoiceCount).toBe(2);
    expect(r.collected[1]).toBe(12000);
    expect(r.collectedTotal).toBe(12000);
    expect(r.outstanding).toBe(50000);
    expect(r.overdue).toBe(50000);
    expect(r.averageDaysToPay).toBe(31);
    expect(r.invoicedPrevious).toBe(10000);
    expect(r.topClients).toEqual([
      { name: 'Beta', total: 50000 },
      { name: 'Alpha', total: 6000 },
    ]);

    const mad = (await getRevenue(userId, { today: TODAY, currency: 'MAD' }))!;
    expect(mad.invoicedTotal).toBe(10000);
    const last = (await getRevenue(userId, { today: TODAY, year: 2025 }))!;
    expect(last.invoicedTotal).toBe(20000);
    expect(last.invoicedPrevious).toBe(0);
  });
});

describe('getRevenue — what you kept', () => {
  it('invoiced excl. tax minus the cost of what was sold; credit notes give the cost back', async () => {
    await doc({ issueDate: new Date(Date.UTC(2026, 0, 10)) });
    const r0 = (await getRevenue(userId, { today: TODAY }))!;
    expect(r0.profit).toBeNull();

    // 3 × 249.00 sold, 120.00 cost each
    await doc({ issueDate: new Date(Date.UTC(2026, 1, 1)), totals: { totalExclTax: 74700, totalTax: 0, totalInclTax: 74700, taxBreakdown: [] }, lines: [{ description: 'Bag', qty: 3, unitPrice: 24900, unitCost: 12000, net: 74700 }] });
    // One bag returned with a credit note
    await doc({ type: 'credit_note', issueDate: new Date(Date.UTC(2026, 1, 5)), totals: { totalExclTax: 24900, totalTax: 0, totalInclTax: 24900, taxBreakdown: [] }, amountDue: 0, lines: [{ description: 'Bag', qty: 1, unitPrice: 24900, unitCost: 12000, net: 24900 }] });
    const r = (await getRevenue(userId, { today: TODAY }))!;
    // invoiced 10000 + 74700 − 24900 = 59800; cost 36000 − 12000 = 24000
    expect(r.invoicedTotal).toBe(59800);
    expect(r.profit).toEqual({ total: 35800, cost: 24000, expenses: 0, pct: 59.9, costedInvoices: 1 });

    // Expenses of the year in the same currency (other currency and other year ignored)
    await Expense.create([
      { userId, date: new Date(Date.UTC(2026, 1, 3)), label: 'Facebook ads', category: 'ads', amount: 5000, currency: 'EUR' },
      { userId, date: new Date(Date.UTC(2026, 2, 3)), label: 'Shipping', category: 'shipping', amount: 800, currency: 'EUR' },
      { userId, date: new Date(Date.UTC(2026, 2, 3)), label: 'Ads MA', category: 'ads', amount: 9900, currency: 'MAD' },
      { userId, date: new Date(Date.UTC(2025, 2, 3)), label: 'Old', category: 'ads', amount: 9900, currency: 'EUR' },
    ]);
    const r2 = (await getRevenue(userId, { today: TODAY, defaultCurrency: 'EUR' }))!;
    expect(r2.expensesByMonth[1]).toBe(5000);
    expect(r2.expensesByMonth[2]).toBe(800);
    expect(r2.profit).toMatchObject({ expenses: 5800, total: 30000 });
  });

  it('expenses alone (no cost prices) give a profit too', async () => {
    await doc({});
    await Expense.create({ userId, date: new Date(Date.UTC(2026, 0, 3)), label: 'Canva', category: 'software', amount: 1200, currency: 'EUR' });
    expect((await getRevenue(userId, { today: TODAY }))!.profit).toEqual({ cost: 0, expenses: 1200, total: 8800, pct: 88, costedInvoices: 0 });
  });
});
