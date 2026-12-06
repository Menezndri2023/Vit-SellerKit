import { buildQuickInvoice } from '@/lib/documents/quick-invoice';
import { pdfFileName, renderDocumentPdf } from '@/lib/pdf/render';
import { clientIp, rateLimit } from '@/lib/rate-limit';

/** Free invoice generator: form → PDF, no account, nothing stored. */
export async function POST(request: Request) {
  // 20 PDFs / 10 minutes / IP, shared by all serverless instances (MongoDB)
  if (!(await rateLimit('free-invoice', await clientIp(), 20, 600))) return Response.json({ error: 'rate_limited' }, { status: 429 });
  const body = await request.json().catch(() => null);
  // Honeypot field: bots fill every input
  if (!body || typeof body !== 'object' || (body as { website?: string }).website) return Response.json({ error: 'invalid' }, { status: 400 });

  const result = buildQuickInvoice(body);
  if (!result.ok) return Response.json({ error: result.error, line: result.line }, { status: 400 });

  const pdf = await renderDocumentPdf(result.view);
  return new Response(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${pdfFileName(result.view)}"`,
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
}
