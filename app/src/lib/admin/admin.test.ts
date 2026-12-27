import { describe, expect, it } from 'vitest';
import { nextFollowUp, openLink, parseProspects } from './prospects';
import { messageFor, needsHelp, stageOf } from './stages';

describe('user stages', () => {
  const f = { verified: true, hasProfile: false, drafts: 0, issued: 0, paying: false };
  it('follows the way from sign-up to paying', () => {
    expect(stageOf({ ...f, verified: false })).toBe('unverified');
    expect(stageOf(f)).toBe('empty');
    expect(stageOf({ ...f, hasProfile: true })).toBe('ready');
    expect(stageOf({ ...f, drafts: 1 })).toBe('ready');
    expect(stageOf({ ...f, issued: 1 })).toBe('invoicing');
    expect(stageOf({ ...f, issued: 1, paying: true })).toBe('paying');
  });
  it('asks to help only people who are stuck, reachable and not written to recently', () => {
    const now = new Date('2026-12-27T10:00:00Z');
    const ago = (d: number) => new Date(now.getTime() - d * 86_400_000);
    const u = { stage: 'empty' as const, createdAt: ago(5), optOut: false, lastEmailAt: null };
    expect(needsHelp(u, now)).toBe(true);
    expect(needsHelp({ ...u, createdAt: ago(1) }, now)).toBe(false);
    expect(needsHelp({ ...u, createdAt: ago(60) }, now)).toBe(false);
    expect(needsHelp({ ...u, optOut: true }, now)).toBe(false);
    expect(needsHelp({ ...u, lastEmailAt: ago(3) }, now)).toBe(false);
    expect(needsHelp({ ...u, lastEmailAt: ago(20) }, now)).toBe(true);
    expect(needsHelp({ ...u, stage: 'invoicing' }, now)).toBe(false);
  });
  it('writes in the language of the user', () => {
    expect(messageFor('empty', 'fr', 'Awa Diop', 'https://x.test')!.body).toMatch(/^Bonjour Awa,[\s\S]*https:\/\/x\.test\/fr\/app\/settings/);
    expect(messageFor('ready', 'en', 'Awa', 'https://x.test')!.subject).toContain('first invoice');
    expect(messageFor('unverified', 'fr', 'Awa', 'https://x.test')).toBeNull();
  });
});

describe('prospects', () => {
  it('opens the right app with the message ready', () => {
    expect(openLink({ channel: 'whatsapp', contact: '+212 6 00-00 00 01', message: 'Salam & co' })).toBe('https://wa.me/212600000001?text=Salam%20%26%20co');
    expect(openLink({ channel: 'whatsapp', contact: 'abc' })).toBeNull();
    expect(openLink({ channel: 'instagram', contact: 'https://www.instagram.com/ma_boutique/' })).toBe('https://ig.me/m/ma_boutique');
    expect(openLink({ channel: 'email', contact: 'a@b.co' })).toBe('mailto:a@b.co');
    expect(openLink({ channel: 'website', contact: 'javascript:alert(1)', url: 'https://shop.test' })).toBe('https://shop.test');
    expect(openLink({ channel: 'other', contact: 'javascript:alert(1)' })).toBeNull();
  });
  it('reads a pasted table', () => {
    const { rows, skipped } = parseProspects('Boutique;Contact;URL;Pays;Cible;Message\nShop A;+212 600 000 001;https://a.test;ma;Margokit Pro;"Salam,\nligne 2"\n;x;;;;\nShop B;@shopb;pas-un-lien;;;');
    expect(skipped).toBe(1);
    expect(rows[0]).toMatchObject({ name: 'Shop A', channel: 'whatsapp', url: 'https://a.test', country: 'MA', target: 'pro', message: 'Salam,\nligne 2' });
    expect(rows[1]).toMatchObject({ name: 'Shop B', channel: 'instagram', url: undefined, target: 'packs', kind: 'seller' });
    expect(parseProspects('a;b\n1;2').error).toBe('noName');
    expect(parseProspects('nom').error).toBe('empty');
  });
  it('plans the next follow-up', () => {
    const now = new Date('2026-12-27T10:00:00Z');
    expect(nextFollowUp('contacted', now)?.toISOString()).toBe('2026-12-31T10:00:00.000Z');
    expect(nextFollowUp('won', now)).toBeNull();
  });
});
