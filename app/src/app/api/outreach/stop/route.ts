import { isValidStop, stopContact } from '@/lib/admin/outreach';
import { connectDb } from '@/lib/db';

const page = (body: string, status = 200) =>
  new Response(
    `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Margokit</title></head><body style="font-family:system-ui,sans-serif;background:#f8fafc;color:#0f172a;display:grid;place-items:center;min-height:100vh;margin:0;padding:16px"><main style="max-width:440px;background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:28px"><p style="font-weight:800;margin:0 0 16px">Margokit</p>${body}</main></body></html>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
  );
const params = (req: Request) => {
  const q = new URL(req.url).searchParams;
  return { p: q.get('p') ?? '', t: q.get('t') ?? '' };
};

/** Asks first: mail scanners that open links must not refuse on someone's behalf. */
export async function GET(req: Request) {
  const { p, t } = params(req);
  if (!isValidStop(p, t)) return page('<p>Ce lien n’est pas valide.</p>', 400);
  return page(`<p>Ne plus recevoir de message de notre part ?</p><form method="post" action="/api/outreach/stop?p=${p}&t=${t}"><button style="margin-top:12px;height:44px;padding:0 20px;border:0;border-radius:12px;background:#a3e635;color:#0f172a;font-weight:700;cursor:pointer">Ne plus me contacter</button></form>`);
}

export async function POST(req: Request) {
  const { p, t } = params(req);
  if (!isValidStop(p, t)) return page('<p>Ce lien n’est pas valide.</p>', 400);
  await connectDb();
  await stopContact(p);
  return page('<p>C’est fait : nous ne vous écrirons plus.</p>');
}
