import 'server-only';
import { ObjectId } from 'mongodb';
import { redirect } from '@/i18n/navigation';
import { mongoClient } from './db';

import { CONSENT_VERSION } from './consent-version';

export { CONSENT_VERSION };

export type ConsentRecord = { version: string; termsAcceptedAt: Date; transferAcceptedAt: Date; ip: string; userAgent?: string };

export async function consentOf(userId: string): Promise<ConsentRecord | null> {
  if (!ObjectId.isValid(userId)) return null;
  const u = await mongoClient().db().collection('user').findOne({ _id: new ObjectId(userId) }, { projection: { consent: 1 } });
  return (u?.consent as ConsentRecord | undefined) ?? null;
}

/** Signed-in areas: until the current consent is given, send the user to the consent page. */
export async function requireConsent(userId: string, locale: string, next = '/app'): Promise<void> {
  const c = await consentOf(userId);
  if (c?.version === CONSENT_VERSION) return;
  redirect({ href: { pathname: '/consent', query: { next } }, locale });
}

/** Only in-app paths are accepted after consent (no open redirect). */
export const safeNext = (next: unknown) => (typeof next === 'string' && /^\/(app|activate|admin)(\/[\w/-]*)?$/.test(next) ? next : '/app');
