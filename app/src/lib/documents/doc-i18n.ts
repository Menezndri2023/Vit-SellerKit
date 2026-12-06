/**
 * Texts printed on documents (PDF, shared page, emails to clients), per document language.
 * The app's interface languages (en, fr, ar) and the document languages (en, fr, es) differ:
 * Spanish documents have their own small message file and no Spanish interface.
 */
import { createTranslator } from 'next-intl';
import en from '../../../messages/en.json';
import fr from '../../../messages/fr.json';
import es from '../../../messages/doc-es.json';
import { DOC_LOCALES, type DocLocale } from '../catalog';

export type DocMessages = { doc: typeof en.doc; catalog: { units: typeof en.catalog.units; vat: typeof en.catalog.vat } };

const MESSAGES: Record<DocLocale, DocMessages> = { en, fr, es };

/** Any stored value → a supported document language (unknown → English). */
export const docLang = (v: string | null | undefined): DocLocale => ((DOC_LOCALES as readonly string[]).includes(v ?? '') ? (v as DocLocale) : 'en');

export const docMessages = (lang: DocLocale): DocMessages => MESSAGES[lang];

/** Intl locale for amounts and dates on documents. */
export const docIntl = (lang: DocLocale) => ({ en: 'en-GB', fr: 'fr-FR', es: 'es-ES' })[lang];

/** French typography puts a space before the colon; English and Spanish don't. */
export const docColon = (lang: DocLocale) => (lang === 'fr' ? ' :' : ':');

/** Interface locale whose routes serve a document of this language (the shared page /{locale}/d/…). */
export const docRouteLocale = (lang: DocLocale) => (lang === 'es' ? 'en' : lang);

/** next-intl translator over the document messages (same API as getTranslations). */
export function docTranslator<N extends 'doc' | 'catalog'>(lang: DocLocale, namespace: N) {
  return createTranslator({ locale: lang, messages: MESSAGES[lang] as unknown as typeof en, namespace });
}
