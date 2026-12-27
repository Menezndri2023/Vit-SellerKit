// Minimal stand-in for Gumroad's license API and PayPal's Orders API, used by the e2e tests only.
// POST /__register {key, product_id, email, ...purchase fields} registers a license.
// PayPal: /v1/oauth2/token, /v2/checkout/orders, /checkoutnow (payer approval → return_url),
// /v2/checkout/orders/:id/capture. GET /__paypal/orders lists created orders.
import { createServer } from 'node:http';

const port = Number(process.argv[2] ?? 3999);
const licenses = new Map();
const orders = new Map();
const json = (res, status, body) => res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
const read = (req) => new Promise((resolve) => { let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => resolve(b)); });

createServer(async (req, res) => {
  const body = await read(req);
  if (req.method === 'POST' && req.url === '/__register') {
    const l = JSON.parse(body);
    licenses.set(l.key, l);
    res.writeHead(200).end('ok');
    return;
  }
  if (req.method === 'POST' && req.url === '/v2/licenses/verify') {
    const p = new URLSearchParams(body);
    const l = licenses.get(p.get('license_key'));
    if (!l || l.product_id !== p.get('product_id')) {
      res.writeHead(404, { 'Content-Type': 'application/json' }).end(JSON.stringify({ success: false, message: 'That license does not exist for the provided product.' }));
      return;
    }
    const { key, ...purchase } = l;
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ success: true, uses: 1, purchase: { sale_id: `sale_${key}`, refunded: false, disputed: false, chargebacked: false, subscription_ended_at: null, subscription_cancelled_at: null, subscription_failed_at: null, ...purchase } }));
    return;
  }
  // ── PayPal ──
  const url = new URL(req.url, `http://localhost:${port}`);
  if (req.method === 'POST' && url.pathname === '/v1/oauth2/token') return json(res, 200, { access_token: 'mock-token', expires_in: 3600 });
  if (req.method === 'POST' && url.pathname === '/v2/checkout/orders') {
    const o = JSON.parse(body);
    const id = `ORDER${orders.size + 1}${Date.now().toString(36).toUpperCase()}`;
    orders.set(id, { ...o, id, approved: false, captured: false });
    return json(res, 201, { id, status: 'PAYER_ACTION_REQUIRED', links: [{ rel: 'payer-action', href: `http://localhost:${port}/checkoutnow?token=${id}` }] });
  }
  if (req.method === 'GET' && url.pathname === '/checkoutnow') {
    const o = orders.get(url.searchParams.get('token'));
    if (!o) return res.writeHead(404).end();
    o.approved = true;
    const back = new URL(o.payment_source.paypal.experience_context.return_url);
    back.searchParams.set('token', o.id);
    back.searchParams.set('PayerID', 'PAYER123');
    return res.writeHead(302, { Location: back.toString() }).end();
  }
  const cap = /^\/v2\/checkout\/orders\/([A-Z0-9]+)\/capture$/.exec(url.pathname);
  if (req.method === 'POST' && cap) {
    const o = orders.get(cap[1]);
    if (!o || !o.approved) return json(res, 422, { name: 'UNPROCESSABLE_ENTITY', details: [{ issue: 'ORDER_NOT_APPROVED' }] });
    o.captured = true;
    const u = o.purchase_units[0];
    return json(res, 201, { id: o.id, status: 'COMPLETED', purchase_units: [{ reference_id: u.reference_id, payee: u.payee, payments: { captures: [{ id: `CAP${o.id}`, status: /pending/.test(u.payee?.email_address ?? '') ? 'PENDING' : 'COMPLETED', custom_id: u.custom_id, amount: u.amount }] } }] });
  }
  if (req.method === 'GET' && url.pathname === '/__paypal/orders') return json(res, 200, [...orders.values()]);
  res.writeHead(404).end();
}).listen(port);
