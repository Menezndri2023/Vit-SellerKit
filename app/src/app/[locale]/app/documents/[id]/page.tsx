import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import DocumentActions from '@/components/documents/DocumentActions';
import DocumentEditor from '@/components/documents/DocumentEditor';
import DocumentView from '@/components/documents/DocumentView';
import EInvoicePanel from '@/components/documents/EInvoicePanel';
import MarginPanel from '@/components/documents/MarginPanel';
import { einvoicingProvider } from '@/lib/einvoice/providers';
import PaymentsPanel from '@/components/documents/PaymentsPanel';
import RecurringPanel from '@/components/documents/RecurringPanel';
import RemindersPanel from '@/components/documents/RemindersPanel';
import { nextOccurrence } from '@/lib/recurring-schedule';
import { Recurrence } from '@/models/Recurrence';
import { hasActivePro } from '@/lib/plan';
import { upcomingReminder } from '@/lib/reminders-schedule';
import SharePanel from '@/components/documents/SharePanel';
import { formatMinor } from '@/lib/money';
import { isOpenInvoice } from '@/lib/payments/online';
import { PAYPAL_CURRENCIES, paypalConfigured } from '@/lib/payments/paypal';
import StatusBadge from '@/components/documents/StatusBadge';
import { Link } from '@/i18n/navigation';
import { connectDb } from '@/lib/db';
import { docIntl, docRouteLocale, docTranslator } from '@/lib/documents/doc-i18n';
import { docToEditor, editorData } from '@/lib/documents/editor-data';
import { findOwned, isoDay, todayIn } from '@/lib/documents/service';
import { displayStatus } from '@/lib/documents/status';
import { buildDocView } from '@/lib/documents/view-model';
import { guessCountry } from '@/lib/geo';
import { plain } from '@/lib/serialize';
import { requireUser } from '@/lib/session';
import { BusinessProfile } from '@/models/BusinessProfile';
import { Client } from '@/models/Client';

