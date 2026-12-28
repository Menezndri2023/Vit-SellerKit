import { isValidObjectId } from 'mongoose';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import ClientForm, { type ClientValues } from '@/components/clients/ClientForm';
import { PageHeader } from '@/components/form/fields';
import { countryOptions } from '@/lib/countries';
import { connectDb } from '@/lib/db';
import { plain } from '@/lib/serialize';
import { requireUser } from '@/lib/session';
import { BusinessProfile } from '@/models/BusinessProfile';
import { Client } from '@/models/Client';

export default async function EditClientPage({ params, searchParams }: PageProps<'/[locale]/app/clients/[id]'>) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const { for: returnTo } = await searchParams;
  const user = await requireUser(locale);
  if (!isValidObjectId(id)) notFound();
  await connectDb();
  // userId in the query: another user's client is simply "not found"
  const [client, profile] = await Promise.all([Client.findOne({ _id: id, userId: user.id }).lean(), BusinessProfile.findOne({ userId: user.id }).select('address.country').lean()]);
  if (!client) notFound();
  const t = await getTranslations('clients');
  const values = plain<ClientValues>(client);
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <PageHeader title={t('editTitle')} subtitle={values.name} />
      <ClientForm initial={values} sellerCountry={profile?.address?.country} defaultCountry={values.address?.country ?? 'FR'} countries={countryOptions(locale)} returnTo={typeof returnTo === 'string' ? returnTo : undefined} />
    </div>
  );
}
