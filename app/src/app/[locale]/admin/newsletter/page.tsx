import { getTranslations, setRequestLocale } from 'next-intl/server';
import NewsletterForm from '@/components/admin/NewsletterForm';
import { NEWSLETTER_PRESETS } from '@/content/newsletters';
import { Title } from '@/components/admin/ui';
import { connectDb, mongoClient } from '@/lib/db';
import { countAudience } from '@/lib/newsletter';
import { requireAdmin } from '@/lib/session';
import { siteUrl } from '@/lib/site-url';

// A send goes through up to 1000 recipients (10 Resend batch calls) before returning
export const maxDuration = 60;

export default async function AdminNewsletter({ params }: PageProps<'/[locale]/admin/newsletter'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const admin = await requireAdmin(locale);
  const t = await getTranslations('admin.newsletter');
  await connectDb();
  const users = mongoClient().db().collection('user');
  const [all, fr, en, ar, asked, declined] = await Promise.all([
    countAudience('all'),
    countAudience('fr'),
    countAudience('en'),
    countAudience('ar'),
    users.countDocuments({ newsletter: { $exists: true } }),
    users.countDocuments({ 'newsletter.on': false }),
  ]);
  const site = await siteUrl();
  const presets = await Promise.all(
    NEWSLETTER_PRESETS.map(async (p) => ({
      key: p.key,
      label: p.label,
      lang: p.lang,
      date: p.date,
      subject: p.subject,
      preview: p.preview,
      body: p.body,
      buttonLabel: p.button.label,
      buttonUrl: `${site}${p.button.path}`,
      note: p.note,
      sent: await users.countDocuments({ newsletterSent: p.key }),
      left: await countAudience(p.lang, p.key),
    })),
  );
  const first = admin.name?.split(' ')[0] || 'Margokit';

  return (
    <div className="flex flex-col gap-6">
      <Title title="Newsletter" subtitle="Seulement à ceux qui ont dit oui." />
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { label: t('subscribers'), value: all, hint: t('byLang', { fr, en, ar }) },
          { label: t('asked'), value: asked, hint: t('declined', { count: declined }) },
        ].map((c) => (
          <div key={c.label} className="rounded-2xl border border-line bg-surface p-5">
            <p className="text-sm text-muted">{c.label}</p>
            <p className="tabular mt-1 font-display text-2xl font-extrabold">{c.value}</p>
            <p className="mt-1 text-xs text-muted">{c.hint}</p>
          </div>
        ))}
        <div className="rounded-2xl border border-line bg-surface p-5 text-sm text-muted">{t('rules')}</div>
      </section>
      <NewsletterForm presets={presets} signature={`${first}, fondateur de Margokit\nVIT GLOBAL TECHNOLOGIES GROUP · margokit.com`} adminEmail={admin.email} />
    </div>
  );
}
