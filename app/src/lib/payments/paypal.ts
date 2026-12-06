import 'server-only';
import { currencyDigits } from '../money';

/**
 * PayPal Orders v2 with Margokit's own REST app, money paid straight to the seller's PayPal
 * account ("pay another account": purchase_units[].payee.email_address). Margokit never holds the
 * money. The payer approves on paypal.com, comes back to Margokit, and Margokit captures the order
 * server-side: the capture response is the proof of payment (no webhook needed).
 *
 * Env: PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_ENV = sandbox | live (default sandbox).
 * PAYPAL_API_URL overrides the API host (e2e mock only).
 */

/** Currencies PayPal accepts (no MAD, XOF, TND…: those invoices keep the other payment options). */
export const PAYPAL_CURRENCIES = new Set(['AUD', 'BRL', 'CAD', 'CNY', 'CZK', 'DKK', 'EUR', 'HKD', 'HUF', 'ILS', 'JPY', 'MYR', 'MXN', 'TWD', 'NZD', 'NOK', 'PHP', 'PLN', 'GBP', 'SGD', 'SEK', 'CHF', 'THB', 'USD']);
/** PayPal takes no decimals for these */
const NO_DECIMALS = new Set(['HUF', 'JPY', 'TWD']);

export const paypalConfigured = () => Boolean(process.env.PAYPAL_CLIENT_ID?.trim() && process.env.PAYPAL_CLIENT_SECRET?.trim());

const apiBase = () => process.env.PAYPAL_API_URL?.trim() || (process.env.PAYPAL_ENV === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com');

/** Minor units → PayPal amount string ("12.50"); null when PayPal can't express it exactly. */
export function paypalAmount(minor: number, currency: string): string | null {
  if (!PAYPAL_CURRENCIES.has(currency) || minor <= 0) return null;
  const digits = currencyDigits(currency);
  const major = minor / 10 ** digits;
  if (NO_DECIMALS.has(currency)) return Number.isInteger(major) ? String(major) : null;
  return major.toFixed(digits);
}

/** PayPal amount string → minor units of the currency. */
export function fromPaypalAmount(value: string, currency: string): number {
  return Math.round(Number(value) * 10 ** currencyDigits(currency));
}

let token: { value: string; expiresAt: number } | null = null;

async function accessToken(): Promise<string> {
  if (token && token.expiresAt > Date.now() + 60_000) return token.value;
  const basic = Buffer.from(`${process.env.PAYPAL_CLIENT_ID!.trim()}:${process.env.PAYPAL_CLIENT_SECRET!.trim()}`).toString('base64');
  const res = await fetch(`${apiBase()}/v1/oauth2/token`, {
    method: 'POST',
    headers: { Authorization: `Basic ${basic}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`PayPal auth failed (${res.status})`);
  const data = (await res.json()) as { access_token: string; expires_in: number };
  token = { value: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
  return token.value;
}

async function call<T>(path: string, body: unknown, requestId?: string): Promise<{ ok: boolean; status: number; data: T }> {
  const res = await fetch(`${apiBase()}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${await accessToken()}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...(requestId ? { 'PayPal-Request-Id': requestId } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  return { ok: res.ok, status: res.status, data: (await res.json().catch(() => ({}))) as T };
}

export type CreateOrderInput = {
  /** Margokit document id, sent back by PayPal in custom_id */
  documentId: string;
  amountMinor: number;
  currency: string;
  payeeEmail: string;
  description: string;
  invoiceNumber?: string;
  brandName: string;
  locale: string;
  returnUrl: string;
  cancelUrl: string;
};

/** Creates the order and returns the paypal.com page where the payer approves it. */
export async function createPaypalOrder(o: CreateOrderInput): Promise<{ id: string; approveUrl: string } | null> {
  const value = paypalAmount(o.amountMinor, o.currency);
  if (!value) return null;
  const res = await call<{ id?: string; links?: { rel: string; href: string }[] }>('/v2/checkout/orders', {
    intent: 'CAPTURE',
    purchase_units: [
      {
        reference_id: o.documentId,
        custom_id: o.documentId,
        description: o.description.slice(0, 127),
        // invoice_id must be unique per PayPal account: a second order for the same invoice (partial
        // payment, retry after a failure) would be refused, so it carries a time suffix
        ...(o.invoiceNumber ? { invoice_id: `${o.invoiceNumber}-${Date.now().toString(36)}`.slice(0, 127) } : {}),
        amount: { currency_code: o.currency, value },
        payee: { email_address: o.payeeEmail },
      },
    ],
    payment_source: {
      paypal: {
        experience_context: {
          brand_name: o.brandName.slice(0, 127),
          locale: o.locale,
          shipping_preference: 'NO_SHIPPING',
          user_action: 'PAY_NOW',
          return_url: o.returnUrl,
          cancel_url: o.cancelUrl,
        },
      },
    },
  });
  const approveUrl = res.data.links?.find((l) => l.rel === 'payer-action' || l.rel === 'approve')?.href;
  if (!res.ok || !res.data.id || !approveUrl) {
    console.error('[paypal] create order failed', res.status, JSON.stringify(res.data).slice(0, 500));
    return null;
  }
  return { id: res.data.id, approveUrl };
}

/** pending: the payer paid but PayPal holds the money (e.g. the seller's account must accept this currency first). */
export type Capture = { captureId: string; documentId: string; amountMinor: number; currency: string; payeeEmail?: string; status: 'completed' | 'pending' };

type CaptureResponse = {
  status?: string;
  purchase_units?: {
    custom_id?: string;
    reference_id?: string;
    payee?: { email_address?: string };
    payments?: { captures?: { id: string; status: string; custom_id?: string; amount: { currency_code: string; value: string } }[] };
  }[];
};

/**
 * Captures an approved order. Returns the completed capture, or null when the payment did not go
 * through (declined card, order not approved, already captured by another request…).
 */
export async function capturePaypalOrder(orderId: string): Promise<Capture | null> {
  if (!/^[A-Z0-9]{5,40}$/.test(orderId)) return null;
  // Same request id = PayPal replays the first result instead of capturing twice
  const res = await call<CaptureResponse>(`/v2/checkout/orders/${orderId}/capture`, {}, `capture-${orderId}`);
  const unit = res.data.purchase_units?.[0];
  const capture = unit?.payments?.captures?.find((c) => c.status === 'COMPLETED') ?? unit?.payments?.captures?.find((c) => c.status === 'PENDING');
  if (!res.ok || res.data.status !== 'COMPLETED' || !unit || !capture) {
    console.error('[paypal] capture failed', res.status, JSON.stringify(res.data).slice(0, 500));
    return null;
  }
  const currency = capture.amount.currency_code;
  return {
    captureId: capture.id,
    documentId: capture.custom_id ?? unit.custom_id ?? unit.reference_id ?? '',
    amountMinor: fromPaypalAmount(capture.amount.value, currency),
    currency,
    payeeEmail: unit.payee?.email_address,
    status: capture.status === 'COMPLETED' ? 'completed' : 'pending',
  };
}
