import { PutObjectCommand } from '@aws-sdk/client-s3';
import { s3 } from '@/utils/s3';
import { NextResponse } from 'next/server';
import { adminTokenFrom } from '@/lib/adminToken';
import { config } from '@/lib/config';
import { handleRoute } from '@/lib/api';
import sharp from 'sharp';
import path from 'path';
import { execFileSync } from 'child_process';
import os from 'os';
import crypto from 'crypto';
import fs from 'fs';

function getFFmpegPath() {
  const cwd = process.cwd();
  const winPath = path.join(cwd, 'node_modules', '@ffmpeg-installer', 'win32-x64', 'ffmpeg.exe');
  const linuxPath = path.join(cwd, 'node_modules', '@ffmpeg-installer', 'linux-x64', 'ffmpeg');
  
  if (fs.existsSync(linuxPath)) return linuxPath;
  if (fs.existsSync(winPath)) return winPath;
  return 'ffmpeg'; // system fallback
}

async function handlePost(request: Request): Promise<NextResponse> {
  // Uploads write to R2 — only an authenticated admin session may do that.
  const session = await adminTokenFrom(request);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const filename = searchParams.get('filename') || 'upload.bin';

  try {
    if (!request.body) {
      return NextResponse.json({ error: 'Request body is empty.' }, { status: 400 });
    }

    // Convert request body stream to buffer
    const arrayBuffer = await request.arrayBuffer();
    let buffer: any = Buffer.from(arrayBuffer);
    let contentType = request.headers.get('content-type') || 'application/octet-stream';

    const ext = path.extname(filename).toLowerCase();
    
    // Automatically compress images (png, jpg, jpeg) on upload if they exceed 200 KB
    if (['.png', '.jpg', '.jpeg'].includes(ext) && buffer.length > 200 * 1024) {
      try {
        console.log(`Automatically compressing uploaded image: ${filename} (${(buffer.length / 1024).toFixed(1)} KB)`);
        let pipeline = sharp(buffer).resize({ width: 1920, withoutEnlargement: true });
        
        if (ext === '.png') {
          buffer = await pipeline.png({ quality: 80, compressionLevel: 9 }).toBuffer();
          contentType = 'image/png';
        } else {
          buffer = await pipeline.jpeg({ quality: 80, progressive: true }).toBuffer();
          contentType = 'image/jpeg';
        }
        console.log(`Compressed to: ${(buffer.length / 1024).toFixed(1)} KB`);
      } catch (sharpError) {
        console.warn('Image compression failed, uploading raw file instead:', sharpError);
      }
    }

    // Automatically compress and convert videos on upload to MP4 + WebM
    if (ext === '.mp4') {
      try {
        console.log(`Automatically compressing and converting video: ${filename}`);
        const ffmpegPath = getFFmpegPath();
        const tempDir = os.tmpdir();
        const randId = crypto.randomBytes(8).toString('hex');
        const localInput = path.join(tempDir, `input_${randId}.mp4`);
        const localOptMp4 = path.join(tempDir, `opt_${randId}.mp4`);
        const localOptWebm = path.join(tempDir, `opt_${randId}.webm`);

        fs.writeFileSync(localInput, buffer);

        // 1. Compress to HQ H.264 MP4 (no audio, faststart, CRF 23)
        console.log('Running FFmpeg H.264 compression...');
        execFileSync(ffmpegPath, [
          '-y',
          '-i', localInput,
          '-c:v', 'libx264',
          '-profile:v', 'high',
          '-level:v', '4.1',
          '-crf', '23',
          '-an',
          '-pix_fmt', 'yuv420p',
          '-movflags', '+faststart',
          localOptMp4
        ], { stdio: 'ignore', timeout: 45000 });

        // 2. Compress to WebM VP9 (no audio, CRF 32)
        console.log('Running FFmpeg WebM compression...');
        execFileSync(ffmpegPath, [
          '-y',
          '-i', localInput,
          '-c:v', 'libvpx-vp9',
          '-crf', '32',
          '-b:v', '800k',
          '-an',
          localOptWebm
        ], { stdio: 'ignore', timeout: 45000 });

        const compressedMp4Buffer = fs.readFileSync(localOptMp4);
        const compressedWebmBuffer = fs.readFileSync(localOptWebm);

        // Upload WebM companion to R2 first
        const baseName = filename.slice(0, -4);
        const webmFilename = `${baseName}.webm`;
        console.log(`Uploading WebM companion to R2: ${webmFilename}...`);
        const putWebmCmd = new PutObjectCommand({
          Bucket: config.r2.bucket,
          Key: webmFilename,
          Body: compressedWebmBuffer,
          ContentType: 'video/webm',
        });
        await s3.send(putWebmCmd);

        // Replace buffer with compressed MP4 for primary upload
        buffer = compressedMp4Buffer;
        contentType = 'video/mp4';

        // Cleanup temp files
        fs.unlinkSync(localInput);
        fs.unlinkSync(localOptMp4);
        fs.unlinkSync(localOptWebm);
        console.log('Video compression and conversion complete!');
      } catch (videoError: any) {
        console.warn('Video compression failed, uploading raw video instead:', videoError.message || videoError);
      }
    }

    // Upload to Cloudflare R2
    const command = new PutObjectCommand({
      Bucket: config.r2.bucket,
      Key: filename,
      Body: buffer,
      ContentType: contentType,
    });

    await s3.send(command);

    // Return the response matching @vercel/blob schema
    const fileUrl = `${config.r2.publicUrl}/${filename}`;
    return NextResponse.json({ url: fileUrl });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
export const dynamic = 'force-dynamic';
export const maxDuration = 60; // 60 seconds (maximum timeout limit for Vercel functions)

export function POST(request: Request) {
  return handleRoute('upload', () => handlePost(request));
}
