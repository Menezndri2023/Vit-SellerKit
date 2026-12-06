#!/usr/bin/env node
// Checks Margokit's PayPal REST app against the real PayPal API before turning online payment on:
// creates a 1.00 EUR order paid to ANOTHER PayPal account (the way Margokit pays each seller),
// waits for you to approve it in the browser, captures it and prints the result.
// Credentials are typed hidden and never written to disk. Usage (from app/):
//   node scripts/paypal-check.mjs
import { createInterface } from 'node:readline';
import { stdin, stdout } from 'node:process';

function ask(question, hidden = false) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: stdin, output: stdout, terminal: true });
    if (hidden) rl._writeToOutput = (s) => (s.includes(question) ? stdout.write(s) : null);
    rl.question(question, (a) => {
      rl.close();
      if (hidden) stdout.write('\n');
      resolve(a.trim());
    });
  });
}

const env = (await ask('Environment, sandbox or live [sandbox]: ')) || 'sandbox';
const base = env === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
const id = await ask('PayPal Client ID: ');
const secret = await ask('PayPal Secret (hidden): ', true);
const payee = await ask(env === 'live' ? 'PayPal email of the account that should RECEIVE the 1 € (not the app owner): ' : 'Email of a SECOND sandbox business account (receives the payment): ');

const auth = await fetch(`${base}/v1/oauth2/token`, { method: 'POST', headers: { Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials' });
if (!auth.ok) {
  console.log(`✗ Credentials refused by PayPal (${auth.status}). Check the Client ID / Secret and the environment.`);
  process.exit(1);
}
const { access_token } = await auth.json();
console.log('✓ Credentials accepted');
const api = (path, body) => fetch(`${base}${path}`, { method: body ? 'POST' : 'GET', headers: { Authorization: `Bearer ${access_token}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }).then(async (r) => ({ status: r.status, data: await r.json().catch(() => ({})) }));

const order = await api('/v2/checkout/orders', {
  intent: 'CAPTURE',
  purchase_units: [{ custom_id: 'margokit-check', description: 'Margokit payment check', amount: { currency_code: 'EUR', value: '1.00' }, payee: { email_address: payee } }],
  payment_source: { paypal: { experience_context: { brand_name: 'Margokit check', shipping_preference: 'NO_SHIPPING', user_action: 'PAY_NOW', return_url: 'https://margokit.com/en?paypal-check=ok', cancel_url: 'https://margokit.com/en?paypal-check=cancel' } } },
});
const approve = order.data.links?.find((l) => l.rel === 'payer-action')?.href;
if (order.status >= 300 || !approve) {
  console.log(`✗ PayPal refused an order paid to another account (${order.status}):`);
  console.log(JSON.stringify(order.data, null, 2).slice(0, 1500));
  process.exit(1);
}
console.log('✓ Order created with the other account as payee');
console.log(`\nOpen this link, log in with a ${env === 'live' ? 'PayPal account that is NOT the receiver' : 'sandbox PERSONAL account'} and pay:\n\n  ${approve}\n\nWaiting for the approval (up to 10 minutes)…`);

for (let i = 0; i < 120; i++) {
  await new Promise((r) => setTimeout(r, 5000));
  const o = await api(`/v2/checkout/orders/${order.data.id}`);
  if (o.data.status === 'APPROVED') break;
  if (i === 119) {
    console.log('✗ Not approved in time.');
    process.exit(1);
  }
}
const cap = await api(`/v2/checkout/orders/${order.data.id}/capture`, {});
const c = cap.data.purchase_units?.[0]?.payments?.captures?.[0];
if (cap.data.status === 'COMPLETED' && c?.status === 'COMPLETED') {
  console.log(`✓ Captured ${c.amount.value} ${c.amount.currency_code}, paid to ${cap.data.purchase_units[0].payee?.email_address}. Online payment works with this app.`);
  if (env === 'live') console.log('  Refund the 1 € from the receiving PayPal account if you want it back.');
} else {
  console.log(`✗ Capture failed (${cap.status}):`);
  console.log(JSON.stringify(cap.data, null, 2).slice(0, 1500));
  process.exit(1);
}
