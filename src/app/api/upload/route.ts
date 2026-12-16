import { PutObjectCommand } from '@aws-sdk/client-s3';
import { s3 } from '@/utils/s3';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminAuth';
import { config } from '@/lib/config';
import { handleRoute } from '@/lib/api';
import sharp from 'sharp';
import path from 'path';
import { execFileSync } from 'child_process';
import os from 'os';
import crypto from 'crypto';
import fs from 'fs';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const IMAGE_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
};
const VIDEO_TYPES: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

function getFFmpegPath() {
  const cwd = process.cwd();
  const winPath = path.join(cwd, 'node_modules', '@ffmpeg-installer', 'win32-x64', 'ffmpeg.exe');
  const linuxPath = path.join(cwd, 'node_modules', '@ffmpeg-installer', 'linux-x64', 'ffmpeg');
  if (fs.existsSync(linuxPath)) return linuxPath;
  if (fs.existsSync(winPath)) return winPath;
  return 'ffmpeg';
}

function sniff(buffer: Buffer): 'png' | 'jpeg' | 'gif' | 'webp' | 'avif' | 'mp4' | 'webm' | null {
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpeg';
  if (buffer.length >= 6 && /^GIF8[79]a$/.test(buffer.subarray(0, 6).toString('ascii'))) return 'gif';
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) return 'webp';
  if (buffer.length >= 4 && buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3) return 'webm';
  if (buffer.length >= 12 && buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii');
    if (brand === 'avif' || brand === 'avis') return 'avif';
    return 'mp4';
  }
  return null;
}

function isCompatible(extension: string, kind: ReturnType<typeof sniff>): boolean {
  const expected: Record<string, string> = {
    '.png': 'png',
    '.jpg': 'jpeg',
    '.jpeg': 'jpeg',
    '.webp': 'webp',
    '.gif': 'gif',
    '.avif': 'avif',
    '.mp4': 'mp4',
    '.webm': 'webm',
  };
  return expected[extension] === kind;
}

async function handlePost(request: Request): Promise<NextResponse> {
  const session = await requireAdmin(request);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const contentLength = Number(request.headers.get('content-length') || '0');
  if (Number.isFinite(contentLength) && contentLength > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: 'File is too large. Maximum size is 4 MB.' }, { status: 413 });
  }

  const { searchParams } = new URL(request.url);
  const rawName = searchParams.get('filename') || 'upload.bin';
  const originalExtension = path.extname(path.basename(rawName)).toLowerCase();
  const extension = Object.prototype.hasOwnProperty.call(IMAGE_TYPES, originalExtension) ||
    Object.prototype.hasOwnProperty.call(VIDEO_TYPES, originalExtension)
    ? originalExtension
    : '';

  if (!extension) {
    return NextResponse.json(
      { error: 'Unsupported file type. Allowed: png, jpg, jpeg, webp, gif, avif, mp4, webm.' },
      { status: 415 }
    );
  }

  const base = path
    .basename(rawName, path.extname(rawName))
    .replace(/[^A-Za-z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 80) || 'upload';
  const objectKey = `uploads/${base}-${crypto.randomBytes(6).toString('hex')}${extension}`;

  try {
    if (!request.body) {
      return NextResponse.json({ error: 'Request body is empty.' }, { status: 400 });
    }

    const arrayBuffer = await request.arrayBuffer();
    if (arrayBuffer.byteLength > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: 'File is too large. Maximum size is 4 MB.' }, { status: 413 });
    }

    let buffer: Buffer<ArrayBufferLike> = Buffer.from(arrayBuffer);
    const detected = sniff(buffer);
    if (!isCompatible(extension, detected)) {
      return NextResponse.json(
        { error: 'File content does not match its extension.' },
        { status: 415 }
      );
    }

    let contentType = IMAGE_TYPES[extension] || VIDEO_TYPES[extension];

    // Compress large still images. If sharp fails, the already-validated
    // original is uploaded rather than an unvalidated fallback.
    if (['.png', '.jpg', '.jpeg'].includes(extension) && buffer.length > 200 * 1024) {
      try {
        let pipeline = sharp(buffer).resize({ width: 1920, withoutEnlargement: true });
        if (extension === '.png') {
          buffer = await pipeline.png({ quality: 80, compressionLevel: 9 }).toBuffer();
        } else {
          buffer = await pipeline.jpeg({ quality: 80, progressive: true }).toBuffer();
        }
        contentType = IMAGE_TYPES[extension];
        if (buffer.length > MAX_UPLOAD_BYTES) {
          return NextResponse.json({ error: 'File is too large after compression.' }, { status: 413 });
        }
      } catch (err) {
        console.warn('Image compression skipped', err instanceof Error ? err.name : 'unknown');
      }
    }

    if (extension === '.mp4') {
      const tempFiles: string[] = [];
      try {
        const ffmpegPath = getFFmpegPath();
        const randId = crypto.randomBytes(8).toString('hex');
        const localInput = path.join(os.tmpdir(), `input_${randId}.mp4`);
        const localOptMp4 = path.join(os.tmpdir(), `opt_${randId}.mp4`);
        const localOptWebm = path.join(os.tmpdir(), `opt_${randId}.webm`);
        tempFiles.push(localInput, localOptMp4, localOptWebm);

        fs.writeFileSync(localInput, buffer);

        execFileSync(ffmpegPath, [
          '-y', '-i', localInput,
          '-c:v', 'libx264', '-profile:v', 'high', '-level:v', '4.1',
          '-crf', '23', '-an', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
          localOptMp4,
        ], { stdio: 'ignore', timeout: 45000 });

        execFileSync(ffmpegPath, [
          '-y', '-i', localInput,
          '-c:v', 'libvpx-vp9', '-crf', '32', '-b:v', '800k', '-an',
          localOptWebm,
        ], { stdio: 'ignore', timeout: 45000 });

        const compressedMp4 = fs.readFileSync(localOptMp4);
        const compressedWebm = fs.readFileSync(localOptWebm);
        if (compressedMp4.length > MAX_UPLOAD_BYTES) {
          return NextResponse.json({ error: 'Video is too large after compression.' }, { status: 413 });
        }

        const webmKey = objectKey.replace(/\.mp4$/, '.webm');
        await s3.send(
          new PutObjectCommand({
            Bucket: config.r2.bucket,
            Key: webmKey,
            Body: compressedWebm,
            ContentType: 'video/webm',
            CacheControl: 'public, max-age=31536000, immutable',
          })
        );
        buffer = compressedMp4;
        contentType = 'video/mp4';
      } catch (err) {
        console.warn('Video compression skipped', err instanceof Error ? err.name : 'unknown');
      } finally {
        for (const file of tempFiles) {
          try {
            fs.unlinkSync(file);
          } catch {
            // Temp file may not have been created.
          }
        }
      }
    }

    await s3.send(
      new PutObjectCommand({
        Bucket: config.r2.bucket,
        Key: objectKey,
        Body: buffer,
        ContentType: contentType,
        ContentDisposition: 'inline',
        CacheControl: 'public, max-age=31536000, immutable',
      })
    );

    return NextResponse.json({ url: `${config.r2.publicUrl}/${objectKey}` });
  } catch (err) {
    console.error('[upload] failed', err instanceof Error ? err.name : 'unknown');
    return NextResponse.json({ error: 'Upload failed. Please try again.' }, { status: 500 });
  }
}

export function POST(request: Request) {
  return handleRoute('upload', () => handlePost(request));
}
