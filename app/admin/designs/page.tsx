'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { UploadCloud, Loader2, Trash2, Check, RefreshCw, Images, ArrowRight, X } from 'lucide-react';
import { AdminShell, Notice } from '@/components/admin/AdminShell';
import { useAdminGuard } from '@/lib/useAdminGuard';
import { ACCEPTED_IMAGE_TYPES, PREFILL_KEY, guessAngle, isDataUrl, shrinkImage, titleFromFileName } from '@/lib/images';
import type { StudioPrefill } from '@/components/admin/ProductStudio';

interface Design {
  id: string;
  fileName: string;
  imageUrl: string;
  storagePath: string;
  qikinkSku: string | null;
  publishedProductId: string | null;
  createdAt: string;
}

const LOCAL_KEY = 'hotbee_local_designs';

const readLocal = (): Design[] => {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
  } catch {
    return [];
  }
};
const writeLocal = (list: Design[]) => {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(list));
  } catch {}
};

const toDataUrl = (file: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(file);
  });

export default function DesignLibraryPage() {
  const router = useRouter();
  const { ready } = useAdminGuard();

  const [designs, setDesigns] = useState<Design[]>([]);
  const [loading, setLoading] = useState(true);
  const [unreachable, setUnreachable] = useState(false);
  const [showUsed, setShowUsed] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'success' | 'warn' | 'error'; text: string } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const local = readLocal();
    try {
      const res = await fetch('/api/designs', { cache: 'no-store' });
      const data = await res.json();
      const remote: Design[] = Array.isArray(data?.designs) ? data.designs : [];
      setUnreachable(Boolean(data?.unreachable));
      const ids = new Set(remote.map((d) => d.id));
      setDesigns([...remote, ...local.filter((l) => !ids.has(l.id))]);
    } catch {
      setUnreachable(true);
      setDesigns(local);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (ready) void load();
  }, [ready, load]);

  const upload = async (files: File[]) => {
    const list = files.filter((f) => ACCEPTED_IMAGE_TYPES.split(',').includes(f.type));
    if (!list.length) return;
    setUploading(true);
    setNotice(null);
    const prepared = await Promise.all(list.map((f) => shrinkImage(f)));
    try {
      const form = new FormData();
      prepared.forEach((f) => form.append('files', f));
      const res = await fetch('/api/designs', { method: 'POST', body: form });
      const data = await res.json();
      if (res.ok && data?.uploaded?.length) {
        const failed = data.failed?.length ? ` ${data.failed.length} could not be uploaded.` : '';
        setNotice({ tone: failed ? 'warn' : 'success', text: `${data.uploaded.length} photo(s) added to the library.${failed}` });
        await load();
        return;
      }
      throw new Error(data?.error || 'upload failed');
    } catch {
      // Keep working offline: store small copies in this browser.
      const added: Design[] = [];
      for (const f of list) {
        const small = await shrinkImage(f, 1400, 0.82);
        added.push({
          id: `local-art-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          fileName: f.name,
          imageUrl: await toDataUrl(small),
          storagePath: 'local',
          qikinkSku: null,
          publishedProductId: null,
          createdAt: new Date().toISOString(),
        });
      }
      writeLocal([...added, ...readLocal()]);
      setDesigns((d) => [...added, ...d]);
      setUnreachable(true);
      setNotice({ tone: 'warn', text: `Cloud storage unreachable, so ${added.length} photo(s) were saved in this browser.` });
    } finally {
      setUploading(false);
    }
  };

  const visible = useMemo(() => designs.filter((d) => showUsed || !d.publishedProductId), [designs, showUsed]);
  const unusedCount = designs.filter((d) => !d.publishedProductId).length;

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const createProduct = () => {
    const picked = selected.map((id) => designs.find((d) => d.id === id)).filter(Boolean) as Design[];
    if (!picked.length) return;
    const frontish = picked.find((d) => guessAngle(d.fileName) === 'front') || picked[0];
    const prefill: StudioPrefill = {
      images: picked.map((d) => ({ url: d.imageUrl, angle: d === frontish ? 'front' : guessAngle(d.fileName), fileName: d.fileName })),
      title: titleFromFileName(frontish.fileName),
      designIds: picked.map((d) => d.id),
    };
    try {
      sessionStorage.setItem(PREFILL_KEY, JSON.stringify(prefill));
    } catch {}
    router.push('/admin/products/new');
  };

  const removeOne = async (d: Design) => {
    if (d.storagePath === 'local' || d.id.startsWith('local-')) {
      writeLocal(readLocal().filter((x) => x.id !== d.id));
      return true;
    }
    try {
      const res = await fetch(`/api/designs?id=${encodeURIComponent(d.id)}&path=${encodeURIComponent(d.storagePath)}`, { method: 'DELETE' });
      return res.ok;
    } catch {
      return false;
    }
  };

  const removeSelected = async () => {
    const picked = designs.filter((d) => selected.includes(d.id));
    const inUse = picked.filter((d) => d.publishedProductId).length;
    const warning = inUse ? `\n\n${inUse} of these photos are used by a live product and will disappear from it.` : '';
    if (!window.confirm(`Delete ${picked.length} photo(s) from the library?${warning}`)) return;
    const results = await Promise.all(picked.map(removeOne));
    const ok = picked.filter((_, i) => results[i]).map((d) => d.id);
    setDesigns((list) => list.filter((d) => !ok.includes(d.id)));
    setSelected([]);
    if (ok.length < picked.length) setNotice({ tone: 'error', text: `${picked.length - ok.length} photo(s) could not be deleted.` });
  };

  return (
    <AdminShell
      title="Design library"
      subtitle="Photos uploaded on their own. Tick the front and back of the same design, then turn them into one product."
      actions={
        <>
          <button onClick={() => load()} className="btn btn-outline btn-sm">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
          <button onClick={() => fileInput.current?.click()} disabled={uploading} className="btn btn-primary btn-sm">
            {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UploadCloud className="h-3.5 w-3.5" />} Upload
          </button>
        </>
      }
    >
      <input
        ref={fileInput}
        type="file"
        multiple
        accept={ACCEPTED_IMAGE_TYPES}
        hidden
        onChange={(e) => {
          void upload(Array.from(e.target.files || []));
          e.target.value = '';
        }}
      />

      <div className="space-y-4">
        <Notice tone="info">
          <b>Quicker way:</b> you don’t need to upload here first. Go to{' '}
          <Link href="/admin/products/new" className="font-semibold underline">Add product</Link> and drop the front and back photos straight in.
        </Notice>
        {unreachable && (
          <Notice tone="warn">
            Supabase isn’t responding (free projects pause after a week without use). Open the{' '}
            <a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer" className="font-semibold underline">Supabase dashboard</a>, press <b>Restore</b>, wait a minute and hit Refresh.
          </Notice>
        )}
        {notice && <Notice tone={notice.tone} onClose={() => setNotice(null)}>{notice.text}</Notice>}
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void upload(Array.from(e.dataTransfer.files || []));
        }}
        className={`mt-6 rounded-3xl transition-all ${dragging ? 'bg-honey-soft ring-4 ring-honey/30' : ''}`}
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex rounded-full bg-white p-1 ring-1 ring-line">
            {[
              { v: false, label: `Not used yet (${unusedCount})` },
              { v: true, label: `All (${designs.length})` },
            ].map((t) => (
              <button
                key={t.label}
                onClick={() => setShowUsed(t.v)}
                className={`h-8 rounded-full px-4 text-xs font-semibold ${showUsed === t.v ? 'bg-ink text-white' : 'text-ink-muted'}`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-ink-muted">Tip: drag files anywhere here to upload.</p>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 xl:grid-cols-5">
            {[...Array(10)].map((_, i) => <div key={i} className="skeleton aspect-[4/5]" />)}
          </div>
        ) : visible.length === 0 ? (
          <div className="card flex flex-col items-center p-12 text-center">
            <Images className="h-10 w-10 text-ink-faint" />
            <p className="mt-3 font-semibold">{designs.length ? 'Every photo is already in a product' : 'No photos yet'}</p>
            <Link href="/admin/products/new" className="btn btn-primary btn-sm mt-5">Add a product</Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 xl:grid-cols-5">
            {visible.map((d) => {
              const isSel = selected.includes(d.id);
              const order = selected.indexOf(d.id);
              return (
                <button key={d.id} onClick={() => toggle(d.id)} aria-pressed={isSel} className="group text-left">
                  <span
                    className={`relative block aspect-[4/5] overflow-hidden rounded-2xl bg-sand transition-all ${
                      isSel ? 'ring-[3px] ring-ink ring-offset-2 ring-offset-paper' : 'hover:ring-2 hover:ring-line-strong'
                    }`}
                  >
                    <Image src={d.imageUrl} alt={d.fileName} fill sizes="200px" unoptimized={isDataUrl(d.imageUrl)} className="object-cover" />
                    <span
                      className={`absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                        isSel ? 'bg-ink text-white' : 'border-2 border-white bg-black/20 text-transparent'
                      }`}
                    >
                      {isSel ? order + 1 : <Check className="h-3.5 w-3.5" />}
                    </span>
                    {d.publishedProductId && <span className="chip absolute bottom-2 left-2 bg-leaf text-white">In a product</span>}
                    {d.storagePath === 'local' && <span className="chip absolute left-2 top-2 bg-honey-soft text-honey-deep">This browser</span>}
                  </span>
                  <span className="mt-1.5 block truncate text-xs font-medium">{d.fileName}</span>
                  {guessAngle(d.fileName) && (
                    <span className="text-[11px] capitalize text-ink-muted">Looks like: {guessAngle(d.fileName)}</span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Selection bar */}
      {selected.length > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
          <div className="flex w-full max-w-xl animate-pop-in items-center gap-2 rounded-full bg-ink p-2 pl-5 text-white shadow-lift">
            <span className="flex-1 text-sm">
              <b>{selected.length}</b> selected <span className="hidden text-white/50 sm:inline">· #1 is the front unless a file name says otherwise</span>
            </span>
            <button onClick={() => setSelected([])} className="rounded-full p-2 text-white/60 hover:text-white" aria-label="Clear selection">
              <X className="h-4 w-4" />
            </button>
            <button onClick={removeSelected} className="rounded-full p-2 text-white/60 hover:text-ember" aria-label="Delete selected">
              <Trash2 className="h-4 w-4" />
            </button>
            <button onClick={createProduct} className="btn btn-honey btn-sm">
              Create product <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
