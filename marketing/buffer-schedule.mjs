#!/usr/bin/env node
// Schedules the January campaign on Instagram and LinkedIn through Buffer, from campagne-2027/calendrier.csv.
//   node marketing/buffer-schedule.mjs                 shows what would be scheduled (changes nothing)
//   node marketing/buffer-schedule.mjs --go            uploads the files and schedules
//   add --with=N3-paypal,F2-fondateur                  also schedules posts held below
// Safe to run again: a post already in Buffer at the same time on the same account is skipped.
// Buffer Free keeps 10 scheduled posts per account: run again as posts go out.
import { readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const DIR = join(HERE, 'campagne-2027');
const KEY = readFileSync(join(HERE, '../private/buffer.env'), 'utf8').match(/^BUFFER_API_KEY=(.+)$/m)[1];
const GO = process.argv.includes('--go');
const WITH = new Set((process.argv.find((a) => a.startsWith('--with='))?.slice(7) ?? '').split(',').filter(Boolean));

// Not scheduled until the reason is cleared
const HELD = {
  'N3-paypal': 'after the real PayPal payment test',
  'K2-paye-plus-vite': 'after the real PayPal payment test',
  'F2-fondateur': 'after the real PayPal payment test',
  'N11-product-hunt': 'needs the Product Hunt link',
  'F3-fondateur': 'needs the Product Hunt link',
  'N7-offre': 'check the BONNEANNEE code first',
  'N13-dernier-jour': 'check the BONNEANNEE code first',
  'F4-fondateur': 'written on 24 January',
};
// The VIT GLOBAL accounts only, never VIT AUTO
const ACCOUNTS = { Instagram: ['instagram', 'vitglobaltech'], LinkedIn: ['linkedin', 'vit-global-technologies-group'] };
const TITLES = { 'K1-bilan-5-chiffres': 'Ton bilan 2026 en 5 chiffres', 'K2-paye-plus-vite': 'Être payé plus vite en 2027', 'K3-facture-france': 'Facture en France : les mentions oubliées', 'K4-facture-canada': 'Facture au Canada : les 3 paliers', 'K5-avant-apres': 'Avant / après Margokit' };

async function gql(query, variables) {
  const r = await fetch('https://api.buffer.com', { method: 'POST', headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ query, variables }) });
  const b = await r.json();
  if (!r.ok || b.errors) throw new Error(`Buffer ${r.status}: ${b.errors?.map((e) => e.message).join(' · ')}`);
  return b.data;
}
const b64 = (s) => Buffer.from(s).toString('base64');
async function upload(file, org) {
  const body = readFileSync(file);
  const r = await fetch('https://uploads.buffer.com/uploads', {
    method: 'POST',
    headers: { Authorization: `Bearer ${KEY}`, 'Tus-Resumable': '1.0.0', 'Content-Type': 'application/offset+octet-stream', 'Upload-Length': String(body.length), 'Upload-Metadata': `filename ${b64(basename(file))},organizationId ${b64(org)}` },
    body,
  });
  const text = await r.text();
  if (r.status !== 201) throw new Error(`upload ${basename(file)}: ${r.status} ${text.slice(0, 200)}`);
  return JSON.parse(text).id;
}

const org = (await gql('query { account { organizations { id } } }')).account.organizations[0].id;
const { channels } = await gql('query($i: OrganizationId!) { channels(input: { organizationId: $i }) { id name service } }', { i: org });
const channelOf = (net) => channels.find((c) => c.service === ACCOUNTS[net][0] && c.name === ACCOUNTS[net][1]);
const scheduled = (await gql('query($i: OrganizationId!) { posts(first: 100, input: { organizationId: $i, filter: { status: [scheduled] } }) { edges { node { channelId dueAt } } } }', { i: org })).posts.edges.map((e) => e.node);
const taken = new Set(scheduled.map((p) => `${p.channelId} ${new Date(p.dueAt).toISOString()}`));
const count = Object.fromEntries(channels.map((c) => [c.id, scheduled.filter((p) => p.channelId === c.id).length]));

const rows = readFileSync(join(DIR, 'calendrier.csv'), 'utf8').replace(/^﻿/, '').trim().split('\n').slice(1).map((l) => {
  const p = l.split(';');
  return { date: p[0], time: p[1], net: p[2], id: p[3], fmt: p[4], files: p[5] ? p[5].split(' | ').map((f) => join(DIR, 'rendu', f)) : [], text: JSON.parse(p.slice(6).join(';')) };
});

let failed = 0;
for (const r of rows) {
  if (!ACCOUNTS[r.net] || r.fmt === 'video') continue;
  const label = `${r.date} ${r.time} ${r.net.padEnd(9)} ${r.id} (${r.fmt}, ${r.files.length} file${r.files.length > 1 ? 's' : ''})`;
  // Paris time, UTC+1 for the whole campaign
  const dueAt = new Date(`${r.date}T${r.time}:00+01:00`);
  const channel = channelOf(r.net);
  if (!channel) throw new Error(`${r.net}: VIT GLOBAL account not connected in Buffer`);
  if (dueAt < Date.now()) continue;
  if (HELD[r.id] && !WITH.has(r.id)) { console.log(`– held      ${label}: ${HELD[r.id]}`); continue; }
  if (taken.has(`${channel.id} ${dueAt.toISOString()}`)) { console.log(`= already   ${label}`); continue; }
  if (count[channel.id] >= 10) { console.log(`– full      ${label}: 10 posts already scheduled, run again later`); continue; }
  if (r.text.includes('[')) { console.log(`– held      ${label}: text still has a placeholder`); continue; }
  count[channel.id]++;
  if (!GO) { console.log(`+ to do     ${label}`); continue; }
  try {
    const assets = [];
    for (const f of r.files) {
      const id = await upload(f, org);
      assets.push(r.fmt === 'document' ? { document: { id, title: TITLES[r.id] ?? r.id } } : { image: { id } });
    }
    const { createPost } = await gql('mutation($input: CreatePostInput!) { createPost(input: $input) { ... on PostActionSuccess { post { id dueAt } } ... on MutationError { message } } }', {
      input: { channelId: channel.id, text: r.text, assets, schedulingType: 'automatic', mode: 'customScheduled', dueAt: dueAt.toISOString(), ...(r.net === 'Instagram' ? { metadata: { instagram: { type: 'post', shouldShareToFeed: true } } } : {}) },
    });
    if (!createPost.post) throw new Error(createPost.message);
    console.log(`✓ scheduled ${label}`);
  } catch (e) {
    failed++;
    console.log(`✗ failed    ${label}: ${e.message}`);
  }
}
process.exit(failed ? 1 : 0);
