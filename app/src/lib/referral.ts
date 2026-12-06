import 'server-only';
import { randomInt } from 'node:crypto';
import { ObjectId } from 'mongodb';
import { audit } from '@/models/AuditLog';
import { Subscription } from '@/models/Subscription';
import { mongoClient } from './db';

/**
 * Referral programme: a user shares their link (/r/CODE); a friend who signs up through it and
 * issues a first document earns both of them a free month of Pro.
 * The reward waits for that first issued document so that empty accounts earn nothing.
 */
export const REFERRAL_DAYS = 30;
/** Rewards a referrer can earn in total (limits abuse with throwaway accounts). */
export const REFERRAL_MAX = 12;
export const REFERRAL_COOKIE = 'mk_ref';
const DAY = 86_400_000;
// No 0/O, 1/I/L: easy to read aloud and type
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const isReferralCode = (v: unknown): v is string => typeof v === 'string' && /^[A-HJKMNP-Z2-9]{8}$/.test(v);

const users = () => mongoClient().db().collection('user');
const byId = (id: string): Record<string, unknown> => ({ _id: ObjectId.isValid(id) ? new ObjectId(id) : id });

/** The user's code, created on first use. */
export async function referralCodeOf(userId: string): Promise<string> {
  const u = await users().findOne(byId(userId) as never, { projection: { referralCode: 1 } });
  if (isReferralCode(u?.referralCode)) return u.referralCode;
  for (let i = 0; i < 5; i++) {
    const code = Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
    if (await users().findOne({ referralCode: code }, { projection: { _id: 1 } })) continue;
    // Only if still without a code (two tabs at once keep the same one)
    await users().updateOne({ ...byId(userId), referralCode: { $exists: false } } as never, { $set: { referralCode: code } });
    const after = await users().findOne(byId(userId) as never, { projection: { referralCode: 1 } });
    return after!.referralCode as string;
  }
  throw new Error('referral code');
}

/** At sign-up: remembers who invited the new user (never themselves, never twice). */
export async function recordReferral(newUserId: string, code: unknown): Promise<boolean> {
  if (!isReferralCode(code)) return false;
  const referrer = await users().findOne({ referralCode: code }, { projection: { _id: 1 } });
  if (!referrer || String(referrer._id) === newUserId) return false;
  const res = await users().updateOne({ ...byId(newUserId), referredBy: { $exists: false } } as never, { $set: { referredBy: String(referrer._id) } });
  return res.modifiedCount === 1;
}

/** Adds a free month of Pro, after any Pro that already has an end date. */
export async function grantReferralMonth(userId: string, now = new Date()): Promise<Date> {
  const current = await Subscription.find({ userId, status: { $in: ['active', 'cancelled'] }, expiresAt: { $gt: now } })
    .select('expiresAt')
    .lean();
  const start = new Date(Math.max(now.getTime(), ...current.map((s) => new Date(s.expiresAt!).getTime())));
  const expiresAt = new Date(start.getTime() + REFERRAL_DAYS * DAY);
  await Subscription.create({ userId, plan: 'referral', provider: 'referral', status: 'active', startsAt: now, expiresAt });
  return expiresAt;
}

/**
 * After a document is issued: the first one of a referred user rewards both accounts, once.
 * The referrer's reward stops at REFERRAL_MAX; the new user's is always given.
 */
export async function rewardReferral(userId: string, now = new Date()): Promise<boolean> {
  const claimed = await users().findOneAndUpdate(
    { ...byId(userId), referredBy: { $exists: true }, referralRewardedAt: { $exists: false } } as never,
    { $set: { referralRewardedAt: now } },
    { projection: { referredBy: 1 } },
  );
  const referrerId = claimed?.referredBy as string | undefined;
  if (!referrerId) return false;
  await grantReferralMonth(userId, now);
  const earned = await users().countDocuments({ referredBy: referrerId, referralRewardedAt: { $exists: true } });
  if (earned <= REFERRAL_MAX) await grantReferralMonth(referrerId, now);
  await audit({ userId, actorId: userId, action: 'referral.reward', targetType: 'user', targetId: referrerId, details: { referrerRewarded: earned <= REFERRAL_MAX } });
  return true;
}

/** For the referral card: how many friends signed up, and how many months were earned. */
export async function referralStats(userId: string): Promise<{ signedUp: number; rewarded: number }> {
  const [signedUp, rewarded] = await Promise.all([
    users().countDocuments({ referredBy: userId }),
    users().countDocuments({ referredBy: userId, referralRewardedAt: { $exists: true } }),
  ]);
  return { signedUp, rewarded: Math.min(rewarded, REFERRAL_MAX) };
}
