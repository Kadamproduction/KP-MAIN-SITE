import { NextResponse } from 'next/server';
import { vercelDb } from '@/utils/vercelDb';
import { adminTokenFrom } from '@/lib/adminToken';
import { DeleteObjectCommand } from '@aws-sdk/client-s3';
import { s3 } from '@/utils/s3';
import { config } from '@/lib/config';

async function deleteFromR2(url: string) {
  try {
    const publicUrlPrefix = config.r2.publicUrl;
    if (url.startsWith(publicUrlPrefix)) {
      const key = url.replace(`${publicUrlPrefix}/`, '');
      const command = new DeleteObjectCommand({
        Bucket: config.r2.bucket,
        Key: key,
      });
      await s3.send(command);
      console.log('Successfully deleted key from R2:', key);
    }
  } catch (err) {
    console.warn('R2 delete warning for URL:', url, err);
  }
}

export async function POST(request: Request) {
  try {
    const { 
      token, 
      settings, 
      images, 
      videos, 
      serviceImages, 
      vibrants,
      signatures,
      about,
      adminCredentials,
      deletedUrls 
    } = await request.json();

    // 1. Verify the signed session (body token, Bearer header or cookie).
    const session = await adminTokenFrom(request, token);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized. Please log in again.' }, { status: 401 });
    }

    // 2. Perform updates to R2 DB (saved as database.json in R2)
    if (settings) {
      await vercelDb.setSettings(settings);
    }
    if (images) {
      await vercelDb.setImages(images);
    }
    if (videos) {
      await vercelDb.setVideos(videos);
    }
    if (serviceImages) {
      await vercelDb.setServices(serviceImages);
    }
    if (vibrants) {
      await vercelDb.setVibrants(vibrants);
    }
    if (signatures) {
      await vercelDb.setSignatures(signatures);
    }
    if (about) {
      await vercelDb.setAbout(about);
    }
    if (adminCredentials) {
      await vercelDb.setCredentials(adminCredentials);
    }

    // 3. Clean up deleted files from R2
    if (deletedUrls && Array.isArray(deletedUrls) && deletedUrls.length > 0) {
      console.log('Cleaning up deleted files from Cloudflare R2:', deletedUrls);
      for (const url of deletedUrls) {
        await deleteFromR2(url);
      }
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
export const dynamic = 'force-dynamic';
