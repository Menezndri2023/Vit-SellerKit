import { mailboxConfigured, realMailbox } from '@/lib/admin/mailbox';
import { runOutreach } from '@/lib/admin/outreach';
import { safeEqual } from '@/lib/crypto';
import { connectDb } from '@/lib/db';
import { siteUrl } from '@/lib/site-url';
import { logSystemEvent } from '@/models/SystemEvent';

export const maxDuration = 60;

/** Prospecting campaigns (Vercel Cron, weekday mornings). Does nothing without a mailbox or an active campaign. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !safeEqual(req.headers.get('authorization') ?? '', `Bearer ${secret}`)) return new Response('Unauthorized', { status: 401 });
  if (!mailboxConfigured()) return Response.json({ skipped: 'no mailbox' });
  await connectDb();
  try {
    const report = await runOutreach(await siteUrl(), realMailbox());
    await logSystemEvent({ kind: 'outreach', ok: true, details: report });
    return Response.json(report);
  } catch (e) {
    await logSystemEvent({ kind: 'outreach', ok: false, error: (e as Error).message.replace(/[^\s"'<>@]+@[^\s"'<>]+/g, '•••') });
    return Response.json({ error: 'outreach failed' }, { status: 500 });
  }
}
