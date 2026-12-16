import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/.well-known/'],
        disallow: ['/admin', '/admin/', '/api/', '/login', '/reset-password'],
      },
    ],
    sitemap: 'https://www.kadamproduction.in/sitemap.xml',
    host: 'https://www.kadamproduction.in',
  };
}
