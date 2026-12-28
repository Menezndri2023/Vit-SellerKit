import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { startTestDb, stopTestDb } from '@/test/db';
import { GET, POST } from '@/app/api/outreach/stop/route';
import { GUIDES } from '@/content/guides';
import { OUTREACH_TEMPLATE } from '@/content/outreach';
import { Campaign } from '@/models/Campaign';
import { Prospect } from '@/models/Prospect';
import { Suppression } from '@/models/Suppression';
import type { Mailbox, OutgoingMail } from './mailbox';
import { enroll, runOutreach, stopToken } from './outreach';
import { blockedReason, isBusinessAddress, render, unknownVariables } from './sequence';

const TUE = new Date('2027-01-05T08:00:00Z');
const plus = (d: number) => new Date(TUE.getTime() + d * 86_400_000);
const sent: OutgoingMail[] = [];
let answers = new Map<string, 'replied' | 'bounced'>();
const box: Mailbox = { send: async (m) => void sent.push(m), check: async (c) => new Map([...answers].filter(([id]) => c.some((x) => x.id === id))) };
const SITE = 'https://margokit.com';
const person = (n: number, extra = {}) => ({ name: `Studio ${n}`, channel: 'email' as const, contact: `contact@studio${n}.fr`, country: 'FR', message: 'Accroche.', ...extra });
const campaign = async (extra = {}) => String((await Campaign.create({ ...OUTREACH_TEMPLATE, status: 'active', startAt: TUE, dailyLimit: 2, ...extra }))._id);

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(async () => {
  sent.length = 0;
  answers = new Map();
  await Promise.all([Campaign.deleteMany({}), Prospect.deleteMany({}), Suppression.deleteMany({})]);
});

describe('who can be written to', () => {
  it('only published business addresses, in countries that allow it', () => {
    expect(isBusinessAddress('bonjour@studio.fr')).toBe(true);
    expect(isBusinessAddress('julie@studio.fr')).toBe(false);
    expect(isBusinessAddress('contact@gmail.com')).toBe(false);
    const ok = { channel: 'email', contact: 'contact@a.fr', country: 'FR', stage: 'new', message: 'x' };
    expect(blockedReason(ok)).toBeNull();
    expect(blockedReason({ ...ok, country: 'MA' })).toMatch(/accord préalable/);
    expect(blockedReason({ ...ok, channel: 'whatsapp' })).not.toBeNull();
    expect(blockedReason({ ...ok, optedOut: true })).not.toBeNull();
    expect(blockedReason({ ...ok, message: '' })).not.toBeNull();
  });
  it('campaigns speak for the brand, not for a person', () => {
    expect(render('{accroche}', { name: 'x', message: 'J’ai vu sur votre site vos projets.' })).toBe('Nous avons vu sur votre site vos projets.');
    for (const s of OUTREACH_TEMPLATE.steps) expect(s.subject + s.body).not.toMatch(/\bje\b|\bj[’']|Manasse/i);
  });
  it('the template has no unknown variable and links to a guide that exists', () => {
    for (const s of OUTREACH_TEMPLATE.steps) expect(unknownVariables(s.subject + s.body)).toEqual([]);
    const slug = render('{guide}', { name: 'x' });
    expect(GUIDES.some((g) => g.text.fr.slug === slug)).toBe(true);
  });
});

describe('runOutreach', () => {
  it('respects the first day, weekends, the daily limit, and never sends the same message twice', async () => {
    const id = await campaign();
    await Prospect.create([person(1), person(2), person(3), person(4, { country: 'MA' })]);
    expect(await enroll(id)).toBe(3);
    expect((await runOutreach(SITE, box, plus(-1))).sent).toBe(0);
    expect((await runOutreach(SITE, box, TUE)).sent).toBe(2);
    expect((await runOutreach(SITE, box, new Date(TUE.getTime() + 60_000))).sent).toBe(0);
    expect((await runOutreach(SITE, box, plus(1))).sent).toBe(1);
    expect((await runOutreach(SITE, box, plus(4))).sent).toBe(0); // Saturday
    expect(sent.map((m) => m.to).sort()).toEqual(['contact@studio1.fr', 'contact@studio2.fr', 'contact@studio3.fr']);
    expect(sent[0].text).toContain('Accroche.');
    expect(sent[0].text).toMatch(/Ne plus recevoir de message : https:\/\/margokit\.com\/api\/outreach\/stop\?p=/);
    // Second message 5 days after the first
    expect((await runOutreach(SITE, box, plus(6))).sent).toBe(2);
    expect(sent.at(-1)!.subject).toBe(OUTREACH_TEMPLATE.steps[1].subject);
  });

  it('stops on an answer or a bounce, and does not send when answers cannot be read', async () => {
    const id = await campaign({ dailyLimit: 5 });
    const [a, b, c] = await Prospect.create([person(1), person(2), person(3)]);
    await enroll(id);
    await runOutreach(SITE, box, TUE);
    await expect(runOutreach(SITE, { ...box, check: async () => { throw new Error('imap'); } }, plus(6))).rejects.toThrow('imap');
    expect(sent).toHaveLength(3);
    answers = new Map([[String(a._id), 'replied'], [String(b._id), 'bounced']]);
    expect(await runOutreach(SITE, box, plus(6))).toMatchObject({ sent: 1, replied: 1, bounced: 1 });
    expect(sent.at(-1)!.to).toBe(c.contact);
    expect(await Prospect.findById(a._id).lean()).toMatchObject({ stage: 'replied' });
  });

  it('a failed send is tried again later; a paused campaign sends nothing', async () => {
    const id = await campaign();
    await Prospect.create(person(1));
    await enroll(id);
    await expect(runOutreach(SITE, { ...box, send: async () => { throw new Error('smtp'); } }, TUE)).rejects.toThrow('smtp');
    expect(await Prospect.findOne().lean()).toMatchObject({ sent: 0, stage: 'new' });
    await Campaign.updateOne({ _id: id }, { status: 'paused' });
    expect((await runOutreach(SITE, box, TUE)).sent).toBe(0);
    await Campaign.updateOne({ _id: id }, { status: 'active' });
    expect((await runOutreach(SITE, box, TUE)).sent).toBe(1);
  });

  it('"do not contact me": asks, needs a valid link, and survives deletion and a new import', async () => {
    const id = await campaign();
    const p = await Prospect.create(person(1));
    const url = `${SITE}/api/outreach/stop?p=${p._id}&t=${stopToken(String(p._id))}`;
    expect((await GET(new Request(url))).status).toBe(200);
    expect(await Suppression.countDocuments()).toBe(0);
    expect((await POST(new Request(url.replace(/t=.*/, 't=x'), { method: 'POST' }))).status).toBe(400);
    expect((await POST(new Request(url, { method: 'POST' }))).status).toBe(200);
    await Prospect.deleteMany({});
    await Prospect.create(person(1));
    expect(await enroll(id)).toBe(0);
  });
});
