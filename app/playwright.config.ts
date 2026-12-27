import { defineConfig, devices } from '@playwright/test';

// E2E_SLOT=1,2… runs another suite at the same time on its own ports and database
const SLOT = Number(process.env.E2E_SLOT ?? 0);
const PORT = 3100 + SLOT;
const MOCK_PORT = 3999 - SLOT;
export const E2E_URL = `http://localhost:${PORT}`;
export const E2E_MOCK_URL = `http://localhost:${MOCK_PORT}`;
export const E2E_DB = `mongodb://127.0.0.1:27018/margokit_e2e${SLOT || ''}?replicaSet=rs0`;
export const E2E_ENCRYPTION_KEY = 'MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=';
export const E2E_PING_SECRET = 'ping-secret-for-e2e-0123456789';
export const E2E_CRON_SECRET = 'cron-secret-for-e2e-0123456789';

// Runs against a production build (`npm run build` first) and the local dev database (`npm run db`).
export default defineConfig({
  testDir: './e2e',
  outputDir: `test-results/${SLOT}`,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: `http://localhost:${PORT}`, locale: 'fr-FR', trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    { command: `node e2e/gumroad-mock.mjs ${MOCK_PORT}`, port: MOCK_PORT, reuseExistingServer: false },
    {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/en`,
    reuseExistingServer: false,
    env: { MONGODB_URI: E2E_DB, NEXT_PUBLIC_SITE_URL: `http://localhost:${PORT}`, BETTER_AUTH_URL: `http://localhost:${PORT}`, BETTER_AUTH_SECRET: 'e2e-secret-e2e-secret-e2e-secret-123', E2E_DISABLE_RATE_LIMIT: '1', APP_ENCRYPTION_KEY: E2E_ENCRYPTION_KEY,
      GUMROAD_API_URL: E2E_MOCK_URL,
      GUMROAD_PRODUCT_ID_MONTHLY: 'prod_monthly',
      GUMROAD_PRODUCT_ID_LIFETIME: 'prod_lifetime',
      GUMROAD_PRODUCT_ID_ANNUAL: 'prod_annual',
      GUMROAD_URL_ANNUAL: 'https://margokit.gumroad.com/l/pro-annual',
      GUMROAD_PRODUCT_ID_MONTHLY_STANDARD: 'prod_monthly_std',
      GUMROAD_URL_MONTHLY_STANDARD: 'https://margokit.gumroad.com/l/pro-monthly-std',
      GUMROAD_PRODUCT_ID_ANNUAL_STANDARD: 'prod_annual_std',
      GUMROAD_URL_ANNUAL_STANDARD: 'https://margokit.gumroad.com/l/pro-annual-std',
      GUMROAD_PING_SECRET: E2E_PING_SECRET,
      CRON_SECRET: E2E_CRON_SECRET,
      // Local address: no message can leave the machine
      OUTREACH_USER: 'prospection@example.com',
      OUTREACH_PASSWORD: 'e2e',
      OUTREACH_SMTP_HOST: '127.0.0.1',
      OUTREACH_IMAP_HOST: '127.0.0.1',
      PAYPAL_API_URL: E2E_MOCK_URL,
      PAYPAL_CLIENT_ID: 'e2e-paypal-client',
      PAYPAL_CLIENT_SECRET: 'e2e-paypal-secret',
      EINVOICE_PROVIDER: 'sandbox',
      EINVOICE_WEBHOOK_SECRET: 'einvoice-webhook-secret-e2e',
    },
    },
  ],
});
