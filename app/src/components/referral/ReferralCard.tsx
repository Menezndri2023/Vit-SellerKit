import { getLocale, getTranslations } from 'next-intl/server';
import { REFERRAL_MAX, referralCodeOf, referralStats } from '@/lib/referral';
import CopyLink from './CopyLink';

/** "Invite a friend: a free month of Pro for both of you." */
export default async function ReferralCard({ userId }: { userId: string }) {
  const t = await getTranslations('referral');
  const locale = await getLocale();
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
  const [code, stats] = await Promise.all([referralCodeOf(userId), referralStats(userId)]);
  const url = `${site}/${locale}/r/${code}`;
  return (
    <section aria-labelledby="referral-title" className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <h2 id="referral-title" className="font-display text-lg font-bold">
        {t('title')}
      </h2>
      <p className="mt-1 text-sm text-muted">{t('text', { max: REFERRAL_MAX })}</p>
      <div className="mt-4">
        <CopyLink url={url} labels={{ field: t('field'), copy: t('copy'), copied: t('copied'), share: t('share'), shareText: t('shareText') }} />
      </div>
      {stats.signedUp > 0 && <p className="mt-3 text-sm font-medium text-primary-ink">{t('stats', { signedUp: stats.signedUp, rewarded: stats.rewarded })}</p>}
    </section>
  );
}
