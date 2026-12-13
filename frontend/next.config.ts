import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Windows workspaces without symlink privileges can still verify a full build.
  // Docker builds on Linux and needs standalone for its runtime image.
  output: process.platform === 'win32' ? undefined : 'standalone',
  poweredByHeader: false,
  // NOTE: /api/v1/* is proxied by src/app/api/v1/[...path]/route.ts at RUNTIME.
  // next.config rewrites() are frozen at `next build`, which made the image
  // unusable anywhere except the machine it was built on.
  // One game per site: old /games/<slug> links land on the home page.
  async redirects() {
    return [{ source: '/games/:path*', destination: '/', permanent: true }];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
