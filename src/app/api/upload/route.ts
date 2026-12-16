import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { randomUUID } from 'crypto';
import path from 'path';
import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { deleteBlobUrls } from '@/lib/blob-cleanup';

// Binary uploads must run on the Node.js runtime.
export const runtime = 'nodejs';

// Map allowed MIME types to a safe, server-controlled file extension.
const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
  'image/x-icon': 'ico',
  'image/vnd.microsoft.icon': 'ico',
};

// Whitelist of destination folders to prevent path traversal.
const ALLOWED_FOLDERS = new Set(['general', 'products', 'logos', 'favicons', 'seo', 'banners', 'categories']);

// Vercel serverless functions reject request bodies larger than 4.5MB, so we
// cap uploads a little below that to leave room for multipart overhead.
const MAX_SIZE = 4 * 1024 * 1024; // 4MB
const RASTER_ONLY_FOLDERS = new Set(['products', 'banners', 'categories']);
const MAX_PIXELS = 40_000_000; // 40MP decompression-bomb guard
const MAX_DIMENSION_PX = 12000;

function safeFolder(f: unknown): string {
  return typeof f === 'string' && ALLOWED_FOLDERS.has(f) ? f : 'general';
}

// Vercel Blob stores can be created with either "public" or "private" access.
// A public store returns a directly-viewable CDN URL; a private store returns a
// URL that needs authentication, so we serve those through the /api/media proxy.
// We auto-detect the store's mode once and cache it for the lifetime of the
// serverless instance so we don't repeatedly probe with a failing public put.
let cachedStoreMode: 'public' | 'private' | null = null;

async function uploadToBlob(
  key: string,
  buffer: Buffer,
  contentType: string,
  token: string
): Promise<string> {
  const { put } = await import('@vercel/blob');

  // Known-private store: upload private and return a proxy URL.
  if (cachedStoreMode === 'private') {
    const blob = await put(key, buffer, { access: 'private', contentType, token });
    return `/api/media/${blob.pathname}`;
  }

  try {
    const blob = await put(key, buffer, { access: 'public', contentType, token });
    cachedStoreMode = 'public';
    return blob.url;
  } catch (error) {
    const msg = error instanceof Error ? error.message.toLowerCase() : '';
    // "Cannot use public access on a private store" -> retry as private.
    if (msg.includes('private')) {
      cachedStoreMode = 'private';
      const blob = await put(key, buffer, { access: 'private', contentType, token });
      return `/api/media/${blob.pathname}`;
    }
    throw error;
  }
}

