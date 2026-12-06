import { NextResponse } from 'next/server';
import { routing } from '@/i18n/routing';
import { REFERRAL_COOKIE, isReferralCode } from '@/lib/referral';

/** Referral link: remembers the code for 30 days (sign-up by email or Google), then opens sign-up. */
export async function GET(request: Request, ctx: RouteContext<'/[locale]/r/[code]'>) {
  const { locale, code } = await ctx.params;
  const lang = (routing.locales as readonly string[]).includes(locale) ? locale : routing.defaultLocale;
  const res = NextResponse.redirect(new URL(`/${lang}/signup`, request.url));
  const upper = code.toUpperCase();
  if (isReferralCode(upper)) res.cookies.set(REFERRAL_COOKIE, upper, { maxAge: 30 * 86_400, httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' });
  return res;
}
