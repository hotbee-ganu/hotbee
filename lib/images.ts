import { Product } from './types';

/**
 * Photo angles a product can have. The admin fills these as labelled slots so a
 * front and a back photo always end up on the SAME product.
 */
export const ANGLES = [
  { key: 'front', label: 'Front', hint: 'Main photo shoppers see first' },
  { key: 'back', label: 'Back', hint: 'Back print or rear view' },
  { key: 'left', label: 'Left side', hint: 'Sleeve / side view' },
  { key: 'right', label: 'Right side', hint: 'Sleeve / side view' },
  { key: 'detail', label: 'Close-up', hint: 'Print or fabric detail' },
  { key: 'model', label: 'On model', hint: 'Worn / lifestyle shot' },
] as const;

export type AngleKey = (typeof ANGLES)[number]['key'];

export const ANGLE_KEYS: AngleKey[] = ANGLES.map((a) => a.key);

export const angleLabel = (key: AngleKey) => ANGLES.find((a) => a.key === key)?.label || 'Photo';

const LABEL_TO_KEY: Record<string, AngleKey> = Object.fromEntries(
  ANGLES.map((a) => [a.label.toLowerCase(), a.key])
) as Record<string, AngleKey>;

export const keyFromLabel = (label?: string): AngleKey | null =>
  (label && LABEL_TO_KEY[label.trim().toLowerCase()]) || null;

/** Label shown for the image at `index` - explicit label first, else Front/Back by position. */
export const imageLabelAt = (product: Pick<Product, 'images' | 'imageLabels'>, index: number) => {
  const explicit = product.imageLabels?.[index];
  if (explicit) return explicit;
  if (index === 0) return 'Front';
  if (index === 1) return 'Back';
  return `View ${index + 1}`;
};

/** The back photo of a product, if it has one. */
export const backImageOf = (product: Pick<Product, 'images' | 'imageLabels'>): string | undefined => {
  const labels = product.imageLabels;
  if (labels?.length === product.images.length) {
    const i = labels.findIndex((l) => keyFromLabel(l) === 'back');
    return i > 0 ? product.images[i] : undefined;
  }
  return product.images[1];
};

/** Turn a product's images back into angle slots for editing. */
export const slotsFromProduct = (product: Pick<Product, 'images' | 'imageLabels'>) => {
  const slots: Partial<Record<AngleKey, string>> = {};
  const extras: string[] = [];

  product.images.forEach((url, i) => {
    const key = keyFromLabel(product.imageLabels?.[i]) ?? (i === 0 ? 'front' : i === 1 ? 'back' : null);
    if (key && !slots[key]) slots[key] = url;
    else extras.push(url);
  });

  // Any unlabelled extras fill the remaining slots in order.
  for (const url of extras) {
    const free = ANGLE_KEYS.find((k) => !slots[k]);
    if (!free) break;
    slots[free] = url;
  }
  return slots;
};

/** Flatten slots into the ordered images + labels a product stores. */
export const slotsToImages = (slots: Partial<Record<AngleKey, string>>) => {
  const images: string[] = [];
  const imageLabels: string[] = [];
  for (const a of ANGLES) {
    const url = slots[a.key];
    if (url) {
      images.push(url);
      imageLabels.push(a.label);
    }
  }
  return { images, imageLabels };
};

/** Guess an angle from a file name like "tee-back.png" or "hoodie_FRONT.jpg". */
export const guessAngle = (fileName: string): AngleKey | null => {
  const n = fileName.toLowerCase().replace(/\.[^.]+$/, '');
  const has = (re: RegExp) => re.test(n);
  if (has(/(^|[^a-z])(back|rear|bk|reverse)([^a-z]|$)/)) return 'back';
  if (has(/(^|[^a-z])(front|fr|main|cover)([^a-z]|$)/)) return 'front';
  if (has(/(^|[^a-z])(left|lft)([^a-z]|$)/)) return 'left';
  if (has(/(^|[^a-z])(right|rgt)([^a-z]|$)/)) return 'right';
  if (has(/(^|[^a-z])(side)([^a-z]|$)/)) return 'left';
  if (has(/(^|[^a-z])(detail|close|closeup|zoom|macro)([^a-z]|$)/)) return 'detail';
  if (has(/(^|[^a-z])(model|lifestyle|worn|wear)([^a-z]|$)/)) return 'model';
  return null;
};