export default async function DocumentPage({ params }: PageProps<'/[locale]/app/documents/[id]'>) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const user = await requireUser(locale);
  await connectDb();
  const doc = await findOwned(user.id, id);
  if (!doc) notFound();
  const t = await getTranslations('documents');
  const tRec = await getTranslations('recurring');
  const today = todayIn((user as { timeZone?: string }).timeZone);
  const isDraft = doc.status === 'draft';

  const [profile, client] = await Promise.all([
    isDraft ? BusinessProfile.findOne({ userId: user.id }).lean() : null,
    isDraft && doc.clientId ? Client.findOne({ _id: doc.clientId, userId: user.id }).lean() : null,
  ]);
  const view = buildDocView(doc.toObject(), profile, client);
  const typeLabel = t(`types.${doc.type}`);
  const tDoc = docTranslator(view.lang, 'doc');
  // Keep {url} for the share link, filled in the browser once the link exists
  const fillTemplate = (tpl: string) =>
    tpl
      .replaceAll('{type}', tDoc(view.type).toLowerCase())
      .replaceAll('{number}', view.number ?? '')
      .replaceAll('{seller}', view.seller?.tradeName || view.seller?.legalName || '')
      .replaceAll('{amount}', formatMinor(view.totals.totalInclTax, view.currency, docIntl(view.lang)));
  const payable = doc.type === 'invoice' || doc.type === 'deposit_invoice';
  // The seller takes PayPal, but not in this currency: say why the client sees no « Pay » button
  const noPaypalButton =
    paypalConfigured() && isOpenInvoice(doc) && !PAYPAL_CURRENCIES.has(doc.currency) && Boolean((await BusinessProfile.findOne({ userId: user.id }).select('onlinePayments').lean())?.onlinePayments?.paypalEmail);
  const platform = einvoicingProvider();

  const actions = <DocumentActions id={id} type={doc.type} status={doc.status} typeLabel={typeLabel} clientId={doc.clientId ?? undefined} />;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <Link href="/app/documents" className="text-sm text-muted hover:text-ink">
        <span className="inline-block rtl:-scale-x-100">←</span> {t('view.back')}
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">
          {typeLabel} {doc.number ?? ''}
        </h1>
        <StatusBadge status={displayStatus(doc, today)} />
      </div>
      {doc.precedingInvoice?.number && <p className="text-sm text-muted">{t('view.creditFor', { number: doc.precedingInvoice.number })}</p>}
      {doc.convertedFromId && <p className="text-sm text-muted">{t('view.convertedFrom')}</p>}

      {/* A draft is there to be issued, an issued document to be sent */}
      {isDraft && actions}
      <SharePanel
        id={id}
        isDraft={isDraft}
        exportable={['invoice', 'credit_note', 'deposit_invoice'].includes(doc.type)}
        docLang={docRouteLocale(view.lang)}
        buyerEmail={view.buyer?.email}
        buyerPhone={(view.buyer as { phone?: string } | null)?.phone}
        emailMessage={fillTemplate(tDoc.raw('emailBody') as string)}
        whatsappTemplate={fillTemplate(tDoc.raw('whatsapp') as string)}
      />
      {!isDraft && actions}
      {noPaypalButton && <p className="rounded-xl border border-warn/30 bg-warn/10 px-4 py-3 text-sm">{t('view.noPaypalButton', { currency: doc.currency })}</p>}

      {isDraft ? (
        <>
          <p className="rounded-xl bg-primary-soft px-4 py-3 text-sm text-primary-ink">{doc.recurrenceId ? tRec('fromRecurring') : t('view.draftNotice')}</p>
          <DocumentEditor initial={docToEditor(doc.toObject(), locale)} {...await editorData(user.id, await guessCountry(locale))} />
          <DocumentView doc={view} />
        </>
      ) : (
        <>
          {payable && (
            <PaymentsPanel
              id={id}
              currency={doc.currency}
              payments={plain(doc.payments)}
              amountDue={doc.amountDue ?? 0}
              canAdd={['issued', 'sent'].includes(doc.status)}
              today={isoDay(today)}
            />
          )}
          <MarginPanel type={doc.type} currency={doc.currency} lines={doc.lines.map((l) => ({ qty: l.qty, net: l.net, unitCost: l.unitCost ?? undefined }))} />
          {platform && ['invoice', 'credit_note', 'deposit_invoice'].includes(doc.type) && (
            <EInvoicePanel id={id} provider={platform.name} lifecycle={plain(doc.einvoice?.lifecycle ?? [])} />
          )}
          {payable && doc.status !== 'paid' && doc.status !== 'cancelled' && (
            <RemindersPanel
              id={id}
              isPro={await hasActivePro(user.id)}
              accountEnabled={Boolean((await BusinessProfile.findOne({ userId: user.id }).select('reminders').lean())?.reminders?.enabled)}
              disabled={Boolean(doc.reminders?.disabled)}
              hasClientEmail={Boolean(doc.buyer?.email)}
              open={['issued', 'sent'].includes(doc.status) && (doc.amountDue ?? 0) > 0}
              sent={plain(doc.reminders?.sent ?? []) as { step: number; at: string; to: string }[]}
              next={upcomingReminder(doc.dueDate, (doc.reminders?.sent ?? []).map((s) => s.step ?? 0))?.toISOString() ?? null}
            />
          )}
          <DocumentView doc={view} />
          {payable && (
            <RecurringPanel
              id={id}
              isPro={await hasActivePro(user.id)}
              active={await Recurrence.findOne({ userId: user.id, sourceId: id, active: true })
                .lean()
                .then((r) => (r ? { id: String(r._id), frequency: r.frequency, nextDate: new Date(r.nextDate).toISOString(), createdCount: r.createdCount ?? 0 } : null))}
              defaultStart={isoDay(nextOccurrence(doc.issueDate > today ? doc.issueDate : today, 'monthly'))}
            />
          )}
          <p className="text-center text-sm text-muted">{t('view.locked')}</p>
        </>
      )}
    </div>
  );
}
