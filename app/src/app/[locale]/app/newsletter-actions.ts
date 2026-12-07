'use server';

import { refresh } from 'next/cache';
import { connectDb } from '@/lib/db';
import { setNewsletter } from '@/lib/newsletter';
import { actionUser } from '@/lib/session';
import { audit } from '@/models/AuditLog';

/** The user's own choice, from Settings → Account or the one-time dashboard question. */
export async function chooseNewsletter(on: boolean, from: 'settings' | 'dashboard') {
  const user = await actionUser();
  await connectDb();
  await setNewsletter(user.id, on === true, from === 'dashboard' ? 'dashboard' : 'settings');
  await audit({ userId: user.id, actorId: user.id, action: on ? 'newsletter.subscribe' : 'newsletter.unsubscribe', targetType: 'user', targetId: user.id, details: { from } });
  refresh();
}
