'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Plus, Search, Trash2, Pencil, Eye, EyeOff, Package, AlertTriangle, ImagePlus } from 'lucide-react';
import { useStore } from '@/lib/store';
import { Product } from '@/lib/types';
import { backImageOf, isDataUrl } from '@/lib/images';
import { AdminShell, Notice } from '@/components/admin/AdminShell';

type Filter = 'all' | 'live' | 'hidden' | 'no-back' | 'no-sku';

export default function AdminProductsPage() {
  const { products, productsLoading, updateProduct, deleteProduct, catalogSource } = useStore();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [message, setMessage] = useState<{ tone: 'success' | 'error' | 'warn'; text: string } | null>(null);

  const counts = useMemo(
    () => ({
      all: products.length,
      live: products.filter((p) => p.inStock).length,
      hidden: products.filter((p) => !p.inStock).length,
      'no-back': products.filter((p) => !backImageOf(p)).length,
      'no-sku': products.filter((p) => !p.qikink_id).length,
    }),
    [products]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (filter === 'live' && !p.inStock) return false;
      if (filter === 'hidden' && p.inStock) return false;
      if (filter === 'no-back' && backImageOf(p)) return false;
      if (filter === 'no-sku' && p.qikink_id) return false;
      if (q && !`${p.title} ${p.category} ${p.qikink_id || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, search, filter]);

  const toggleVisible = async (p: Product) => {
    const res = await updateProduct({ ...p, inStock: !p.inStock });
    setMessage(
      res.savedTo === 'cloud'
        ? { tone: 'success', text: `“${p.title}” is now ${p.inStock ? 'hidden' : 'live'}.` }
        : { tone: 'warn', text: `Changed in this browser only: ${res.message || 'database unreachable'}.` }
    );
  };

  const remove = async (p: Product) => {
    if (!window.confirm(`Delete “${p.title}” from the store? This cannot be undone.`)) return;
    await deleteProduct(p.id);
    setMessage({ tone: 'success', text: `“${p.title}” was deleted.` });
  };

  const FILTERS: { id: Filter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'live', label: 'Live' },
    { id: 'hidden', label: 'Hidden' },
    { id: 'no-back', label: 'No back photo' },
    { id: 'no-sku', label: 'No SKU' },
  ];

  return (
    <AdminShell
      title="Products"
      subtitle={
        catalogSource === 'supabase' ? (
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-leaf" /> Synced with your database</span>
        ) : (
          <span className="flex items-center gap-1.5 text-honey-deep"><span className="h-2 w-2 rounded-full bg-honey" /> Showing demo/local products. Database not connected</span>
        )
      }
      actions={
        <Link href="/admin/products/new" className="btn btn-honey">
          <Plus className="h-4 w-4" /> Add product
        </Link>
      }
    >
      {message && (
        <div className="mb-5">
          <Notice tone={message.tone} onClose={() => setMessage(null)}>{message.text}</Notice>
        </div>
      )}

      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              aria-pressed={filter === f.id}
              className={`flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-[13px] font-medium ${
                filter === f.id ? 'bg-ink text-white' : 'border border-line bg-white hover:border-ink'
              }`}
            >
              {f.label}
              <span className={`rounded-full px-1.5 text-[11px] ${filter === f.id ? 'bg-white/15' : 'bg-sand'} ${
                (f.id === 'no-back' || f.id === 'no-sku') && counts[f.id] > 0 && filter !== f.id ? 'text-honey-deep' : ''
              }`}>
                {counts[f.id]}
              </span>
            </button>
          ))}
        </div>
        <div className="relative lg:w-72">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, category or SKU"
            aria-label="Search products"
            className="input h-10 rounded-full pl-10"
          />
        </div>
      </div>

      {productsLoading && products.length === 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
          {[...Array(8)].map((_, i) => <div key={i} className="skeleton aspect-[4/6]" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card flex flex-col items-center p-12 text-center">
          <Package className="h-10 w-10 text-ink-faint" />
          <p className="mt-3 font-semibold">{products.length === 0 ? 'No products yet' : 'Nothing matches this filter'}</p>
          <p className="mt-1 text-sm text-ink-muted">
            {products.length === 0 ? 'Add your first product with its front and back photos.' : 'Try another filter or search.'}
          </p>
          {products.length === 0 && (
            <Link href="/admin/products/new" className="btn btn-primary mt-5"><Plus className="h-4 w-4" /> Add product</Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
          {filtered.map((p) => {
            const back = backImageOf(p);
            const edit = `/admin/products/${encodeURIComponent(p.id)}`;
            return (
              <article key={p.id} className="card group flex flex-col overflow-hidden">
                <Link href={edit} className="relative block aspect-[4/5] bg-sand">
                  <Image src={p.images[0]} alt="" fill sizes="(max-width: 640px) 50vw, 25vw" unoptimized={isDataUrl(p.images[0] || '')} className="object-cover" />
                  {back && <Image src={back} alt="" fill sizes="(max-width: 640px) 50vw, 25vw" unoptimized={isDataUrl(back)} className="img-alt object-cover" />}
                  <span className={`chip absolute left-2.5 top-2.5 ${p.inStock ? 'bg-leaf text-white' : 'bg-ink/80 text-white'}`}>
                    {p.inStock ? 'Live' : 'Hidden'}
                  </span>
                  <span className="chip absolute right-2.5 top-2.5 bg-white/90 text-ink">
                    {p.images.length} photo{p.images.length === 1 ? '' : 's'}
                  </span>
                </Link>

                <div className="flex flex-1 flex-col p-3.5">
                  <p className="line-clamp-2 text-sm font-semibold leading-snug">{p.title}</p>
                  <p className="mt-0.5 text-xs text-ink-muted">{p.category}</p>
                  <p className="mt-1.5 text-sm font-bold">₹{p.price.toLocaleString('en-IN')}</p>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {!back && (
                      <Link href={edit} className="chip bg-honey-soft text-honey-deep hover:ring-1 hover:ring-honey">
                        <ImagePlus className="h-3 w-3" /> Add back photo
                      </Link>
                    )}
                    {!p.qikink_id && (
                      <Link href={edit} className="chip bg-ember-soft text-ember" title="Orders can’t print automatically without a Qikink SKU">
                        <AlertTriangle className="h-3 w-3" /> No SKU
                      </Link>
                    )}
                  </div>

                  <div className="mt-auto flex items-center gap-1.5 pt-3">
                    <Link href={edit} className="btn btn-primary btn-sm flex-1">
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </Link>
                    <button
                      onClick={() => toggleVisible(p)}
                      className="btn-icon h-9 w-9 border border-line"
                      title={p.inStock ? 'Hide from store' : 'Show on store'}
                      aria-label={p.inStock ? `Hide ${p.title}` : `Show ${p.title}`}
                    >
                      {p.inStock ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                    <button
                      onClick={() => remove(p)}
                      className="btn-icon h-9 w-9 border border-line text-ember hover:bg-ember-soft"
                      title="Delete"
                      aria-label={`Delete ${p.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </AdminShell>
  );
}
