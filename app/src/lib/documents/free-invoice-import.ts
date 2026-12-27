import { z } from 'zod';

/** Key of the free generator's data in the visitor's browser. */
export const FREE_INVOICE_KEY = 'margokit-free-invoice';

const text = (max: number) => z.string().trim().max(max);
const party = {
  name: text(120).min(1),
  line1: text(200).min(1),
  postalCode: text(20).default(''),
  city: text(80).min(1),
  country: z.string().regex(/^[A-Z]{2}$/),
  email: text(254).default(''),
  phone: text(40).default(''),
  ids: z.record(z.string().max(20), text(60)).default({}),
};
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** Shape of the last invoice of the free generator. Written by the browser, so checked like any form. */
export const savedFreeInvoice = z.object({
  type: z.enum(['invoice', 'quote']),
  lang: z.enum(['en', 'fr', 'es']),
  currency: z.string().regex(/^[A-Z]{3}$/),
  issueDate: isoDate,
  dueDate: isoDate.or(z.literal('')).default(''),
  seller: z.object({ ...party, vatRegime: z.enum(['standard', 'franchise', 'not_registered']) }),
  buyer: z.object({ ...party, kind: z.enum(['business', 'individual']) }),
  lines: z.array(z.object({ description: text(300).min(1), qty: text(20), unitPrice: text(30), taxRate: text(10) })).min(1).max(30),
  notes: text(1000).default(''),
  operation: z.enum(['goods', 'services', 'mixed']).default('services'),
});
