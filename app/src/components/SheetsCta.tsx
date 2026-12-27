import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';

export default async function SheetsCta() {
  const t = await getTranslations('landing');
  return (
    <section className="mx-auto w-full max-w-6xl px-4 sm:px-6">
      <div className="rounded-2xl bg-ink p-6 text-bg sm:p-10">
        <h2 className="font-display text-2xl font-bold sm:text-3xl">{t('sheetsTitle')}</h2>
        <p className="mt-3 max-w-2xl opacity-80">{t('sheetsText')}</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link href="/packs/seller-pack" className="grid h-12 place-items-center rounded-xl bg-primary px-6 font-semibold text-on-primary hover:brightness-95">
            {t('sheetsPack')}
          </Link>
          <Link href="/packs/tracker" className="grid h-12 place-items-center rounded-xl border border-bg/30 px-6 font-semibold hover:bg-bg/10">
            {t('sheetsTracker')}
          </Link>
        </div>
      </div>
    </section>
  );
}