/** "hotbee-honey-tee-front.png" -> "Honey Tee" style product title. */
export const titleFromFileName = (fileName: string) => {
  const title = rawTitleFromFileName(fileName);
  // Camera / screenshot names ("Screenshot 2026 11 30", "IMG 2041") make bad product names.
  if (/^(screenshot|screen shot|img|image|photo|whatsapp|pxl|dsc|untitled|download)\b/i.test(title)) return '';
  if ((title.match(/\d/g) || []).length > title.replace(/\s/g, '').length / 2) return '';
  return title;
};

const rawTitleFromFileName = (fileName: string) =>
  fileName
    .replace(/\.[^.]+$/, '')
    .replace(/(^|[-_\s])(front|back|rear|left|right|side|detail|closeup|model|fr|bk|mockup|final|v\d+)(?=$|[-_\s])/gi, ' ')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    // "HONEY TEE" -> "Honey Tee", but leave mixed-case names like "DTF Honey" alone.
    .replace(/^[^a-z]*$/, (all) => all.toLowerCase())
    .replace(/\b\w/g, (c) => c.toUpperCase());

export const ACCEPTED_IMAGE_TYPES = 'image/png,image/jpeg,image/webp,image/avif';

/**
 * Shrink very large photos in the browser before uploading. Phone photos and
 * mockups are often 5-10 MB; customers never need more than ~2000px.
 * PNGs keep transparency by re-encoding as WebP where supported.
 */
export const shrinkImage = async (file: File, maxDim = 2000, quality = 0.9): Promise<File> => {
  if (typeof window === 'undefined' || !file.type.startsWith('image/') || file.type === 'image/avif') return file;
  if (file.size < 900 * 1024) return file;

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
    if (!blob || blob.type !== 'image/webp' || blob.size >= file.size) return file;

    const name = file.name.replace(/\.[^.]+$/, '') + '.webp';
    return new File([blob], name, { type: 'image/webp' });
  } catch {
    return file;
  }
};

const fileToDataUrl = (file: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export interface UploadedImage {
  url: string;
  fileName: string;
  /** True when the cloud was unreachable and the image is kept in this browser only. */
  local: boolean;
}

/**
 * Upload photos to Supabase Storage. If storage is unreachable the photos are
 * kept as compressed data URLs so the admin can still publish right away.
 */
export const uploadImages = async (files: File[]): Promise<{ uploaded: UploadedImage[]; errors: string[] }> => {
  const errors: string[] = [];
  const valid = files.filter((f) => {
    if (!ACCEPTED_IMAGE_TYPES.split(',').includes(f.type)) {
      errors.push(`${f.name}: only PNG, JPG, WEBP or AVIF images are supported.`);
      return false;
    }
    return true;
  });
  if (valid.length === 0) return { uploaded: [], errors };

  const prepared = await Promise.all(valid.map((f) => shrinkImage(f)));

  try {
    const form = new FormData();
    prepared.forEach((f) => form.append('files', f));
    const res = await fetch('/api/uploads', { method: 'POST', body: form });
    const data = await res.json().catch(() => ({}));

    if (res.ok && Array.isArray(data?.uploaded) && data.uploaded.length) {
      // Shrinking may rename "x.png" to "x.webp"; report the name the admin chose.
      const original = new Map(prepared.map((f, i) => [f.name, valid[i].name]));
      for (const f of data.failed || []) errors.push(`${original.get(f.fileName) || f.fileName}: ${f.reason}`);
      return {
        uploaded: data.uploaded.map((u: { url: string; fileName: string }) => ({
          url: u.url,
          fileName: original.get(u.fileName) || u.fileName,
          local: false,
        })),
        errors,
      };
    }
  } catch {
    // fall through to the local fallback
  }

  // Cloud unavailable: keep a smaller copy in the browser so publishing still works.
  const uploaded: UploadedImage[] = [];
  for (let i = 0; i < valid.length; i++) {
    try {
      const small = await shrinkImage(valid[i], 1400, 0.82);
      uploaded.push({ url: await fileToDataUrl(small), fileName: valid[i].name, local: true });
    } catch {
      errors.push(`${valid[i].name}: could not read this file.`);
    }
  }
  return { uploaded, errors };
};

export const isDataUrl = (url: string) => url.startsWith('data:');

/** sessionStorage key used to hand library photos to the Product Studio. */
export const PREFILL_KEY = 'hotbee_studio_prefill';
