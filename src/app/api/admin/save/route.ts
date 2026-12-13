import { NextResponse } from 'next/server';
import { vercelDb } from '@/utils/vercelDb';
import { adminTokenFrom } from '@/lib/adminToken';
import { DeleteObjectCommand } from '@aws-sdk/client-s3';
import { s3 } from '@/utils/s3';
import { config } from '@/lib/config';
import { handleRoute } from '@/lib/api';

async function deleteFromR2(url: string) {
  try {
    const publicUrlPrefix = config.r2.publicUrl;
    if (url.startsWith(`${publicUrlPrefix}/`)) {
      const key = url.slice(publicUrlPrefix.length + 1);
      if (!key || key.includes('\0')) return;
      await s3.send(
        new DeleteObjectCommand({
          Bucket: config.r2.bucket,
          Key: key,
        })
      );
    }
  } catch (err) {
    console.warn('R2 delete warning', err instanceof Error ? err.name : 'unknown');
  }
}

async function handlePost(request: Request) {
  // The browser can no longer read the signed cookie, so authorization comes
  // only from the HttpOnly cookie (or an explicit Bearer header).
  const session = await adminTokenFrom(request);
  if (!session) {
    return NextResponse.json(
      { error: 'Unauthorized. Please log in again.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const {
    settings,
    images,
    videos,
    serviceImages,
    vibrants,
    signatures,
    about,
    deletedUrls,
  } = await request.json();

  // Credentials are intentionally not writable here. Use the OTP-protected
  // /api/admin/change-credentials flow instead of posting a password hash.
  if (settings) await vercelDb.setSettings(settings);
  if (images) await vercelDb.setImages(images);
  if (videos) await vercelDb.setVideos(videos);
  if (serviceImages) await vercelDb.setServices(serviceImages);
  if (vibrants) await vercelDb.setVibrants(vibrants);
  if (signatures) await vercelDb.setSignatures(signatures);
  if (about) await vercelDb.setAbout(about);

  if (Array.isArray(deletedUrls) && deletedUrls.length > 0) {
    for (const url of deletedUrls.slice(0, 100)) {
      if (typeof url === 'string') await deleteFromR2(url);
    }
  }

  return NextResponse.json(
    { success: true },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export const dynamic = 'force-dynamic';

export function POST(request: Request) {
  return handleRoute('admin-save', () => handlePost(request));
}
