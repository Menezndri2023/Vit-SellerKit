import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/headers', () => ({ headers: async () => new Headers() }));

import { ObjectId } from 'mongodb';
import { startTestDb, stopTestDb } from '@/test/db';
import { mongoClient } from '@/lib/db';
import { getPlan } from '@/lib/plan';
import { Subscription } from '@/models/Subscription';
import { startTrial, trialAvailable } from './billing/trial';
import { REFERRAL_MAX, grantReferralMonth, isReferralCode, recordReferral, referralCodeOf, referralStats, rewardReferral } from './referral';

const NOW = new Date('2026-12-07T10:00:00Z');
const DAY = 86_400_000;
const users = () => mongoClient().db().collection('user');
async function newUser() {
  const _id = new ObjectId();
  await users().insertOne({ _id, email: `${_id}@example.com`, name: 'Test' });
  return String(_id);
}

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(async () => {
  await Subscription.deleteMany({});
  await users().deleteMany({});
});

describe('referral programme', () => {
  it('gives each user one stable, readable code', async () => {
    const u = await newUser();
    const [a, b] = await Promise.all([referralCodeOf(u), referralCodeOf(u)]);
    expect(a).toBe(b);
    expect(isReferralCode(a)).toBe(true);
    expect(a).not.toMatch(/[01ILO]/);
  });

  it('records the referrer once, never oneself, never an unknown code', async () => {
    const referrer = await newUser();
    const code = await referralCodeOf(referrer);
    expect(await recordReferral(referrer, code)).toBe(false);
    const friend = await newUser();
    expect(await recordReferral(friend, 'ABCDEFGH')).toBe(false);
    expect(await recordReferral(friend, 'lowercase')).toBe(false);
    expect(await recordReferral(friend, code)).toBe(true);
    const other = await referralCodeOf(await newUser());
    expect(await recordReferral(friend, other)).toBe(false);
    expect((await users().findOne({ _id: new ObjectId(friend) }))?.referredBy).toBe(referrer);
  });

  it('rewards both on the first document only, and gives Pro', async () => {
    const referrer = await newUser();
    const friend = await newUser();
    await recordReferral(friend, await referralCodeOf(referrer));
    const [first, second] = await Promise.all([rewardReferral(friend, NOW), rewardReferral(friend, NOW)]);
    expect([first, second].filter(Boolean)).toHaveLength(1);
    expect(await Subscription.countDocuments({ provider: 'referral', userId: friend })).toBe(1);
    expect(await Subscription.countDocuments({ provider: 'referral', userId: referrer })).toBe(1);
    expect(await rewardReferral(await newUser(), NOW)).toBe(false);
    expect(await referralStats(referrer)).toEqual({ signedUp: 1, rewarded: 1 });
  });

  it('adds the month after Pro already running, and keeps the 7-day trial available', async () => {
    const u = await newUser();
    expect(await startTrial(u, NOW)).toMatchObject({ ok: true });
    const end = await grantReferralMonth(u, NOW);
    expect(end.getTime()).toBe(NOW.getTime() + 7 * DAY + 30 * DAY);
    const v = await newUser();
    await grantReferralMonth(v, NOW);
    expect(await trialAvailable(v)).toBe(true);
    expect(await startTrial(v, NOW)).toMatchObject({ ok: true });
    expect((await getPlan(v)).plan).toBe('pro');
  });

  it(`stops rewarding the referrer after ${REFERRAL_MAX} friends, the friends still get theirs`, async () => {
    const referrer = await newUser();
    const code = await referralCodeOf(referrer);
    for (let i = 0; i < REFERRAL_MAX + 2; i++) {
      const f = await newUser();
      await recordReferral(f, code);
      await rewardReferral(f, NOW);
      expect(await Subscription.countDocuments({ provider: 'referral', userId: f })).toBe(1);
    }
    expect(await Subscription.countDocuments({ provider: 'referral', userId: referrer })).toBe(REFERRAL_MAX);
    expect((await referralStats(referrer)).rewarded).toBe(REFERRAL_MAX);
  });
});
