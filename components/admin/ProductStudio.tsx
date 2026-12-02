'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  UploadCloud, Loader2, X, Images, Check, ArrowRight, AlertTriangle, Plus, Repeat2, GripVertical, ExternalLink, Sparkles,
} from 'lucide-react';
import { useStore } from '@/lib/store';
import { Product } from '@/lib/types';
import { CATEGORY_NAMES, CATEGORY_PRESETS, DEFAULT_CATEGORY, buildProductFromDesign } from '@/lib/productPresets';
import {
  ANGLES, AngleKey, ACCEPTED_IMAGE_TYPES, guessAngle, isDataUrl, slotsFromProduct, slotsToImages, titleFromFileName, uploadImages,
} from '@/lib/images';
import { Notice } from './AdminShell';

type Slots = Partial<Record<AngleKey, string>>;

export interface StudioPrefill {
  images: { url: string; angle?: AngleKey | null; fileName?: string }[];
  title?: string;
  /** Design-library rows being combined into this product. */
  designIds?: string[];
}

interface LibraryItem {
  id: string;
  fileName: string;
  imageUrl: string;
  publishedProductId: string | null;
}

interface ProductStudioProps {
  initial?: Product;
  prefill?: StudioPrefill | null;
}

/** Photos narrower than this look soft on phones and blurry on laptops. */
const MIN_PHOTO_WIDTH = 700;

const money = (n: number) => `₹${Math.round(n || 0).toLocaleString('en-IN')}`;

/* ─────────────────────────────────────────────────────────── */

