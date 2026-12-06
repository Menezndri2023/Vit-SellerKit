import 'server-only';
import { allProductIds, evaluateLicense, type GumroadVerifyResponse, type LicenseStatus } from './gumroad-status';

const API = () => (process.env.GUMROAD_API_URL ?? 'https://api.gumroad.com').replace(/\/$/, '');

const ids = (...names: string[]) => names.map((n) => process.env[n]?.trim()).filter((v): v is string => Boolean(v));

/**
 * Margokit Pro product IDs per plan. Each plan can have one Gumroad product per price tier
 * (reduced = launch prices, standard = Europe / North America, see lib/pricing.ts); lifetime is one product.
 */
export const gumroadProducts = () => ({
  monthly: ids('GUMROAD_PRODUCT_ID_MONTHLY', 'GUMROAD_PRODUCT_ID_MONTHLY_STANDARD'),
  annual: ids('GUMROAD_PRODUCT_ID_ANNUAL', 'GUMROAD_PRODUCT_ID_ANNUAL_STANDARD'),
  lifetime: ids('GUMROAD_PRODUCT_ID_LIFETIME'),
});

/** Calls Gumroad's license verification for one product. Throws on network/server errors (never "invalid"). */
async function verifyFor(productId: string, licenseKey: string, incrementUses: boolean): Promise<GumroadVerifyResponse> {
  const res = await fetch(`${API()}/v2/licenses/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ product_id: productId, license_key: licenseKey, increment_uses_count: String(incrementUses) }),
    signal: AbortSignal.timeout(8000),
    cache: 'no-store',
  });
  // Gumroad answers 404 with { success: false } for unknown keys
  if (res.status === 404) return { success: false };
  if (!res.ok) throw new Error(`Gumroad ${res.status}`);
  return (await res.json()) as GumroadVerifyResponse;
}

/** Tries the key against every Margokit Pro product. */
export async function verifyGumroadLicense(licenseKey: string, { incrementUses = false } = {}): Promise<LicenseStatus> {
  const products = gumroadProducts();
  const productIds = allProductIds(products);
  // Misconfiguration is an error, never "this key is invalid" (that would expire paying users)
  if (!productIds.length) throw new Error('GUMROAD_PRODUCT_ID_MONTHLY / GUMROAD_PRODUCT_ID_LIFETIME are not set');
  let last: LicenseStatus = { valid: false, reason: 'not_found' };
  for (const productId of productIds) {
    const status = evaluateLicense(await verifyFor(productId, licenseKey.trim(), incrementUses), products);
    if (status.valid || status.reason !== 'not_found') return status;
    last = status;
  }
  return last;
}
