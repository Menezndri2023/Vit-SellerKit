'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { authClient } from '@/lib/auth-client';
import { trackMeta } from '@/components/MetaPixel';
import { CONSENT_VERSION } from '@/lib/consent-version';
import { Alert, Field, GoogleButton, SubmitButton, useAuthError } from './ui';

export default function SignupForm({ google }: { google: boolean }) {
  const t = useTranslations('auth');
  const tc = useTranslations('consent');
  const locale = useLocale();
  const message = useAuthError();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  const callbackURL = `/${locale}/app`;

  const termsLink = (chunks: React.ReactNode) => (
    <Link href="/legal/terms" target="_blank" className="font-semibold text-primary-ink underline">
      {chunks}
    </Link>
  );
  const privacyLink = (chunks: React.ReactNode) => (
    <Link href="/legal/privacy" target="_blank" className="font-semibold text-primary-ink underline">
      {chunks}
    </Link>
  );

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get('email'));
    setPending(true);
    setError(null);
    const { error } = await authClient.signUp.email({
      name: String(form.get('name')),
      email,
      password: String(form.get('password')),
      uiLocale: locale,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      callbackURL,
      // Both boxes are required by the form: recorded with the account (lib/auth.ts), no second screen
      consentVersion: CONSENT_VERSION,
      acceptTerms: form.get('terms') === 'on',
      acceptTransfer: form.get('transfer') === 'on',
      acceptNews: form.get('news') === 'on',
    } as Parameters<typeof authClient.signUp.email>[0]);
    setPending(false);
    if (error) return setError(message(error));
    trackMeta('CompleteRegistration', { content_name: 'signup-email' });
    setSentTo(email);
  }

  if (sentTo) {
    return (
      <div className="flex flex-col gap-4 text-center">
        <h2 className="font-display text-xl font-bold">{t('checkTitle')}</h2>
        <p className="text-muted">{t('checkText', { email: sentTo })}</p>
        {resent ? (
          <Alert tone="success">{t('resent')}</Alert>
        ) : (
          <button
            type="button"
            className="text-sm font-semibold text-primary-ink hover:underline"
            onClick={async () => {
              await authClient.sendVerificationEmail({ email: sentTo, callbackURL });
              setResent(true);
            }}
          >
            {t('resend')}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {google && (
        <>
          <GoogleButton label={t('google')} onClick={() => authClient.signIn.social({ provider: 'google', callbackURL, errorCallbackURL: `/${locale}/login?error=google` })} />
          <div className="flex items-center gap-3 text-xs uppercase text-muted">
            <span className="h-px flex-1 bg-line" />
            {t('or')}
            <span className="h-px flex-1 bg-line" />
          </div>
        </>
      )}
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field label={t('name')} name="name" autoComplete="name" required maxLength={100} />
        <Field label={t('email')} name="email" type="email" autoComplete="email" required />
        <Field label={t('password')} name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} hint={t('passwordHint')} />
        <label className="flex gap-3 text-sm leading-relaxed">
          <input type="checkbox" name="terms" required className="mt-1 size-5 shrink-0 accent-[var(--primary-ink)]" />
          <span>{tc.rich('terms', { terms: termsLink, privacy: privacyLink })}</span>
        </label>
        <label className="flex gap-3 text-sm leading-relaxed">
          <input type="checkbox" name="transfer" required className="mt-1 size-5 shrink-0 accent-[var(--primary-ink)]" />
          <span>{tc.rich('transfer', { privacy: privacyLink })}</span>
        </label>
        <label className="flex gap-3 text-sm leading-relaxed text-muted">
          <input type="checkbox" name="news" className="mt-1 size-5 shrink-0 accent-[var(--primary-ink)]" />
          <span>{tc('news')}</span>
        </label>
        {error && <Alert tone="error">{error}</Alert>}
        <SubmitButton pending={pending}>{t('signupSubmit')}</SubmitButton>
      </form>
      <p className="text-center text-sm text-muted">
        {t('haveAccount')}{' '}
        <Link href="/login" className="font-semibold text-primary-ink hover:underline">
          {t('loginLink')}
        </Link>
      </p>
    </div>
  );
}
