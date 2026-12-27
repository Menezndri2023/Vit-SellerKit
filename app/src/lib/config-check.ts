/**
 * Production configuration check, run by next.config.ts when Vercel builds the production
 * deployment: a missing variable fails the build instead of shipping localhost links,
 * "[Legal name]" placeholders on the legal pages or a Pro plan that can't be activated.
 * Pure function (no secrets are printed: only variable names).
 */
type Env = Record<string, string | undefined>;

export function productionConfigProblems(env: Env): string[] {
  const problems: string[] = [];
  const need = (name: string, why: string) => {
    if (!env[name]?.trim()) problems.push(`${name} is missing (${why})`);
  };

  const site = env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!site) problems.push('NEXT_PUBLIC_SITE_URL is missing (canonical domain: sitemap, metadata, links in emails)');
  else if (!/^https:\/\//.test(site) || /localhost|127\.0\.0\.1/.test(site)) problems.push('NEXT_PUBLIC_SITE_URL must be the public https:// domain, not localhost');

  need('MONGODB_URI', 'database');
  need('APP_ENCRYPTION_KEY', 'share links, license keys, activation codes');
  if ((env.BETTER_AUTH_SECRET?.length ?? 0) < 32) problems.push('BETTER_AUTH_SECRET is missing or shorter than 32 characters');
  // Email verification is mandatory at sign-up: without Resend nobody can open an account
  need('RESEND_API_KEY', 'sign-up confirmation and password reset emails');
  need('CRON_SECRET', 'protects /api/cron/daily declared in vercel.json');
  need('LEGAL_ENTITY', 'publisher shown in the terms and privacy policy');
  need('LEGAL_ADDRESS', 'publisher address shown in the terms and privacy policy');
  need('CONTACT_EMAIL', 'contact shown in the terms and privacy policy');

  if ((env.BILLING_PROVIDER ?? 'gumroad') === 'gumroad') {
    need('GUMROAD_PRODUCT_ID_MONTHLY', 'license verification of Margokit Pro Monthly');
    need('GUMROAD_PRODUCT_ID_LIFETIME', 'license verification of Margokit Pro Lifetime');
    need('GUMROAD_PING_SECRET', 'secret part of the Gumroad Ping URL');
    // Optional offers: product ID + URL, all or nothing (a URL without product ID would sell keys that can't be verified).
    // Prices are in lib/pricing.ts and must match Gumroad.
    const pairs = [
      ['Annual offer', 'GUMROAD_PRODUCT_ID_ANNUAL', 'GUMROAD_URL_ANNUAL'],
      ['Standard-tier monthly offer (Europe / North America)', 'GUMROAD_PRODUCT_ID_MONTHLY_STANDARD', 'GUMROAD_URL_MONTHLY_STANDARD'],
      ['Standard-tier annual offer (Europe / North America)', 'GUMROAD_PRODUCT_ID_ANNUAL_STANDARD', 'GUMROAD_URL_ANNUAL_STANDARD'],
    ] as const;
    for (const [label, ...keys] of pairs) {
      if (keys.some((k) => env[k]?.trim()) && !keys.every((k) => env[k]?.trim())) problems.push(`${label}: set both ${keys.join(', ')} (or none)`);
    }
    if (env.GUMROAD_URL_ANNUAL_STANDARD?.trim() && !env.GUMROAD_URL_MONTHLY_STANDARD?.trim()) problems.push('Standard-tier annual offer without the standard monthly offer: it is never shown (set GUMROAD_*_MONTHLY_STANDARD first)');
  }
  if (Boolean(env.OUTREACH_USER?.trim()) !== Boolean(env.OUTREACH_PASSWORD?.trim())) problems.push('Prospecting mailbox: set both OUTREACH_USER and OUTREACH_PASSWORD (or none)');
  // Online invoice payment (PayPal): optional, both credentials or none, and the environment stated explicitly
  const paypal = ['PAYPAL_CLIENT_ID', 'PAYPAL_CLIENT_SECRET'];
  if (paypal.some((k) => env[k]?.trim()) && !paypal.every((k) => env[k]?.trim())) problems.push('Online payment (PayPal): set both PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET (or none)');
  if (env.PAYPAL_CLIENT_ID?.trim() && env.PAYPAL_ENV !== 'live' && env.PAYPAL_ENV !== 'sandbox') problems.push('PAYPAL_ENV must be "live" (real payments) or "sandbox" (PayPal test accounts)');
  if (env.PAYPAL_API_URL?.trim()) problems.push('PAYPAL_API_URL is for the e2e mock only: remove it in production');
  if (env.EINVOICE_PROVIDER === 'sandbox') problems.push('EINVOICE_PROVIDER=sandbox is a local simulation: use "none" in production');
  for (const name of Object.keys(env)) {
    if (name.startsWith('NEXT_PUBLIC_') && /SECRET|KEY|TOKEN|PASSWORD|MONGODB/i.test(name)) problems.push(`${name}: secrets must never use the NEXT_PUBLIC_ prefix (sent to the browser)`);
  }
  return problems;
}
