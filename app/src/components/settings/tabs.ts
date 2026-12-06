/** Tabs of the Settings page (shared by the server page and the client tabs). */
export const SETTINGS_TABS = ['business', 'documents', 'payment', 'reminders', 'account'] as const;
export type SettingsTab = (typeof SETTINGS_TABS)[number];
