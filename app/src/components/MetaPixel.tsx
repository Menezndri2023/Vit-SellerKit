'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';

/**
 * Meta (Facebook/Instagram) pixel, loaded only after the visitor accepts advertising measurement
 * (it sets the _fbp cookie). The choice is kept in this browser; "Cookies" in the footer reopens it.
 * Without NEXT_PUBLIC_META_PIXEL_ID nothing is rendered.
 */
const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() ?? '';
const KEY = 'mk-ads-consent';
const CHANGE = 'mk:ads-consent';
let reopened = false; // "Cookies" in the footer: show the banner again

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...a: unknown[]) => void;
  queue?: unknown[];
  loaded?: boolean;
  version?: string;
  push?: unknown;
};
declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

function read(): 'yes' | 'no' | null {
  if (reopened) return null;
  try {
    const v = localStorage.getItem(KEY);
    return v === 'yes' || v === 'no' ? v : null;
  } catch {
    return null;
  }
}

function load() {
  if (window.fbq || !PIXEL_ID) return;
  const q: Fbq = function (...args: unknown[]) {
    if (q.callMethod) q.callMethod(...args);
    else q.queue!.push(args);
  };
  q.push = q;
  q.loaded = true;
  q.version = '2.0';
  q.queue = [];
  window.fbq = q;
  window._fbq = q;
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://connect.facebook.net/en_US/fbevents.js';
  document.head.appendChild(s);
  q('init', PIXEL_ID);
}

/** Sends a standard Meta event if the visitor accepted (no-op otherwise). */
export function trackMeta(event: string, params?: Record<string, unknown>) {
  if (typeof window !== 'undefined' && window.fbq) window.fbq('track', event, params);
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGE, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function save(v: 'yes' | 'no') {
  try {
    localStorage.setItem(KEY, v);
  } catch {}
  reopened = false;
  window.dispatchEvent(new Event(CHANGE));
}

/** Footer button that lets the visitor change their choice. */
export function AdsConsentButton({ label }: { label: string }) {
  if (!PIXEL_ID) return null;
  return (
    <button
      type="button"
      className="hover:text-ink"
      onClick={() => {
        reopened = true;
        window.dispatchEvent(new Event(CHANGE));
      }}
    >
      {label}
    </button>
  );
}

export default function MetaPixel() {
  const t = useTranslations('adsConsent');
  const pathname = usePathname();
  // 'pending' on the server and during hydration: no banner until the stored choice is known
  const choice = useSyncExternalStore(subscribe, read, () => 'pending' as const);

  useEffect(() => {
    if (choice !== 'yes') return;
    load();
    window.fbq?.('track', 'PageView');
  }, [choice, pathname]);

  if (!PIXEL_ID || choice !== null) return null;

  const decide = (v: 'yes' | 'no') => {
    if (v === 'no' && window.fbq) window.fbq('consent', 'revoke');
    save(v);
  };

  return (
    <div role="dialog" aria-label={t('title')} className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-2xl border border-line bg-surface p-4 text-sm shadow-xl sm:p-5">
      <p className="text-ink">
        {t('text')}{' '}
        <Link href="/legal/privacy" className="font-semibold text-primary-ink underline">
          {t('more')}
        </Link>
      </p>
      <div className="mt-3 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={() => decide('no')} className="rounded-xl border border-line px-4 py-2 font-semibold text-ink hover:bg-bg">
          {t('refuse')}
        </button>
        <button type="button" onClick={() => decide('yes')} className="rounded-xl bg-primary px-4 py-2 font-semibold text-on-primary hover:brightness-95">
          {t('accept')}
        </button>
      </div>
    </div>
  );
}
