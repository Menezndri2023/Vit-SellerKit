'use client';

import { createContext, useContext, useState } from 'react';

import { SETTINGS_TABS, type SettingsTab } from './tabs';

const TabContext = createContext<{ tab: SettingsTab; select: (t: SettingsTab) => void }>({ tab: 'business', select: () => {} });

export const useSettingsTab = () => useContext(TabContext);

/**
 * Settings in tabs instead of one very long page. Panels stay in the page (hidden), so the
 * profile form, which spans three tabs, still saves everything at once.
 */
export default function SettingsTabs({ initial, label, labels, children }: { initial: SettingsTab; label: string; labels: Record<SettingsTab, string>; children: React.ReactNode }) {
  const [tab, setTab] = useState<SettingsTab>(initial);
  const select = (t: SettingsTab) => {
    setTab(t);
    // Shareable and kept on reload (the dashboard links to ?tab=payment)
    const url = new URL(window.location.href);
    url.searchParams.set('tab', t);
    window.history.replaceState(null, '', url);
  };
  function onKeyDown(e: React.KeyboardEvent) {
    const n = SETTINGS_TABS.length;
    const i = SETTINGS_TABS.indexOf(tab);
    // Right-to-left pages: the arrow keys follow the reading direction
    const forward = document.documentElement.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    const back = forward === 'ArrowRight' ? 'ArrowLeft' : 'ArrowRight';
    const next = e.key === forward ? (i + 1) % n : e.key === back ? (i - 1 + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null;
    if (next === null) return;
    e.preventDefault();
    const target = SETTINGS_TABS[next];
    select(target);
    document.getElementById(`tab-${target}`)?.focus();
  }

  return (
    <TabContext.Provider value={{ tab, select }}>
      <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className="-mx-4 flex gap-1 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0">
        {SETTINGS_TABS.map((t) => (
          <button
            key={t}
            id={`tab-${t}`}
            type="button"
            role="tab"
            aria-selected={tab === t}
            tabIndex={tab === t ? 0 : -1}
            onClick={() => select(t)}
            className={`min-h-11 shrink-0 whitespace-nowrap border-b-[3px] px-4 text-sm font-semibold ${tab === t ? 'border-primary text-ink' : 'border-transparent text-muted hover:text-ink'}`}
          >
            {labels[t]}
          </button>
        ))}
      </div>
      {children}
    </TabContext.Provider>
  );
}

/** Content of one tab; several panels may share an id (they are shown together). */
export function TabPanel({ id, children, className = '' }: { id: SettingsTab; children: React.ReactNode; className?: string }) {
  const { tab } = useSettingsTab();
  return (
    <div role="tabpanel" aria-labelledby={`tab-${id}`} hidden={tab !== id} className={className}>
      {children}
    </div>
  );
}
