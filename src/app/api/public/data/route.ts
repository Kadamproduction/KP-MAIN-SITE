import { NextResponse } from 'next/server';
import { vercelDb } from '@/utils/vercelDb';
import { handleRoute } from '@/lib/api';

async function handleGet() {
  try {
    const [settings, images, videos, services, vibrants, signatures, about] = await Promise.all([
      vercelDb.getSettings(),
      vercelDb.getImages(),
      vercelDb.getVideos(),
      vercelDb.getServices(),
      vercelDb.getVibrants(),
      vercelDb.getSignatures(),
      vercelDb.getAbout()
    ]);

    // Sort items by order_index
    const sortedImages = [...images].sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0));
    const sortedVideos = [...videos].sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0));
    const sortedVibrants = [...vibrants].sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0));

    return NextResponse.json({
      settings,
      images: sortedImages,
      videos: sortedVideos,
      services,
      vibrants: sortedVibrants,
      signatures,
      about
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export function GET() {
  return handleRoute('public-data', () => handleGet());
}
