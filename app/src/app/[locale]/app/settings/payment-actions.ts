'use server';

import { refresh } from 'next/cache';
import { z } from 'zod';
import { connectDb } from '@/lib/db';
import { hasActivePro } from '@/lib/plan';
import { actionUser } from '@/lib/session';
import { audit } from '@/models/AuditLog';
import { BusinessProfile } from '@/models/BusinessProfile';

export type OnlinePaymentState = { error?: 'pro' | 'profile' | 'invalidEmail'; ok?: boolean; savedAt?: number };

/** Saves (or removes, when empty) the PayPal account that receives online invoice payments. Pro only to turn on. */
export async function savePaypalEmail(_prev: OnlinePaymentState, form: FormData): Promise<OnlinePaymentState> {
  const user = await actionUser();
  const raw = String(form.get('paypalEmail') ?? '').trim().toLowerCase();
  if (raw && !z.email().max(254).safeParse(raw).success) return { error: 'invalidEmail' };
  await connectDb();
  if (raw && !(await hasActivePro(user.id))) return { error: 'pro' };
  const res = await BusinessProfile.updateOne({ userId: user.id }, raw ? { $set: { 'onlinePayments.paypalEmail': raw } } : { $unset: { 'onlinePayments.paypalEmail': '' } });
  if (!res.matchedCount) return { error: 'profile' };
  await audit({ userId: user.id, actorId: user.id, action: raw ? 'payments.paypal.set' : 'payments.paypal.remove', targetType: 'user', targetId: user.id });
  refresh();
  return { ok: true, savedAt: Date.now() };
}