// POST /api/upload - Upload an image (admin only).
//
// Storage strategy:
//   - If BLOB_READ_WRITE_TOKEN is set  -> upload to Vercel Blob (works on the
//     read-only serverless filesystem and returns a permanent public URL).
//   - Otherwise (local dev)            -> write into ./public/uploads.
export async function POST(request: NextRequest) {
  const authResult = await requireAdmin(request);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const folder = safeFolder(formData.get('folder'));

    if (!file) {
      return NextResponse.json({ error: 'لم يتم اختيار ملف' }, { status: 400 });
    }
    const lowerName = (file.name || '').toLowerCase();
    if (file.type === 'image/heic' || file.type === 'image/heif' || /\.(heic|heif)$/.test(lowerName)) {
      return NextResponse.json({ error: 'صور HEIC/HEIF غير مدعومة. حوّلي الصورة إلى JPG أو PNG ثم ارفعيها.' }, { status: 400 });
    }
    if (RASTER_ONLY_FOLDERS.has(folder) && (file.type === 'image/svg+xml' || file.type.includes('icon') || /\.(svg|ico)$/.test(lowerName))) {
      return NextResponse.json({ error: 'صور SVG وICO غير مدعومة هنا. استخدمي JPG أو PNG أو WEBP.' }, { status: 400 });
    }

    const extension = ALLOWED_TYPES[file.type];
    if (!extension) {
      return NextResponse.json(
        { error: 'نوع الملف غير صالح. الصور المسموحة: JPEG, PNG, GIF, WEBP' },
        { status: 400 }
      );
    }

    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: 'حجم الصورة كبير جداً (الحد الأقصى 4 ميجابايت بعد الضغط)' },
        { status: 400 }
      );
    }

    const filename = `${Date.now()}-${randomUUID()}.${extension}`;
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // The client-declared MIME type is not proof of content. Sniff magic
    // bytes for raster formats, and reject scripted SVG (stored XSS when
    // the file is later opened directly from our origin/blob domain).
    const sniffOk = (() => {
      const b = buffer;
      switch (extension) {
        case 'jpg': return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
        case 'png': return b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
        case 'gif': return b.subarray(0, 4).toString('ascii') === 'GIF8';
        case 'webp': return b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP';
        case 'ico': return b[0] === 0 && b[1] === 0 && (b[2] === 1 || b[2] === 2) && b[3] === 0;
        case 'svg': {
          const text = b.subarray(0, 65536).toString('utf8').toLowerCase();
          return text.includes('<svg') && !/<script|javascript:|\son\w+\s*=|<foreignobject/.test(text);
        }
        default: return false;
      }
    })();
    if (!sniffOk) {
      return NextResponse.json(
        { error: 'محتوى الملف لا يطابق نوع الصورة المعلن' },
        { status: 400 }
      );
    }

    // Dimension/pixel guard for raster formats whose headers expose size.
    const dims = (() => {
      const b = buffer;
      try {
        if (extension === 'png' && b.length >= 24) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
        if (extension === 'gif' && b.length >= 10) return { w: b.readUInt16LE(6), h: b.readUInt16LE(8) };
        if (extension === 'webp' && b.length >= 30 && b.subarray(12, 16).toString('ascii') === 'VP8X') {
          return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
        }
        if (extension === 'jpg') {
          let i = 2;
          while (i + 9 < b.length) {
            if (b[i] !== 0xff) { i++; continue; }
            const marker = b[i + 1];
            if (marker >= 0xc0 && marker <= 0xc3) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
            const len = b.readUInt16BE(i + 2);
            if (len < 2) break;
            i += 2 + len;
          }
        }
      } catch { return null; }
      return null;
    })();
    if (dims && (dims.w > MAX_DIMENSION_PX || dims.h > MAX_DIMENSION_PX || dims.w * dims.h > MAX_PIXELS)) {
      return NextResponse.json({ error: 'أبعاد الصورة كبيرة جداً. صغّري الصورة ثم ارفعيها.' }, { status: 400 });
    }

    // --- Production: Vercel Blob (works with public OR private stores) ---
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const url = await uploadToBlob(
        `${folder}/${filename}`,
        buffer,
        file.type,
        process.env.BLOB_READ_WRITE_TOKEN
      );
      return NextResponse.json({
        success: true,
        url,
        filename,
        size: file.size,
        type: file.type,
      });
    }

    // --- On a serverless host without a token, writing to disk will fail.
    //     Return a clear, actionable error instead of a confusing EROFS crash.
    if (process.env.VERCEL) {
      return NextResponse.json(
        {
          error: 'تخزين الصور غير مُهيأ على الخادم. تواصلي مع المسؤول التقني.',
        },
        { status: 500 }
      );
    }

    // --- Local development: write into public/uploads (served by the dev server). ---
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', folder);
    if (!existsSync(uploadDir)) {
      await mkdir(uploadDir, { recursive: true });
    }
    await writeFile(path.join(uploadDir, filename), buffer);
    return NextResponse.json({
      success: true,
      url: `/uploads/${folder}/${filename}`,
      filename,
      size: file.size,
      type: file.type,
    });
  } catch (error) {
    console.error('Error uploading file:', error);
    return NextResponse.json(
      { error: 'فشل رفع الصورة' },
      { status: 500 }
    );
  }
}


// DELETE /api/upload - remove abandoned uploads (admin only). Only public
// Blob URLs that nothing references (product images, banners, categories,
// settings) are deleted, so saved content can never be removed here.
export async function DELETE(request: NextRequest) {
  const authResult = await requireAdmin(request);
  if (authResult instanceof NextResponse) return authResult;
  try {
    const body = await request.json().catch(() => ({}));
    const rawUrls: unknown[] = Array.isArray(body?.urls) ? body.urls : [];
    const urls: string[] = [...new Set(rawUrls.filter((u): u is string =>
      typeof u === 'string' && /^https:\/\/[^/]+\.public\.blob\.vercel-storage\.com\//.test(u)))].slice(0, 50);
    if (urls.length === 0) return NextResponse.json({ success: true, deleted: 0 });
    const [images, banners, categories] = await Promise.all([
      db.productImage.findMany({ where: { url: { in: urls } }, select: { url: true } }),
      db.banner.findMany({ where: { image: { in: urls } }, select: { image: true } }),
      db.category.findMany({ where: { image: { in: urls } }, select: { image: true } }),
    ]);
    const referenced = new Set<string>([
      ...images.map(i => i.url),
      ...banners.map(b => b.image),
      ...categories.map(c => c.image).filter((u): u is string => !!u),
    ]);
    const candidates = urls.filter(u => !referenced.has(u));
    const unreferenced: string[] = [];
    for (const url of candidates) {
      const setting = await db.setting.findFirst({ where: { value: { contains: url } }, select: { id: true } });
      if (!setting) unreferenced.push(url);
    }
    await deleteBlobUrls(unreferenced);
    return NextResponse.json({ success: true, deleted: unreferenced.length });
  } catch (error) {
    console.error('Error cleaning uploads:', error);
    return NextResponse.json({ error: 'فشل تنظيف الصور غير المستخدمة' }, { status: 500 });
  }
}
