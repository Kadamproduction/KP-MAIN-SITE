import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { connection } from 'next/server';
import { Space_Grotesk, Lora, Courier_Prime, Gloock } from 'next/font/google';
import './globals.css';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

const lora = Lora({
  subsets: ['latin'],
  variable: '--font-lora',
  display: 'swap',
  preload: false,
});

const courierPrime = Courier_Prime({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-courier-prime',
  display: 'swap',
  preload: false,
});

const gloock = Gloock({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-gloock',
  display: 'swap',
  preload: false,
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://www.kadamproduction.in'),
  title: 'Kadam Production | Premium DJ & Event Services',
  description: 'Creating unforgettable atmospheres with premium DJ performances, sound systems, and lighting for weddings, festivals, and corporate events.',
  keywords: ['DJ services', 'event management', 'wedding DJ', 'sound system', 'lighting design', 'Gujarat events'],
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon.svg?v=6', type: 'image/svg+xml' },
      { url: '/favicon-96x96.png?v=6', sizes: '96x96', type: 'image/png' },
      { url: '/favicon.png?v=6', sizes: '192x192', type: 'image/png' }
    ],
    shortcut: '/favicon.ico',
    apple: [
      { url: '/apple-touch-icon.png?v=6', sizes: '180x180', type: 'image/png' }
    ]
  },
  manifest: '/site.webmanifest',
  other: { 'kp-build': process.env.VERCEL_GIT_COMMIT_SHA || 'dev' },
  openGraph: {
    title: 'Kadam Production | Premium Event Services',
    description: 'Professional DJ, sound, and lighting services for events across India.',
    url: '/',
    siteName: 'Kadam Production',
    images: ['/og-image.jpg'],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Kadam Production | Premium Event Services',
    description: 'Professional DJ, sound, and lighting services for events across India.',
  },
};

import { AuthProvider } from '@/context/AuthContext';
import CookieConsent from '@/components/legal/CookieConsent';

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Reading request headers makes every page render per request, so the CSP
  // nonce set by middleware is fresh for every response.
  await connection();
  await headers();
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${lora.variable} ${courierPrime.variable} ${gloock.variable} dark h-full antialiased`}>
      <head>
        <link rel="preload" href="/logo.png" as="image" />
        {/* No video preloads: `as="video"` is unsupported (the browser warned)
            and seven preloads competed with the hero clip for bandwidth. */}
      </head>
      <body className="min-h-full bg-black text-white flex flex-col font-space-grotesk select-none overflow-x-hidden">
        <AuthProvider>
          {children}
          <CookieConsent />
        </AuthProvider>
      </body>
    </html>
  );
}
