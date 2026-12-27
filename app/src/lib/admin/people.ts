import 'server-only';
import { ObjectId } from 'mongodb';
import { mongoClient } from '../db';
import { grantsAccess } from '../plan';
import { AuditLog } from '@/models/AuditLog';
import { BusinessProfile } from '@/models/BusinessProfile';
import { Client } from '@/models/Client';
import { Document } from '@/models/Document';
import { Subscription } from '@/models/Subscription';
import { stageOf, type UserStage } from './stages';

export type Access = 'free' | 'paid' | 'offered' | 'trial';
export type Person = {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
  lang: 'fr' | 'en' | 'ar';
  country: string | null;
  isAdmin: boolean;
  verified: boolean;
  optOut: boolean;
  hasProfile: boolean;
  clients: number;
  drafts: number;
  issued: number;
  lastSeenAt: Date | null;
  lastEmailAt: Date | null;
  access: Access;
  stage: UserStage;
};

type UserRow = { _id: ObjectId; name?: string; email?: string; createdAt?: Date; uiLocale?: string; role?: string; emailVerified?: boolean; emailOptOut?: boolean };

/**
 * Every account with where it stands. Only counts are read, never the content of someone's documents.
 * One grouped query per collection, so the cost does not grow with one query per user.
 */
export async function loadPeople(ids?: string[]): Promise<Person[]> {
  const db = mongoClient().db();
  const only = ids ? { userId: { $in: ids } } : {};
  const [users, profiles, clients, docs, subs, sessions, emails] = await Promise.all([
    db
      .collection<UserRow>('user')
      .find(ids ? { _id: { $in: ids.filter((i) => ObjectId.isValid(i)).map((i) => new ObjectId(i)) } } : {})
      .project<UserRow>({ name: 1, email: 1, createdAt: 1, uiLocale: 1, role: 1, emailVerified: 1, emailOptOut: 1 })
      .sort({ createdAt: -1 })
      .toArray(),
    BusinessProfile.find(only).select('userId address.country').lean(),
    Client.aggregate<{ _id: string; n: number }>([{ $match: only }, { $group: { _id: '$userId', n: { $sum: 1 } } }]),
    Document.aggregate<{ _id: string; drafts: number; issued: number }>([
      { $match: only },
      { $group: { _id: '$userId', drafts: { $sum: { $cond: [{ $eq: ['$status', 'draft'] }, 1, 0] } }, issued: { $sum: { $cond: [{ $eq: ['$status', 'draft'] }, 0, 1] } } } },
    ]),
    Subscription.find({ ...only, status: { $in: ['active', 'cancelled'] } }).select('userId provider status expiresAt').lean(),
    db.collection('session').aggregate<{ _id: unknown; at: Date }>([{ $group: { _id: '$userId', at: { $max: '$updatedAt' } } }]).toArray(),
    AuditLog.aggregate<{ _id: string; at: Date }>([{ $match: { ...only, action: { $in: ['admin.email', 'admin.verification', 'auto.email'] } } }, { $group: { _id: '$userId', at: { $max: '$at' } } }]),
  ]);
  const byId = <T extends { _id: unknown }>(rows: T[]) => new Map(rows.map((r) => [String(r._id), r]));
  const profile = new Map(profiles.map((p) => [p.userId, p.address?.country ?? null]));
  const [clientOf, docOf, seen, mailed] = [byId(clients), byId(docs), byId(sessions), byId(emails)];
  const accessOf = (id: string): Access => {
    const active = subs.filter((s) => s.userId === id && grantsAccess(s)).map((s) => s.provider);
    return active.includes('gumroad') ? 'paid' : active.some((p) => p === 'manual' || p === 'referral') ? 'offered' : active.includes('trial') ? 'trial' : 'free';
  };

  return users.map((u) => {
    const id = String(u._id);
    const facts = { verified: Boolean(u.emailVerified), hasProfile: profile.has(id), drafts: docOf.get(id)?.drafts ?? 0, issued: docOf.get(id)?.issued ?? 0 };
    const access = accessOf(id);
    return {
      id,
      name: u.name ?? '',
      email: u.email ?? '',
      createdAt: u.createdAt ?? new Date(0),
      lang: u.uiLocale === 'fr' || u.uiLocale === 'ar' ? u.uiLocale : 'en',
      country: profile.get(id) ?? null,
      isAdmin: u.role === 'admin',
      optOut: Boolean(u.emailOptOut),
      clients: clientOf.get(id)?.n ?? 0,
      lastSeenAt: seen.get(id)?.at ?? null,
      lastEmailAt: mailed.get(id)?.at ?? null,
      access,
      stage: stageOf({ ...facts, paying: access === 'paid' }),
      ...facts,
    };
  });
}

/** Sign-up → paying, each step counted among real users (admins left out). */
export function funnel(people: Person[]) {
  const p = people.filter((x) => !x.isAdmin);
  return [
    { label: 'Inscrits', n: p.length },
    { label: 'E-mail confirmé', n: p.filter((x) => x.verified).length },
    { label: 'Entreprise renseignée', n: p.filter((x) => x.hasProfile).length },
    { label: 'Brouillon ou facture', n: p.filter((x) => x.drafts + x.issued > 0).length },
    { label: 'Première facture émise', n: p.filter((x) => x.issued > 0).length },
    { label: 'Client Pro payant', n: p.filter((x) => x.access === 'paid').length },
  ];
}
