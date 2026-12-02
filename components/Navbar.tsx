'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ShoppingBag, Heart, Search, Menu, X, ArrowRight, Truck, MessageCircle } from 'lucide-react';
import { useStore } from '@/lib/store';
import { SITE } from '@/lib/siteConfig';
import { Logo } from './Logo';

const CATEGORY_LINKS = [
  { label: 'Oversized Tees', category: 'Oversized Tees' },
  { label: 'Hoodies', category: 'Premium Hoodies' },
  { label: 'Acid Wash', category: 'Acid Wash Drop' },
  { label: 'Accessories', category: 'Accessories & Mugs' },
];

const ANNOUNCEMENTS = [
  `Free shipping on orders above ₹${SITE.freeShippingThreshold}`,
  'Printed fresh the moment you order',
  'UPI, cards & cash on delivery',
  'Code WELCOME200: ₹200 off orders above ₹1,499',
];

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { cart, wishlist, setIsCartOpen, products } = useStore();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  // Only link to categories that have something in them.
  const NAV_LINKS = useMemo(() => {
    const live = new Set(products.filter((p) => p.inStock).map((p) => p.category));
    const cats = CATEGORY_LINKS.filter((c) => live.has(c.category)).map((c) => ({
      label: c.label,
      href: `/products?category=${encodeURIComponent(c.category).replace(/%20/g, '+')}`,
    }));
    return [{ label: 'Shop all', href: '/products' }, ...cats];
  }, [products]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname, searchParams]);

  useEffect(() => {
    if (searchOpen) window.setTimeout(() => inputRef.current?.focus(), 40);
  }, [searchOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter((p) => p.inStock && `${p.title} ${p.category} ${p.collection}`.toLowerCase().includes(q))
      .slice(0, 5);
  }, [products, query]);

  if (pathname?.startsWith('/admin')) return null;

  const isActive = (href: string) => {
    const [path, qs] = href.split('?');
    if (pathname !== path) return false;
    const cat = new URLSearchParams(qs || '').get('category');
    return (searchParams.get('category') || null) === cat && !searchParams.get('wishlist');
  };

  const submitSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = query.trim();
    setSearchOpen(false);
    router.push(q ? `/products?search=${encodeURIComponent(q)}` : '/products');
  };

  return (
    <>
      {/* Announcement bar */}
      <div className="no-print overflow-hidden bg-ink text-[11px] font-medium text-white/80" aria-label="Store announcements">
        <div className="flex w-max animate-marquee py-2 hover:[animation-play-state:paused]">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex shrink-0 items-center" aria-hidden={dup === 1}>
              {[...ANNOUNCEMENTS, ...ANNOUNCEMENTS].map((text, i) => (
                <span key={i} className="flex items-center gap-3 px-6 whitespace-nowrap">
                  <span className="h-1 w-1 rounded-full bg-honey" />
                  {text}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <header
        className={`sticky top-0 z-40 border-b transition-all duration-300 ${
          scrolled ? 'border-line bg-paper/90 shadow-soft backdrop-blur-xl' : 'border-transparent bg-paper'
        }`}
      >
        <div className="container-x flex h-16 items-center justify-between gap-4 lg:h-[72px]">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setMenuOpen(true)}
              className="btn-icon -ml-2 lg:hidden"
              aria-label="Open menu"
              aria-expanded={menuOpen}
            >
              <Menu className="h-5 w-5" />
            </button>
            <Logo />
          </div>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`relative rounded-full px-3.5 py-2 text-[13px] font-medium transition-colors ${
                  isActive(link.href) ? 'text-ink' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {link.label}
                {isActive(link.href) && (
                  <span className="absolute inset-x-3.5 -bottom-[1px] h-[2px] rounded-full bg-honey" />
                )}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-0.5 sm:gap-1">
            <button onClick={() => setSearchOpen(true)} className="btn-icon" aria-label="Search products">
              <Search className="h-[19px] w-[19px]" />
            </button>
            <Link href="/track-order" className="btn-icon hidden sm:inline-flex" aria-label="Track your order" title="Track order">
              <Truck className="h-[19px] w-[19px]" />
            </Link>
            <Link href="/products?wishlist=1" className="btn-icon relative" aria-label={`Wishlist (${wishlist.length})`}>
              <Heart className="h-[19px] w-[19px]" />
              {wishlist.length > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-ember px-1 text-[9px] font-bold text-white">
                  {wishlist.length}
                </span>
              )}
            </Link>
            <button
              onClick={() => setIsCartOpen(true)}
              className="btn btn-primary btn-sm ml-1 h-10 gap-2 px-4"
              aria-label={`Open bag (${cartCount} items)`}
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Bag</span>
              <span
                className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                  cartCount ? 'bg-honey text-ink' : 'bg-white/15 text-white'
                }`}
              >
                {cartCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 animate-fade-in bg-ink/40 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[86%] max-w-sm animate-slide-in-left flex-col bg-paper">
            <div className="flex h-16 items-center justify-between border-b border-line px-4">
              <Logo />
              <button onClick={() => setMenuOpen(false)} className="btn-icon" aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-4 py-4">
              {[{ label: 'Home', href: '/' }, ...NAV_LINKS].map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="flex items-center justify-between border-b border-line py-4 font-display text-lg font-bold"
                >
                  {link.label}
                  <ArrowRight className="h-4 w-4 text-ink-faint" />
                </Link>
              ))}
              <div className="mt-6 grid grid-cols-2 gap-2 text-sm">
                <Link href="/track-order" className="card flex items-center gap-2 p-3 font-medium">
                  <Truck className="h-4 w-4 text-honey-deep" /> Track order
                </Link>
                <Link href="/products?wishlist=1" className="card flex items-center gap-2 p-3 font-medium">
                  <Heart className="h-4 w-4 text-ember" /> Wishlist
                </Link>
                <Link href="/about" className="card p-3 font-medium">
                  Our story
                </Link>
                <Link href="/contact" className="card p-3 font-medium">
                  Help & contact
                </Link>
              </div>
            </nav>
            <a
              href={SITE.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="m-4 flex items-center justify-center gap-2 rounded-full bg-leaf py-3 text-sm font-semibold text-white"
            >
              <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
            </a>
          </div>
        </div>
      )}

      {/* Search */}
      {searchOpen && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Search products">
          <div className="absolute inset-0 animate-fade-in bg-ink/40 backdrop-blur-sm" onClick={() => setSearchOpen(false)} />
          <div className="relative animate-pop-in border-b border-line bg-paper shadow-lift">
            <div className="container-x py-5">
              <form onSubmit={submitSearch} className="flex items-center gap-3">
                <Search className="h-5 w-5 shrink-0 text-ink-muted" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search tees, hoodies, drops…"
                  className="h-12 flex-1 bg-transparent font-display text-xl font-semibold outline-none placeholder:text-ink-faint sm:text-2xl"
                  aria-label="Search"
                />
                <button type="button" onClick={() => setSearchOpen(false)} className="btn-icon" aria-label="Close search">
                  <X className="h-5 w-5" />
                </button>
              </form>

              {query.trim() ? (
                <div className="mt-4 space-y-1">
                  {results.length === 0 ? (
                    <p className="py-3 text-sm text-ink-muted">No matches for “{query}”. Try “hoodie” or “tee”.</p>
                  ) : (
                    results.map((p) => (
                      <Link
                        key={p.id}
                        href={`/products/${p.id}`}
                        className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-sand"
                      >
                        <span className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-sand">
                          <Image
                            src={p.images[0]}
                            alt=""
                            fill
                            sizes="44px"
                            unoptimized={p.images[0]?.startsWith('data:')}
                            className="object-cover"
                          />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{p.title}</span>
                          <span className="text-xs text-ink-muted">{p.category}</span>
                        </span>
                        <span className="text-sm font-semibold">₹{p.price.toLocaleString('en-IN')}</span>
                      </Link>
                    ))
                  )}
                  {results.length > 0 && (
                    <button onClick={() => submitSearch()} className="btn btn-ghost btn-sm mt-1">
                      See all results <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ) : (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-ink-muted">Popular:</span>
                  {['Oversized tee', 'Hoodie', 'Acid wash', 'Mug'].map((term) => (
                    <button
                      key={term}
                      onClick={() => setQuery(term)}
                      className="rounded-full border border-line bg-white px-3 py-1.5 text-xs font-medium hover:border-ink"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