function PhotoSlot({
  angle,
  url,
  busy,
  onFiles,
  onRemove,
  onPickLibrary,
  onSwap,
  lowRes,
}: {
  lowRes?: number;
  angle: (typeof ANGLES)[number];
  url?: string;
  busy?: boolean;
  onFiles: (files: File[]) => void;
  onRemove: () => void;
  onPickLibrary: () => void;
  onSwap: (from: AngleKey) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setOver(false);
    const from = e.dataTransfer.getData('application/x-hotbee-slot') as AngleKey;
    if (from) {
      if (from !== angle.key) onSwap(from);
      return;
    }
    const files = Array.from(e.dataTransfer.files || []).filter((f) => f.type.startsWith('image/'));
    if (files.length) onFiles(files.slice(0, 1));
  };

  return (
    <div className="flex flex-col">
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <span className="text-[13px] font-semibold">
          {angle.label}
          {angle.key === 'front' && <span className="text-ember"> *</span>}
        </span>
        {url && <Check className="h-3.5 w-3.5 text-leaf" aria-label="Added" />}
      </div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        draggable={Boolean(url)}
        onDragStart={(e) => url && e.dataTransfer.setData('application/x-hotbee-slot', angle.key)}
        className={`group relative aspect-[4/5] overflow-hidden rounded-2xl transition-all ${
          url ? 'bg-sand' : 'border-2 border-dashed bg-white'
        } ${over ? 'border-honey bg-honey-soft ring-4 ring-honey/20' : url ? '' : 'border-line-strong hover:border-ink'}`}
      >
        <input
          ref={input}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES}
          hidden
          onChange={(e) => {
            const f = Array.from(e.target.files || []);
            if (f.length) onFiles(f.slice(0, 1));
            e.target.value = '';
          }}
        />

        {url ? (
          <>
            <Image src={url} alt={angle.label} fill sizes="240px" unoptimized={isDataUrl(url)} className="object-cover" />
            <div className="absolute inset-x-0 bottom-0 flex justify-center gap-1.5 bg-gradient-to-t from-ink/70 to-transparent p-2 pt-8 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
              <button type="button" onClick={() => input.current?.click()} className="rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-ink hover:bg-sand">
                Replace
              </button>
              <button type="button" onClick={onRemove} className="rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-ember hover:bg-ember-soft">
                Remove
              </button>
            </div>
            {lowRes ? (
              <span className="chip absolute right-2 top-2 bg-ember text-white" title={`Only ${lowRes}px wide - upload the full-size mockup`}>
                Blurry
              </span>
            ) : null}
            <span className="absolute left-2 top-2 hidden cursor-grab rounded-full bg-white/90 p-1 text-ink-muted group-hover:block" title="Drag onto another slot to swap">
              <GripVertical className="h-3.5 w-3.5" />
            </span>
          </>
        ) : (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center"
          >
            {busy ? (
              <Loader2 className="h-6 w-6 animate-spin text-honey-deep" />
            ) : (
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-sand transition-colors group-hover:bg-honey-soft">
                <Plus className="h-5 w-5" />
              </span>
            )}
            <span className="text-xs font-semibold">{busy ? 'Uploading…' : 'Add photo'}</span>
            <span className="text-[11px] leading-tight text-ink-muted">{angle.hint}</span>
          </button>
        )}
        {busy && url && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/70">
            <Loader2 className="h-6 w-6 animate-spin text-honey-deep" />
          </div>
        )}
      </div>
      {!url && (
        <button type="button" onClick={onPickLibrary} className="mt-1.5 text-left text-[11px] font-medium text-ink-muted underline-offset-2 hover:text-ink hover:underline">
          or pick from library
        </button>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────── */

export function ProductStudio({ initial, prefill }: ProductStudioProps) {
  const router = useRouter();
  const { addProduct, updateProduct } = useStore();
  const isEdit = Boolean(initial);

  const [slots, setSlots] = useState<Slots>(() => (initial ? slotsFromProduct(initial) : {}));
  const [busySlots, setBusySlots] = useState<Partial<Record<AngleKey, boolean>>>({});
  const [bulkBusy, setBulkBusy] = useState(false);
  const [dragAll, setDragAll] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'success' | 'warn' | 'error' | 'info'; text: React.ReactNode } | null>(null);

  const startCategory = initial?.category && CATEGORY_PRESETS[initial.category] ? initial.category : DEFAULT_CATEGORY;
  const [form, setForm] = useState(() => ({
    title: initial?.title || prefill?.title || '',
    category: startCategory,
    price: String(initial?.price ?? CATEGORY_PRESETS[startCategory].suggestedPrice),
    mrp: String(initial?.originalPrice ?? CATEGORY_PRESETS[startCategory].suggestedMrp),
    sku: initial?.qikink_id || '',
    description: initial && initial.description !== CATEGORY_PRESETS[startCategory]?.description ? initial.description : '',
    inStock: initial?.inStock ?? true,
    featured: initial?.isTrending ?? false,
  }));

  const [saving, setSaving] = useState(false);
  const [published, setPublished] = useState<{ product: Product; savedTo: 'cloud' | 'local'; message?: string } | null>(null);
  const [previewBack, setPreviewBack] = useState(false);
  const [dirty, setDirty] = useState(false);

  // Library picker
  const [pickerFor, setPickerFor] = useState<AngleKey | null>(null);
  const [library, setLibrary] = useState<LibraryItem[] | null>(null);

  const bulkInput = useRef<HTMLInputElement>(null);

  // Flag photos that will look blurry on the store (screenshots, thumbnails).
  const [lowRes, setLowRes] = useState<Record<string, number>>({});
  useEffect(() => {
    for (const url of Object.values(slots)) {
      if (!url || url in lowRes) continue;
      const img = new window.Image();
      img.onload = () => setLowRes((m) => ({ ...m, [url]: img.naturalWidth }));
      img.src = url;
    }
  }, [slots]); // eslint-disable-line react-hooks/exhaustive-deps
  const blurry = (url?: string) => Boolean(url && lowRes[url] && lowRes[url] < MIN_PHOTO_WIDTH);

  /* Prefill from the design library ("Create product from selected"). */
  useEffect(() => {
    if (!prefill || isEdit) return;
    const next: Slots = {};
    const rest: string[] = [];
    for (const img of prefill.images) {
      if (img.angle && !next[img.angle]) next[img.angle] = img.url;
      else rest.push(img.url);
    }
    for (const url of rest) {
      const free = ANGLES.find((a) => !next[a.key]);
      if (free) next[free.key] = url;
    }
    setSlots(next);
    if (prefill.title) setForm((f) => ({ ...f, title: f.title || prefill.title || '' }));
  }, [prefill, isEdit]);

  useEffect(() => {
    if (!dirty || published) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, published]);

  const update = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
  };

  const onCategory = (category: string) => {
    const preset = CATEGORY_PRESETS[category];
    setForm((f) => ({ ...f, category, price: String(preset.suggestedPrice), mrp: String(preset.suggestedMrp) }));
    setDirty(true);
  };

  const setSlot = (key: AngleKey, url: string | undefined) => {
    setSlots((s) => {
      const next = { ...s };
      if (url) next[key] = url;
      else delete next[key];
      return next;
    });
    setDirty(true);
  };

  const swapSlots = (a: AngleKey, b: AngleKey) => {
    setSlots((s) => ({ ...s, [a]: s[b], [b]: s[a] }));
    setDirty(true);
  };

  const reportUpload = (errors: string[], anyLocal: boolean) => {
    if (errors.length) setNotice({ tone: 'error', text: errors.join(' ') });
    else if (anyLocal)
      setNotice({
        tone: 'warn',
        text: 'Cloud storage is unreachable, so photos are kept in this browser for now. They will show on the store, but re-upload them once Supabase is back so every device sees them.',
      });
  };

  /** Upload into one specific slot. */
  const uploadToSlot = async (key: AngleKey, files: File[]) => {
    setBusySlots((b) => ({ ...b, [key]: true }));
    const { uploaded, errors } = await uploadImages(files);
    setBusySlots((b) => ({ ...b, [key]: false }));
    if (uploaded[0]) {
      setSlot(key, uploaded[0].url);
      if (!form.title && key === 'front') update('title', titleFromFileName(uploaded[0].fileName));
    }
    reportUpload(errors, uploaded.some((u) => u.local));
  };

  /** Drop many photos at once: names like "tee-back.png" go to Back, the rest fill empty slots in order. */
  const uploadMany = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;
      setBulkBusy(true);
      setNotice(null);

      // Work out targets first so the slots show spinners while uploading.
      const taken = new Set<AngleKey>(Object.keys(slots) as AngleKey[]);
      const plan: { file: File; key: AngleKey }[] = [];
      const unplaced: File[] = [];
      for (const file of files) {
        const guess = guessAngle(file.name);
        if (guess && !taken.has(guess)) {
          plan.push({ file, key: guess });
          taken.add(guess);
        } else unplaced.push(file);
      }
      for (const file of unplaced) {
        const free = ANGLES.find((a) => !taken.has(a.key));
        if (!free) break;
        plan.push({ file, key: free.key });
        taken.add(free.key);
      }
      const skipped = files.length - plan.length;

      setBusySlots((b) => ({ ...b, ...Object.fromEntries(plan.map((p) => [p.key, true])) }));
      const { uploaded, errors } = await uploadImages(plan.map((p) => p.file));
      setBusySlots({});
      setBulkBusy(false);

      const byName = new Map(uploaded.map((u) => [u.fileName, u]));
      setSlots((s) => {
        const next = { ...s };
        plan.forEach(({ file, key }, i) => {
          // Uploads keep their original names; fall back to position when renamed (e.g. .webp).
          const u = byName.get(file.name) || uploaded[i];
          if (u) next[key] = u.url;
        });
        return next;
      });
      setDirty(true);

      const front = plan.find((p) => p.key === 'front') || plan[0];
      if (front && !form.title) setForm((f) => ({ ...f, title: f.title || titleFromFileName(front.file.name) }));

      if (errors.length) setNotice({ tone: 'error', text: errors.join(' ') });
      else if (uploaded.some((u) => u.local)) reportUpload([], true);
      else
        setNotice({
          tone: 'success',
          text: `${uploaded.length} photo${uploaded.length === 1 ? '' : 's'} added${skipped > 0 ? ` (${skipped} skipped, all 6 slots are full)` : ''}. Drag photos between slots if anything landed in the wrong place.`,
        });
    },
    [slots, form.title] // eslint-disable-line react-hooks/exhaustive-deps
  );

  // Paste images straight from the clipboard (Ctrl+V / Cmd+V).
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA'].includes(target.tagName)) return;
      const files = Array.from(e.clipboardData?.files || []).filter((f) => f.type.startsWith('image/'));
      if (files.length) {
        e.preventDefault();
        void uploadMany(files);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [uploadMany]);

  const openPicker = async (key: AngleKey) => {
    setPickerFor(key);
    if (library) return;
    let remote: LibraryItem[] = [];
    try {
      const res = await fetch('/api/designs', { cache: 'no-store' });
      const data = await res.json();
      remote = Array.isArray(data?.designs) ? data.designs : [];
    } catch {}
    let local: LibraryItem[] = [];
    try {
      local = JSON.parse(localStorage.getItem('hotbee_local_designs') || '[]');
    } catch {}
    const ids = new Set(remote.map((d) => d.id));
    setLibrary([...remote, ...local.filter((l) => !ids.has(l.id))]);
  };

  /* ── Derived ─────────────────────────────────────── */
  const price = Number(form.price) || 0;
  const mrp = Number(form.mrp) || 0;
  const discount = mrp > price && price > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const filledCount = Object.values(slots).filter(Boolean).length;
  const hasLocalPhotos = Object.values(slots).some((u) => u && isDataUrl(u));
  const anyBusy = bulkBusy || Object.values(busySlots).some(Boolean);

  const problems = useMemo(() => {
    const list: string[] = [];
    if (!slots.front) list.push('Add a front photo');
    if (!form.title.trim()) list.push('Give it a name');
    if (!(price > 0)) list.push('Set a selling price');
    return list;
  }, [slots.front, form.title, price]);

  /* ── Save ────────────────────────────────────────── */
  const save = async () => {
    if (problems.length || anyBusy) return;
    setSaving(true);
    setNotice(null);

    const { images, imageLabels } = slotsToImages(slots);
    const preset = CATEGORY_PRESETS[form.category];
    const originalPrice = Math.max(price, mrp || price);

    let product: Product;
    if (initial) {
      const categoryChanged = initial.category !== form.category;
      product = {
        ...initial,
        title: form.title.trim(),
        category: form.category,
        price: Math.round(price),
        originalPrice: Math.round(originalPrice),
        discountPercentage: originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0,
        qikink_id: form.sku.trim() || undefined,
        description: form.description.trim() || preset.description,
        images,
        imageLabels,
        inStock: form.inStock,
        isTrending: form.featured,
        ...(categoryChanged
          ? { collection: preset.collection, material: preset.material, printType: preset.printType, sizes: preset.sizes, colors: preset.colors }
          : {}),
      };
    } else {
      product = {
        ...buildProductFromDesign({
          images,
          imageLabels,
          title: form.title,
          category: form.category,
          price,
          originalPrice,
          qikinkSku: form.sku || undefined,
          description: form.description || undefined,
        }),
        inStock: form.inStock,
        isTrending: form.featured,
      };
    }

    const result = initial ? await updateProduct(product) : await addProduct(product);
    setSaving(false);

    if (!result.success) {
      setNotice({ tone: 'error', text: result.message || 'Could not save the product.' });
      return;
    }

    // Combining library uploads: mark them as used so they leave the "unused" list.
    if (prefill?.designIds?.length) {
      const remoteIds = prefill.designIds.filter((id) => !id.startsWith('local-'));
      if (remoteIds.length) {
        fetch('/api/designs', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ designIds: remoteIds, productId: product.id }),
        }).catch(() => {});
      }
      try {
        const local: LibraryItem[] = JSON.parse(localStorage.getItem('hotbee_local_designs') || '[]');
        localStorage.setItem(
          'hotbee_local_designs',
          JSON.stringify(local.map((d) => (prefill.designIds!.includes(d.id) ? { ...d, publishedProductId: product.id } : d)))
        );
      } catch {}
    }

    setDirty(false);
    setPublished({ product: result.product || product, savedTo: result.savedTo, message: result.message });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /* ── Success screen ──────────────────────────────── */
  if (published) {
    const p = published.product;
    return (
      <div className="card mx-auto max-w-xl animate-pop-in p-8 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-leaf text-white">
          <Check className="h-7 w-7" strokeWidth={3} />
        </span>
        <h2 className="mt-5 font-display text-2xl font-extrabold">
          {isEdit ? 'Changes saved' : p.inStock ? 'Your product is live!' : 'Product saved (hidden)'}
        </h2>
        <p className="mt-2 text-sm text-ink-muted">
          <b className="text-ink">{p.title}</b> · {p.images.length} photo{p.images.length === 1 ? '' : 's'} · {money(p.price)}
        </p>
        {published.savedTo === 'local' && (
          <div className="mt-5 text-left">
            <Notice tone="warn">
              Saved in this browser only, because the database could not be reached ({published.message}). Shoppers on
              other devices won’t see it yet. Open <b>Settings</b> to check Supabase, then save this product again.
            </Notice>
          </div>
        )}
        <div className="mt-5 flex justify-center gap-2">
          {p.images.slice(0, 4).map((img, i) => (
            <span key={i} className="relative h-20 w-16 overflow-hidden rounded-xl bg-sand">
              <Image src={img} alt="" fill sizes="64px" unoptimized={isDataUrl(img)} className="object-cover" />
            </span>
          ))}
        </div>
        <div className="mt-7 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link href={`/products/${p.id}`} target="_blank" className="btn btn-outline">
            View on store <ExternalLink className="h-4 w-4" />
          </Link>
          {isEdit ? (
            <Link href="/admin/products" className="btn btn-primary">
              Back to products
            </Link>
          ) : (
            <button
              onClick={() => {
                router.replace('/admin/products/new');
                setPublished(null);
                setSlots({});
                setForm((f) => ({ ...f, title: '', sku: '', description: '' }));
                setNotice(null);
              }}
              className="btn btn-primary"
            >
              <Plus className="h-4 w-4" /> Add another product
            </button>
          )}
        </div>
        {!isEdit && (
          <Link href="/admin/products" className="mt-4 inline-block text-sm font-medium text-ink-muted hover:text-ink">
            Go to all products
          </Link>
        )}
      </div>
    );
  }

  const previewFront = slots.front || slots.model || Object.values(slots)[0];
  const previewBackUrl = slots.back;

  /* ── Studio ──────────────────────────────────────── */
  return (
    <div className="grid gap-6 pb-24 lg:grid-cols-12 lg:pb-0">
      <div className="space-y-6 lg:col-span-8">
        {notice && (
          <Notice tone={notice.tone} onClose={() => setNotice(null)}>
            {notice.text}
          </Notice>
        )}

        {/* 1 · Photos */}
        <section className="card card-pad">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2.5 font-display text-lg font-bold">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-xs text-white">1</span>
                Photos <span className="text-sm font-medium text-ink-muted">({filledCount}/6)</span>
              </h2>
              <p className="mt-1 text-sm text-ink-muted">All angles of one product go here: front, back, sides. They stay together as one product.</p>
            </div>
          </div>

          {/* Drop-everything zone */}
          <div
            onDragOver={(e) => {
              if (e.dataTransfer.types.includes('Files')) {
                e.preventDefault();
                setDragAll(true);
              }
            }}
            onDragLeave={() => setDragAll(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragAll(false);
              const files = Array.from(e.dataTransfer.files || []).filter((f) => f.type.startsWith('image/'));
              void uploadMany(files);
            }}
            className={`mt-5 flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed p-5 text-center transition-all sm:flex-row sm:text-left ${
              dragAll ? 'border-honey bg-honey-soft' : 'border-line-strong bg-paper'
            }`}
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ink text-honey">
              {bulkBusy ? <Loader2 className="h-5 w-5 animate-spin" /> : <UploadCloud className="h-5 w-5" />}
            </span>
            <div className="flex-1">
              <p className="text-sm font-semibold">{bulkBusy ? 'Uploading photos…' : 'Drop all the photos for this product here'}</p>
              <p className="mt-0.5 text-xs text-ink-muted">
                Files named <code className="rounded bg-sand px-1">…-front</code>, <code className="rounded bg-sand px-1">…-back</code>,{' '}
                <code className="rounded bg-sand px-1">…-left</code> go into the right slot automatically. You can also paste with Ctrl+V.
              </p>
            </div>
            <input
              ref={bulkInput}
              type="file"
              accept={ACCEPTED_IMAGE_TYPES}
              multiple
              hidden
              onChange={(e) => {
                void uploadMany(Array.from(e.target.files || []));
                e.target.value = '';
              }}
            />
            <button type="button" onClick={() => bulkInput.current?.click()} disabled={bulkBusy} className="btn btn-primary btn-sm shrink-0">
              Choose photos
            </button>
          </div>

          {Object.values(slots).some((u) => blurry(u)) && (
            <div className="mt-5">
              <Notice tone="error">
                Some photos are very small and will look <b>blurry</b> to shoppers. Don’t use screenshots: on Qikink, open the
                design and use <b>Download mockup</b> to get the full-size image, then press <b>Replace</b> on the red-tagged photo.
              </Notice>
            </div>
          )}

          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {ANGLES.map((angle) => (
              <PhotoSlot
                key={angle.key}
                angle={angle}
                url={slots[angle.key]}
                busy={busySlots[angle.key]}
                onFiles={(files) => uploadToSlot(angle.key, files)}
                onRemove={() => setSlot(angle.key, undefined)}
                onPickLibrary={() => openPicker(angle.key)}
                onSwap={(from) => swapSlots(from, angle.key)}
                lowRes={blurry(slots[angle.key]) ? lowRes[slots[angle.key]!] : undefined}
              />
            ))}
          </div>
          <p className="mt-4 flex items-center gap-1.5 text-xs text-ink-muted">
            <Repeat2 className="h-3.5 w-3.5" /> Tip: drag a photo onto another slot to swap them. Shoppers can flip between Front and Back on the product page.
          </p>
        </section>

        {/* 2 · Details */}
        <section className="card card-pad">
          <h2 className="flex items-center gap-2.5 font-display text-lg font-bold">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-xs text-white">2</span>
            Details
          </h2>

          <div className="mt-5 space-y-5">
            <div>
              <label htmlFor="ps-title" className="label">Product name</label>
              <input
                id="ps-title"
                value={form.title}
                onChange={(e) => update('title', e.target.value)}
                placeholder="e.g. Honey Drip Oversized Tee"
                className="input"
              />
            </div>

            <div>
              <span className="label">Category</span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {CATEGORY_NAMES.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => onCategory(name)}
                    aria-pressed={form.category === name}
                    className={`rounded-xl border px-3 py-3 text-left text-[13px] font-semibold transition-all ${
                      form.category === name ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>
              <p className="hint">
                Fills in fabric, sizes ({CATEGORY_PRESETS[form.category].sizes.join(', ')}) and colours automatically.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="ps-price" className="label">Selling price (₹)</label>
                <input id="ps-price" type="number" inputMode="numeric" min={1} value={form.price} onChange={(e) => update('price', e.target.value)} className="input text-base font-semibold" />
              </div>
              <div>
                <label htmlFor="ps-mrp" className="label">MRP / original price (₹)</label>
                <input id="ps-mrp" type="number" inputMode="numeric" min={0} value={form.mrp} onChange={(e) => update('mrp', e.target.value)} className="input" />
              </div>
            </div>
            <p className="-mt-2 text-xs text-ink-muted">
              {mrp > 0 && mrp < price ? (
                <span className="text-ember">MRP is lower than the selling price, so no discount will show.</span>
              ) : discount > 0 ? (
                <>Shoppers see <b className="text-ink">{money(price)}</b> <s>{money(mrp)}</s> <b className="text-ember">−{discount}%</b></>
              ) : (
                <>Shoppers see <b className="text-ink">{money(price)}</b></>
              )}
            </p>

            <div>
              <label htmlFor="ps-sku" className="label">Qikink SKU</label>
              <input id="ps-sku" value={form.sku} onChange={(e) => update('sku', e.target.value)} placeholder={CATEGORY_PRESETS[form.category].skuHint} className="input font-mono" />
              <p className={`hint ${form.sku.trim() ? '' : 'text-honey-deep'}`}>
                {form.sku.trim()
                  ? 'The size is added to this automatically for each order.'
                  : 'Needed for orders to print automatically. You can add it later, but orders for this product will need manual handling until then.'}
              </p>
            </div>

            <div>
              <label htmlFor="ps-desc" className="label">
                Description <span className="font-normal text-ink-muted">(optional)</span>
              </label>
              <textarea
                id="ps-desc"
                rows={3}
                value={form.description}
                onChange={(e) => update('description', e.target.value)}
                placeholder={CATEGORY_PRESETS[form.category].description}
                className="input"
              />
              <p className="hint">Leave empty to use the standard description shown above.</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { key: 'inStock' as const, title: 'Visible on store', text: 'Turn off to hide without deleting.' },
                { key: 'featured' as const, title: 'Feature on homepage', text: 'Shows first in the hero.' },
              ].map((t) => (
                <label key={t.key} className="flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-white p-3.5">
                  <input type="checkbox" checked={form[t.key]} onChange={(e) => update(t.key, e.target.checked)} className="sr-only" />
                  <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${form[t.key] ? 'bg-leaf' : 'bg-line-strong'}`}>
                    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${form[t.key] ? 'left-[22px]' : 'left-0.5'}`} />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{t.title}</span>
                    <span className="block text-xs text-ink-muted">{t.text}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Preview + publish */}
      <aside className="lg:col-span-4">
        <div className="space-y-4 lg:sticky lg:top-6">
          <div className="card card-pad">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">Store preview</p>
              {previewBackUrl && (
                <div className="flex rounded-full bg-sand p-0.5 text-[11px] font-semibold">
                  {['Front', 'Back'].map((l, i) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setPreviewBack(i === 1)}
                      className={`rounded-full px-3 py-1 ${previewBack === (i === 1) ? 'bg-ink text-white' : ''}`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="flip-scene mt-4 aspect-[4/5]">
              <div className={`flip-card ${previewBack && previewBackUrl ? 'is-flipped' : ''}`}>
                <div className="flip-face overflow-hidden rounded-2xl bg-sand">
                  {previewFront ? (
                    <Image src={previewFront} alt="" fill sizes="320px" unoptimized={isDataUrl(previewFront)} className="object-cover" />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-2 text-ink-faint">
                      <Images className="h-8 w-8" />
                      <span className="text-xs">Add a front photo</span>
                    </div>
                  )}
                </div>
                <div className="flip-face flip-face-back overflow-hidden rounded-2xl bg-sand">
                  {previewBackUrl && <Image src={previewBackUrl} alt="" fill sizes="320px" unoptimized={isDataUrl(previewBackUrl)} className="object-cover" />}
                </div>
              </div>
            </div>
            <p className="mt-3 text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">{form.category}</p>
            <p className="mt-0.5 line-clamp-2 font-semibold">{form.title || 'Product name'}</p>
            <p className="mt-1 flex items-baseline gap-2">
              <span className="font-bold">{money(price)}</span>
              {discount > 0 && <s className="text-xs text-ink-faint">{money(mrp)}</s>}
              {discount > 0 && <span className="chip bg-ember text-white">−{discount}%</span>}
            </p>
          </div>

          <div className="card card-pad hidden lg:block">
            {problems.length > 0 ? (
              <ul className="mb-4 space-y-1.5 text-sm">
                {problems.map((p) => (
                  <li key={p} className="flex items-center gap-2 text-ink-muted">
                    <span className="h-1.5 w-1.5 rounded-full bg-honey" /> {p}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mb-4 flex items-center gap-2 text-sm font-medium text-leaf">
                <Sparkles className="h-4 w-4" /> Ready to {isEdit ? 'save' : 'publish'}
              </p>
            )}
            {!form.sku.trim() && (
              <p className="mb-3 flex items-start gap-2 text-xs text-ember">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> No Qikink SKU: orders for this product won’t print automatically.
              </p>
            )}
            {!slots.back && slots.front && (
              <p className="mb-3 flex items-start gap-2 text-xs text-honey-deep">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> No back photo yet. Shoppers like to see both sides.
              </p>
            )}
            {hasLocalPhotos && (
              <p className="mb-4 flex items-start gap-2 text-xs text-honey-deep">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Some photos are stored in this browser only.
              </p>
            )}
            <button type="button" onClick={save} disabled={problems.length > 0 || saving || anyBusy} className="btn btn-primary btn-lg w-full">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : isEdit ? <Check className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
              {saving ? 'Saving…' : isEdit ? 'Save changes' : form.inStock ? 'Publish to store' : 'Save as hidden'}
            </button>
            {isEdit && initial && (
              <Link href={`/products/${initial.id}`} target="_blank" className="btn btn-ghost btn-sm mt-2 w-full">
                View on store <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile publish bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 p-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-3">
          <p className="min-w-0 flex-1 truncate text-xs text-ink-muted">
            {problems.length ? problems[0] : `${filledCount} photo${filledCount === 1 ? '' : 's'} · ${money(price)}`}
          </p>
          <button type="button" onClick={save} disabled={problems.length > 0 || saving || anyBusy} className="btn btn-primary">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {isEdit ? 'Save' : 'Publish'}
          </button>
        </div>
      </div>

      {/* Library picker */}
      {pickerFor && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label="Pick from library">
          <div className="absolute inset-0 animate-fade-in bg-ink/40 backdrop-blur-sm" onClick={() => setPickerFor(null)} />
          <div className="relative flex max-h-[85vh] w-full max-w-3xl animate-pop-in flex-col rounded-t-3xl bg-paper sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-line p-5">
              <div>
                <h3 className="font-display text-lg font-bold">Pick a photo for “{ANGLES.find((a) => a.key === pickerFor)?.label}”</h3>
                <p className="text-xs text-ink-muted">From your design library</p>
              </div>
              <button onClick={() => setPickerFor(null)} className="btn-icon" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-5">
              {library === null ? (
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                  {[...Array(10)].map((_, i) => <div key={i} className="skeleton aspect-[4/5]" />)}
                </div>
              ) : library.length === 0 ? (
                <p className="py-10 text-center text-sm text-ink-muted">Your library is empty. Upload photos straight into the slots instead.</p>
              ) : (
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                  {library.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setSlot(pickerFor, d.imageUrl);
                        setPickerFor(null);
                      }}
                      className="group text-left"
                    >
                      <span className="relative block aspect-[4/5] overflow-hidden rounded-xl bg-sand ring-ink transition-all group-hover:ring-2">
                        <Image src={d.imageUrl} alt="" fill sizes="140px" unoptimized={isDataUrl(d.imageUrl)} className="object-cover" />
                        {d.publishedProductId && <span className="chip absolute left-1.5 top-1.5 bg-white/90 text-[9px]">In use</span>}
                      </span>
                      <span className="mt-1 block truncate text-[11px] text-ink-muted">{d.fileName}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
