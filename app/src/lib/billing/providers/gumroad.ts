import 'server-only';
import { connectDb, mongoClient } from '@/lib/db';
import { safeEqual, sha256 } from '@/lib/crypto';
import { clientIp, rateLimit } from '@/lib/rate-limit';
import { BillingEvent } from '@/models/BillingEvent';
import { Subscription } from '@/models/Subscription';
import { activateLicense, recheckSubscription } from '../activate';
import { gumroadProducts, verifyGumroadLicense } from '../gumroad';
import { allProductIds } from '../gumroad-status';
import type { BillingProvider } from './types';

/**
 * Gumroad: merchant of record, license keys, "Ping" webhook.
 * Gumroad doesn't sign its requests, so: secret URL, idempotency per event,
 * and nothing is granted from the payload alone — licenses are re-verified with Gumroad's API.
 */
export const gumroadProvider: BillingProvider = {
  id: 'gumroad',
  name: 'Gumroad',

  checkoutUrl(plan, tier = 'reduced') {
    const env = (name: string) => process.env[name]?.trim() || null;
    // A URL is offered only with its product ID: a key bought there must be verifiable
    const pair = (suffix: string) => (env(`GUMROAD_PRODUCT_ID_${suffix}`) && env(`GUMROAD_URL_${suffix}`)) || null;
    if (plan === 'lifetime') return env('GUMROAD_URL_LIFETIME');
    const name = plan === 'monthly' ? 'MONTHLY' : 'ANNUAL';
    if (tier === 'standard') return pair(`${name}_STANDARD`);
    return plan === 'monthly' ? env('GUMROAD_URL_MONTHLY') : pair('ANNUAL');
  },

  async handleWebhook(req, secret) {
    const expected = process.env.GUMROAD_PING_SECRET;
    if (!expected || !safeEqual(secret, expected)) return new Response('Not found', { status: 404 });
    if (!(await rateLimit('webhook-gumroad', await clientIp(), 120, 60))) return new Response('Too many requests', { status: 429 });

    const form = await req.formData().catch(() => null);
    if (!form) return new Response('Bad request', { status: 400 });
    const body = Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v).slice(0, 2000)]));
    const type = body.resource_name || (body.refunded === 'true' ? 'refund' : 'sale');
    const ref = body.sale_id || body.subscription_id || sha256(JSON.stringify(body));
    // A sale happens once per sale_id; subscription events (cancellation, restart, end, refund…) can
    // repeat for the same sale/subscription, so their key also covers the payload: an identical
    // redelivery is still deduplicated, a new event is processed.
    const eventId = type === 'sale' ? `gumroad:sale:${ref}` : `gumroad:${type}:${ref}:${sha256(JSON.stringify(body)).slice(0, 16)}`;
    const products = gumroadProducts();
    const isOurs = Boolean(body.product_id && allProductIds(products).includes(body.product_id));

    await connectDb();
    try {
      await BillingEvent.create({
        provider: 'gumroad',
        eventId,
        type,
        productId: body.product_id,
        productName: body.product_name,
        email: body.email?.toLowerCase(),
        amount: body.price ? Number(body.price) : undefined,
        currency: body.currency?.toUpperCase(),
        country: body.ip_country,
        isTest: body.test === 'true',
        // Never store license keys in clear text in the event log
        raw: { ...body, license_key: body.license_key ? `…${body.license_key.slice(-4)}` : undefined },
      });
    } catch (e) {
      if ((e as { code?: number }).code !== 11000) throw e;
      // Redelivery: done already → acknowledge; a previous attempt failed midway → process again
      // (every step below is idempotent and re-verifies with Gumroad's API).
      const previous = await BillingEvent.findOne({ eventId }).select('processedAt').lean();
      if (previous?.processedAt || !isOurs) return new Response('Duplicate', { status: 200 });
    }

    // Sales of other products (Google Sheets templates) are only logged, for the revenue stats
    if (!isOurs) {
      await BillingEvent.updateOne({ eventId }, { $set: { processedAt: new Date() } });
      return new Response('OK');
    }

    let verified = false;
    let linkedUserId: string | undefined;
    if (body.license_key) {
      const status = await verifyGumroadLicense(body.license_key).catch(() => null);
      // "verified" = Gumroad's API confirmed a valid purchase (not merely that it answered)
      verified = Boolean(status?.valid);
      const existing = await Subscription.findOne({ licenseKeyHash: sha256(body.license_key.trim()) }).lean();
      if (existing) {
        linkedUserId = existing.userId;
        await recheckSubscription(String(existing._id)).catch(() => undefined);
      } else if (status?.valid && status.email) {
        // Automatic activation, only for an account whose email is verified (prevents claiming someone else's purchase)
        const user = await mongoClient().db().collection('user').findOne({ email: status.email.toLowerCase(), emailVerified: true });
        if (user) {
          linkedUserId = String(user._id);
          await activateLicense(linkedUserId, body.license_key, { incrementUses: false });
        }
      }
    } else if (body.sale_id || body.subscription_id) {
      const sub = await Subscription.findOne({ $or: [{ 'external.saleId': body.sale_id }, { 'external.subscriptionId': body.subscription_id }].filter((c) => Object.values(c)[0]) }).lean();
      if (sub) {
        linkedUserId = sub.userId;
        // Verified only if Gumroad's API actually answered (a network error keeps verified=false)
        verified = await recheckSubscription(String(sub._id)).then(() => true, () => false);
      }
    }
    await BillingEvent.updateOne({ eventId }, { $set: { verified, linkedUserId, processedAt: new Date() } });
    return new Response('OK');
  },
};
