import type { MetadataRoute } from 'next';

const BASE_URL = 'https://www.kadamproduction.in';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    { url: `${BASE_URL}/`, lastModified, changeFrequency: 'monthly', priority: 1 },
    { url: `${BASE_URL}/services`, lastModified, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${BASE_URL}/gallery`, lastModified, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${BASE_URL}/about`, lastModified, changeFrequency: 'yearly', priority: 0.6 },
    { url: `${BASE_URL}/contact`, lastModified, changeFrequency: 'yearly', priority: 0.8 },
    { url: `${BASE_URL}/privacy`, lastModified, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${BASE_URL}/terms`, lastModified, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${BASE_URL}/refund`, lastModified, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${BASE_URL}/cookies`, lastModified, changeFrequency: 'yearly', priority: 0.3 },
  ];
}
