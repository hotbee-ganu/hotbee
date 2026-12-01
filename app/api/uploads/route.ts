import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import { isConnectionError } from '@/lib/catalog-server';
import { DESIGN_BUCKET, getSupabaseAdmin } from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

const MAX_BYTES = 12 * 1024 * 1024;
const ALLOWED = ['image/png', 'image/jpeg', 'image/webp', 'image/avif'];

const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || 'photo';

/**
 * Plain photo upload for the Product Studio. Unlike /api/designs this does NOT
 * create a design-library row, so a product's front and back photos never show
 * up as separate "designs".
 */
export async function POST(request: Request) {
  if (!isAdminRequest()) {
    return NextResponse.json({ error: 'Not authorised.' }, { status: 401 });
  }

  const db = getSupabaseAdmin();
  if (!db) {
    return NextResponse.json({ error: 'Supabase storage is not configured.' }, { status: 503 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Expected a multipart form upload.' }, { status: 400 });
  }

  const files = form.getAll('files').filter((f): f is File => f instanceof File);
  if (files.length === 0) {
    return NextResponse.json({ error: 'No files were uploaded.' }, { status: 400 });
  }

  const uploaded: { url: string; fileName: string; storagePath: string }[] = [];
  const failed: { fileName: string; reason: string }[] = [];

  for (const file of files) {
    if (!ALLOWED.includes(file.type)) {
      failed.push({ fileName: file.name, reason: 'Unsupported file type.' });
      continue;
    }
    if (file.size > MAX_BYTES) {
      failed.push({ fileName: file.name, reason: 'File is larger than 12 MB.' });
      continue;
    }

    const extension = file.name.match(/\.[^.]+$/)?.[0]?.toLowerCase() || '.png';
    const storagePath = `products/${slug(file.name)}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${extension}`;

    try {
      const { error } = await db.storage.from(DESIGN_BUCKET).upload(storagePath, await file.arrayBuffer(), {
        contentType: file.type,
        cacheControl: '31536000',
        upsert: false,
      });
      if (error) {
        failed.push({ fileName: file.name, reason: error.message });
        continue;
      }
      const { data } = db.storage.from(DESIGN_BUCKET).getPublicUrl(storagePath);
      uploaded.push({ url: data.publicUrl, fileName: file.name, storagePath });
    } catch (err) {
      failed.push({
        fileName: file.name,
        reason: isConnectionError(err)
          ? 'Cannot reach Supabase storage (the project may be paused).'
          : err instanceof Error
            ? err.message
            : 'Upload failed.',
      });
    }
  }

  const allFailed = uploaded.length === 0;
  return NextResponse.json(
    { uploaded, failed, error: allFailed ? failed[0]?.reason : undefined },
    { status: allFailed ? 502 : 200 }
  );
}
