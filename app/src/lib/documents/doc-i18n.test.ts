import { describe, expect, it } from 'vitest';
import { DOC_LOCALES } from '../catalog';
import { docColon, docIntl, docLang, docMessages, docRouteLocale, docTranslator } from './doc-i18n';
import { legalMentions } from './compliance';

const keys = (o: object) => Object.keys(o).sort();

describe('document languages', () => {
  it('every document language has every text of the English documents', () => {
    const en = docMessages('en');
    for (const l of DOC_LOCALES) {
      const m = docMessages(l);
      expect(keys(m.doc), l).toEqual(keys(en.doc));
      expect(keys(m.catalog.units), l).toEqual(keys(en.catalog.units));
      expect(keys(m.catalog.vat), l).toEqual(keys(en.catalog.vat));
    }
  });
  it('Spanish documents: texts, formats, and the English route for the shared page', () => {
    expect(docTranslator('es', 'doc')('invoice')).toBe('Factura');
    expect(docTranslator('es', 'doc')('tax', { rate: 21 })).toBe('IVA 21 %');
    expect(docIntl('es')).toBe('es-ES');
    expect(docColon('es')).toBe(':');
    expect(docRouteLocale('es')).toBe('en');
    expect(docRouteLocale('fr')).toBe('fr');
    expect(docLang('xx')).toBe('en');
    expect(docLang(undefined)).toBe('en');
  });
  it('legal mentions in Spanish', () => {
    const seller = { legalName: 'Atlas', address: { line1: 'x', city: 'Paris', country: 'FR' }, ids: [], vatRegime: 'standard' as const, latePenaltyText: 'Pénalités…', latePenaltyTextEn: 'Late penalties…' };
    const out = legalMentions({ type: 'invoice', lang: 'es', seller, buyer: { kind: 'business', name: 'B', address: { line1: 'x', city: 'Madrid', country: 'ES' }, ids: [] }, lines: [{ vatCategory: 'AE', taxRate: 0 }], operationCategory: 'services' });
    expect(out).toContain('Naturaleza de la operación: prestación de servicios');
    expect(out).toContain('Inversión del sujeto pasivo — IVA a cargo del destinatario');
    expect(out).toContain('Late penalties…');
    expect(out).toContain('Indemnización fija por costes de cobro en caso de retraso en el pago: 40 €');
  });
});

describe('country-aware money and tax wording', () => {
  it('writes dollars as "$" in English documents, other currencies unchanged', async () => {
    const { docMoneyIntl } = await import('./doc-i18n');
    const { formatMinor } = await import('../money');
    expect(formatMinor(240000, 'USD', docMoneyIntl('en', 'USD'))).toBe('$2,400.00');
    expect(formatMinor(240000, 'EUR', docMoneyIntl('en', 'EUR'))).toBe('€2,400.00');
    expect(docMoneyIntl('fr', 'USD')).toBe('fr-FR');
  });

  it('names the seller country’s tax when it is not a VAT', async () => {
    const { docTaxName } = await import('./doc-i18n');
    expect(docTaxName('en', 'US')).toBe('Sales tax');
    expect(docTaxName('fr', 'CA')).toBe('TPS/TVH');
    expect(docTaxName('en', 'FR')).toBeNull();
    expect(docTaxName('es', 'ES')).toBeNull();
    expect(docTaxName('fr', 'MA')).toBeNull();
  });
});
