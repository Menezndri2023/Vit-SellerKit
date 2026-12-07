import { describe, expect, it } from 'vitest';
import { NEWSLETTER_PRESETS } from '@/content/newsletters';
import { hasPlaceholder, newsletterBodyHtml, newsletterEmail } from './email';

describe('newsletter email', () => {
  it('turns paragraphs, lists, bold and https links into HTML, escaping the rest', () => {
    const html = newsletterBodyHtml('Bonjour <b>,\n\n- **un** ;\n- [guide](https://margokit.com/fr?a=1&b=2)\n\nFin');
    expect(html).toContain('&#60;b&#62;');
    expect(html).toContain('<ul');
    expect(html).toContain('<strong style="color:#0f172a">un</strong>');
    expect(html).toContain('<a href="https://margokit.com/fr?a=1&#38;b=2"');
    expect(html.match(/<p /g)).toHaveLength(2);
  });

  it('never makes a link from a non-https URL', () => {
    expect(newsletterBodyHtml('[x](javascript:alert(1))')).not.toContain('<a ');
  });

  it('spots a [placeholder] but not a link', () => {
    expect(hasPlaceholder('[Ton prénom], fondateur')).toBe(true);
    expect(hasPlaceholder('[guide](https://margokit.com)')).toBe(false);
  });

  it('has one-click unsubscribe headers and the link in both versions', () => {
    const e = newsletterEmail({ lang: 'fr', subject: 'S', preview: 'P', body: 'Corps', button: { label: 'Go', url: 'https://margokit.com/fr' }, signature: 'Moi' }, 'a@b.c', 'https://margokit.com', 'https://margokit.com/api/email/unsubscribe?u=1&k=news');
    expect(e.headers?.['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');
    expect(e.text).toContain('k=news');
    expect(e.html).toContain('Se désinscrire');
  });

  it('ships the campaign presets without placeholders and with tracked links', () => {
    expect(NEWSLETTER_PRESETS.map((p) => p.key)).toEqual(['E1-bilan', 'E2-paye-plus-vite', 'E3-ton-pays', 'E4-offre']);
    for (const p of NEWSLETTER_PRESETS) {
      expect(hasPlaceholder(`${p.subject} ${p.preview} ${p.body} ${p.button.label}`)).toBe(false);
      expect(p.button.path).toContain(`utm_content=${p.key}`);
    }
  });
});
