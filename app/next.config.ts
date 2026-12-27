import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

import { productionConfigProblems } from './src/lib/config-check';

const isDev = process.env.NODE_ENV !== 'production';

// Blocking check for the production deployment only (previews and local builds are not affected)
if (process.env.VERCEL_ENV === 'production') {
  const problems = productionConfigProblems(process.env);
  if (problems.length) throw new Error(`Production configuration is incomplete:\n- ${problems.join('\n- ')}`);
}

// No user accounts or secrets in the browser: a strict-but-simple CSP without nonces
// (Next.js inline scripts need 'unsafe-inline' unless every page is rendered with a nonce).
const csp = [
  "default-src 'self'",
  // connect.facebook.net / www.facebook.com: Meta pixel, loaded only after the visitor accepts (MetaPixel.tsx)
  `script-src 'self' 'unsafe-inline' https://connect.facebook.net${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://www.facebook.com",
  "font-src 'self'",
  "connect-src 'self' https://www.facebook.com https://connect.facebook.net",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  // "Pay with PayPal" posts to Margokit, which redirects to PayPal's approval page (form-action covers
  // redirects after a form submission). The e2e PayPal mock runs on localhost:3996-3999 (local builds only).
  `form-action 'self' https://www.paypal.com https://www.sandbox.paypal.com${process.env.VERCEL ? '' : ' http://localhost:3999 http://localhost:3998 http://localhost:3997 http://localhost:3996'}`,
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
];

// Once the site runs on margokit.com, www and the vercel.app address redirect to it (one host for
// SEO, sessions and shared links). Inactive while NEXT_PUBLIC_SITE_URL still points elsewhere.
const CANONICAL = 'https://margokit.com';
const aliasHosts = ['www.margokit.com', 'margokit-pro.vercel.app'];

const nextConfig: NextConfig = {
  async redirects() {
    if (process.env.NEXT_PUBLIC_SITE_URL !== CANONICAL) return [];
    return aliasHosts.map((host) => ({ source: '/:path*', has: [{ type: 'host' as const, value: host }], destination: `${CANONICAL}/:path*`, permanent: true }));
  },
  // The app lives in a monorepo folder: trace files from here, not from a parent lockfile
  outputFileTracingRoot: process.cwd(),
  // PDF generation runs in Node.js with its own font files
  serverExternalPackages: ['@react-pdf/renderer', '@stackforge-eu/factur-x', 'libxml2-wasm'],
  // Fonts, ICC profile and the Factur-X XSD schemas are read from disk at runtime
  outputFileTracingIncludes: { '/**': ['./assets/**/*', './node_modules/@stackforge-eu/factur-x/schema/**/*', './node_modules/libxml2-wasm/**/*.wasm'] },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default createNextIntlPlugin()(nextConfig);
