'use client';

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { Search, X, Heart } from 'lucide-react';
import { useStore } from '@/lib/store';
import { CATEGORY_NAMES } from '@/lib/productPresets';
import { ProductCard } from '@/components/ProductCard';

const SORTS = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest' },
  { value: 'price-low', label: 'Price: low to high' },
  { value: 'price-high', label: 'Price: high to low' },
];

function ProductsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const category = searchParams.get('category') || 'All';
  const wishlistOnly = searchParams.get('wishlist') === '1';
  const initialSearch = searchParams.get('search') || '';

  const { products, productsLoading, wishlist } = useStore();
  const [search, setSearch] = useState(initialSearch);
  const [sortBy, setSortBy] = useState('featured');

  useEffect(() => setSearch(initialSearch), [initialSearch]);

  const setCategory = (cat: string) => {
    const params = new URLSearchParams();
    if (cat !== 'All') params.set('category', cat);
    if (search.trim()) params.set('search', search.trim());
    router.replace(params.toString() ? `/products?${params}` : '/products', { scroll: false });
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (!p.inStock) return false;
      if (wishlistOnly && !wishlist.includes(p.id)) return false;
      if (category !== 'All' && p.category !== category) return false;
      if (q && !`${p.title} ${p.description} ${p.category} ${p.collection}`.toLowerCase().includes(q)) return false;
      return true;
    });
    if (sortBy === 'price-low') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-high') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'newest') return [...list].sort((a, b) => Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)));
    return list;
  }, [products, wishlist, wishlistOnly, category, search, sortBy]);

  const title = wishlistOnly ? 'Your wishlist' : category === 'All' ? 'All products' : category;

  return (
    <div className="container-x py-10 lg:py-14">
      <header className="flex flex-col gap-2">
        <nav className="text-xs text-ink-muted" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-ink">Home</Link> <span className="mx-1.5">/</span>
          <span className="text-ink">{wishlistOnly ? 'Wishlist' : 'Shop'}</span>
        </nav>
        <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">{title}</h1>
        <p className="text-sm text-ink-muted">
          {productsLoading ? 'Loading…' : `${filtered.length} ${filtered.length === 1 ? 'piece' : 'pieces'}`}
        </p>
      </header>

      {/* Toolbar */}
      <div className="sticky top-16 z-30 -mx-4 mt-6 border-b border-line bg-paper/90 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:top-[72px] lg:-mx-8 lg:px-8">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {!wishlistOnly ? (
            <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
              {['All', ...CATEGORY_NAMES.filter((c) => c === category || products.some((p) => p.inStock && p.category === c))].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  aria-pressed={category === cat}
                  className={`h-9 shrink-0 rounded-full px-4 text-[13px] font-medium transition-colors ${
                    category === cat ? 'bg-ink text-white' : 'border border-line bg-white text-ink hover:border-ink'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          ) : (
            <Link href="/products" className="btn btn-outline btn-sm w-fit">
              Back to all products
            </Link>
          )}

          <div className="flex gap-2">
            <div className="relative flex-1 lg:w-64">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search"
                aria-label="Search products"
                className="input h-9 rounded-full pl-10 pr-9"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="input h-9 w-auto rounded-full pl-4 text-[13px]"
              aria-label="Sort products"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {productsLoading && filtered.length === 0 ? (
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <div key={i}>
              <div className="skeleton aspect-[4/5] rounded-2xl" />
              <div className="skeleton mt-3 h-4 w-3/4" />
              <div className="skeleton mt-2 h-4 w-1/3" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mx-auto mt-16 max-w-sm text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-sand">
            {wishlistOnly ? <Heart className="h-7 w-7 text-ink-muted" /> : <Search className="h-7 w-7 text-ink-muted" />}
          </span>
          <h2 className="mt-4 font-display text-xl font-bold">
            {wishlistOnly ? 'Nothing saved yet' : 'No matches'}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {wishlistOnly ? 'Tap the heart on any piece to save it here.' : 'Try another category or search word.'}
          </p>
          <Link href="/products" onClick={() => setSearch('')} className="btn btn-primary mt-6">
            Browse all products
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 lg:grid-cols-4">
          {filtered.map((product, index) => (
            <ProductCard key={product.id} product={product} priority={index < 4} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="container-x min-h-[60vh] py-14" />}>
      <ProductsContent />
    </Suspense>
  );
}
