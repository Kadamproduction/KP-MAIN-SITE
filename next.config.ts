import type { NextConfig } from "next";

const r2PublicUrl = process.env.R2_PUBLIC_URL || 'https://assets.kadamproduction.in';

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'assets.kadamproduction.in',
      },
      {
        protocol: 'https',
        hostname: 'pub-fae002ea80ad4682b9a9920a6ba1bcd3.r2.dev',
      },
    ],
    minimumCacheTTL: 31536000,
    formats: ['image/webp', 'image/avif'],
  },
  // Baseline hardening for every response (the ops app sets the same set).
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          { key: 'Permissions-Policy', value: 'camera=(), geolocation=(), microphone=()' },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/images/:path*',
        destination: `${r2PublicUrl}/images/:path*`,
      },
      {
        source: '/videos/:path*',
        destination: `${r2PublicUrl}/videos/:path*`,
      },
    ];
  },
};

export default nextConfig;
