import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { PageHeader } from '@/components/form/fields';
import AccountSection from '@/components/settings/AccountSection';
import { NewsletterSection } from '@/components/newsletter/NewsletterChoice';
import { newsletterOf } from '@/lib/newsletter';
import OnlinePaymentsSection from '@/components/settings/OnlinePaymentsSection';
import RemindersSection from '@/components/settings/RemindersSection';
import TwoFactorSection from '@/components/settings/TwoFactorSection';
import SettingsTabs, { TabPanel } from '@/components/settings/SettingsTabs';
import { SETTINGS_TABS, type SettingsTab } from '@/components/settings/tabs';
import { hasActivePro } from '@/lib/plan';
import { paypalConfigured } from '@/lib/payments/paypal';
import LogoForm from '@/components/settings/LogoForm';
import ProfileForm, { type ProfileValues } from '@/components/settings/ProfileForm';
import { ObjectId } from 'mongodb';
import { connectDb, mongoClient } from '@/lib/db';
import { countryOptions } from '@/lib/countries';
import { guessCountry } from '@/lib/geo';
import { plain } from '@/lib/serialize';
import { requireUser } from '@/lib/session';
import { BusinessProfile } from '@/models/BusinessProfile';

export default async function SettingsPage({ params, searchParams }: PageProps<'/[locale]/app/settings'>) {
  const { locale } = await params;
  const { twofa, tab, doc } = await searchParams;
  setRequestLocale(locale);
  const user = await requireUser(locale);
  const t = await getTranslations('settings');
  await connectDb();
  const profile = await BusinessProfile.findOne({ userId: user.id }).lean();
  // Two-factor authentication applies to password sign-in: accounts created with Google only have none
  const hasPassword = Boolean(
    await mongoClient().db().collection('account').findOne({ providerId: 'credential', userId: { $in: [user.id, ...(ObjectId.isValid(user.id) ? [new ObjectId(user.id)] : [])] } }, { projection: { _id: 1 } }),
  );
  const [isPro, newsletter] = await Promise.all([hasActivePro(user.id), newsletterOf(user.id)]);
  // The admin two-factor requirement lands on the Account tab
  const initialTab: SettingsTab = twofa === 'required' ? 'account' : SETTINGS_TABS.includes(tab as SettingsTab) ? (tab as SettingsTab) : 'business';
  const values = profile ? plain<ProfileValues & { logo?: { key?: string } }>(profile) : { email: user.email };

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      {typeof doc === 'string' && /^[0-9a-f]{24}$/.test(doc) && (
        // Came from a draft to complete a missing detail
        <Link href={`/app/documents/${doc}`} className="flex items-center justify-between gap-4 rounded-2xl bg-primary-soft px-5 py-4 text-sm font-semibold text-primary-ink hover:underline">
          {t('backToDraft')} <span aria-hidden className="inline-block rtl:-scale-x-100">→</span>
        </Link>
      )}
      <SettingsTabs initial={initialTab} label={t('title')} labels={{ business: t('tabBusiness'), documents: t('tabDocuments'), payment: t('tabPayment'), reminders: t('tabReminders'), account: t('tabAccount') }}>
        <TabPanel id="business">
          <LogoForm logoKey={values.logo?.key} disabled={!profile} />
        </TabPanel>
        {paypalConfigured() && (
          <TabPanel id="payment">
            <OnlinePaymentsSection paypalEmail={profile?.onlinePayments?.paypalEmail ?? undefined} isPro={isPro} />
          </TabPanel>
        )}
        <ProfileForm initial={values} isNew={!profile} defaultCountry={await guessCountry(locale)} countries={countryOptions(locale)} />
        <TabPanel id="reminders">
          <RemindersSection enabled={Boolean(profile?.reminders?.enabled)} isPro={isPro} />
        </TabPanel>
        <TabPanel id="account" className="flex flex-col gap-6">
          <TwoFactorSection enabled={Boolean(user.twoFactorEnabled)} hasPassword={hasPassword} isAdmin={user.role === 'admin'} required={twofa === 'required'} />
          <NewsletterSection on={Boolean(newsletter?.on)} />
          <AccountSection email={user.email} />
        </TabPanel>
      </SettingsTabs>
    </div>
  );
}
