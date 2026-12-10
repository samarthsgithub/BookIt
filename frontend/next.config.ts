import type { NextConfig } from 'next';

/**
 * The browser only ever talks to this Next.js origin. Requests to /api/* and /uploads/* are
 * proxied to the Express backend, so the auth cookie is first-party (no third-party-cookie
 * or CORS problems when the frontend and API are deployed on different domains).
 */
const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:4000';

const nextConfig: NextConfig = {
  output: 'standalone',
  async rewrites() {
    return [
      { source: '/api/:path*', destination: `${BACKEND_URL}/api/:path*` },
      { source: '/uploads/:path*', destination: `${BACKEND_URL}/uploads/:path*` },
    ];
  },
};

export default nextConfig;
