import { routes, type VercelConfig } from '@vercel/config/v1';

/**
 * Programmatic Vercel config (vercel.ts). Requires BACKEND_URL (server-side) set in Vercel project env.
 * BACKEND_URL must be an absolute HTTPS origin, e.g. https://compasso-3t0f.onrender.com
 * (no path, no query, no fragment). Trailing slash is tolerated and normalized.
 */
const raw = process.env.BACKEND_URL;

if (!raw || raw.trim() === '') {
  throw new Error(
    'BACKEND_URL is required. Set it in Vercel (Project Settings -> Environment Variables). ' +
      'Example: https://compasso-3t0f.onrender.com (origin only, no /api, no trailing slash required).',
  );
}

let url: URL;
try {
  url = new URL(raw.trim());
} catch {
  throw new Error('BACKEND_URL must be a valid absolute URL (e.g. https://compasso-3t0f.onrender.com).');
}

if (url.protocol !== 'https:') {
  throw new Error('BACKEND_URL must use https:// (received protocol: ' + url.protocol + ').');
}
if (url.pathname && url.pathname !== '/') {
  throw new Error('BACKEND_URL must not include a path. Use the origin only (e.g. https://compasso-3t0f.onrender.com).');
}
if (url.search) {
  throw new Error('BACKEND_URL must not include a query string.');
}
if (url.hash) {
  throw new Error('BACKEND_URL must not include a fragment.');
}

const origin = url.origin;

export const config: VercelConfig = {
  rewrites: [
    routes.rewrite('/api', origin + '/api'),
    routes.rewrite('/api/:path*', origin + '/api/:path*'),
    routes.rewrite('/((?!assets/|.*\\..*).*)', '/index.html'),
  ],
};
