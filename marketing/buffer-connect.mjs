#!/usr/bin/env node
// Asks for the Buffer API key (hidden), checks it against Buffer, saves it in private/buffer.env
// (gitignored, readable by this user only) and lists the connected channels. Publishes nothing.
//   node marketing/buffer-connect.mjs          (add --saved to re-check the key already saved)
import { chmodSync, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const FILE = fileURLToPath(new URL('../private/buffer.env', import.meta.url));

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => (s.includes(question) ? process.stdout.write(question) : null);
    rl.question(question, (a) => {
      rl.close();
      process.stdout.write('\n');
      resolve(a.trim());
    });
  });
}

const saved = process.argv.includes('--saved');
const key = saved
  ? readFileSync(FILE, 'utf8').match(/^BUFFER_API_KEY=(.+)$/m)?.[1]
  : await askHidden('Colle ta clé Buffer (elle reste invisible), puis Entrée : ');
if (!key) {
  console.log('✗ Aucune clé reçue.');
  process.exit(1);
}

async function gql(query, variables) {
  const r = await fetch('https://api.buffer.com', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  const body = await r.json().catch(() => ({}));
  if (!r.ok || body.errors) {
    console.log(`✗ Buffer a refusé la demande (${r.status}) : ${body.errors?.[0]?.message ?? 'réponse illisible'}`);
    process.exit(1);
  }
  return body.data;
}

const { account } = await gql('query { account { organizations { id name } } }');
if (!saved) {
  writeFileSync(FILE, `BUFFER_API_KEY=${key}\n`, { mode: 0o600 });
  chmodSync(FILE, 0o600);
}
console.log('✓ Clé acceptée' + (saved ? '' : ' et enregistrée dans private/buffer.env'));

let count = 0;
for (const org of account.organizations) {
  const { channels } = await gql(
    'query($id: OrganizationId!) { channels(input: { organizationId: $id }) { id name displayName service isQueuePaused } }',
    { id: org.id },
  );
  for (const c of channels) {
    count++;
    console.log(`  • ${c.service} : ${c.displayName || c.name} (${c.name})${c.isQueuePaused ? ' — file en pause' : ''}`);
  }
}
console.log(count ? `${count} compte(s) connecté(s).` : 'Aucun compte connecté pour l’instant : ajoute-les dans Buffer → Channels.');
