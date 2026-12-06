'use client';

import { useState, useSyncExternalStore } from 'react';

/** The referral link, with Copy and (where the browser can) Share. */
export default function CopyLink({ url, labels }: { url: string; labels: { field: string; copy: string; copied: string; share: string; shareText: string } }) {
  const [copied, setCopied] = useState(false);
  // Same first render on the server and in the browser, then the real capability
  const canShare = useSyncExternalStore(
    () => () => {},
    () => 'share' in navigator,
    () => false,
  );
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <label className="sr-only" htmlFor="referral-link">
        {labels.field}
      </label>
      <input id="referral-link" readOnly value={url} onFocus={(e) => e.currentTarget.select()} className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 text-sm" dir="ltr" />
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard.writeText(url).catch(() => undefined);
          setCopied(true);
          setTimeout(() => setCopied(false), 2500);
        }}
        className="h-11 shrink-0 rounded-xl bg-ink px-5 text-sm font-semibold text-bg hover:opacity-90"
      >
        <span aria-live="polite">{copied ? labels.copied : labels.copy}</span>
      </button>
      {canShare && (
        <button type="button" onClick={() => navigator.share({ text: labels.shareText, url }).catch(() => undefined)} className="h-11 shrink-0 rounded-xl border border-line px-5 text-sm font-semibold hover:bg-bg">
          {labels.share}
        </button>
      )}
    </div>
  );
}
