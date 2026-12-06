import { getTranslations, setRequestLocale } from 'next-intl/server';
import AuthHeading from '@/components/auth/AuthHeading';
import SignupForm from '@/components/auth/SignupForm';
import { redirect } from '@/i18n/navigation';
import { cookies } from 'next/headers';
import { googleEnabled } from '@/lib/env';
import { REFERRAL_COOKIE, isReferralCode } from '@/lib/referral';
import { getSession } from '@/lib/session';

export default async function SignupPage({ params }: PageProps<'/[locale]/signup'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (await getSession()) redirect({ href: '/app', locale });
  const t = await getTranslations('auth');
  const invited = isReferralCode((await cookies()).get(REFERRAL_COOKIE)?.value);
  const tr = await getTranslations('referral');
  return (
    <>
      <AuthHeading title={t('signupTitle')} subtitle={t('signupSubtitle')} />
      {invited && <p className="mb-5 rounded-xl bg-primary-soft px-4 py-3 text-sm font-medium text-primary-ink">{tr('invited')}</p>}
      <SignupForm google={googleEnabled()} />
    </>
  );
}
