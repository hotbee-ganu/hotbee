'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import {
  Star, Heart, ShoppingBag, Truck, RefreshCw, ShieldCheck, Plus, Minus, Ruler, X, ArrowRight, Repeat2, Check, Banknote,
} from 'lucide-react';
import { useStore } from '@/lib/store';
import { imageLabelAt, backImageOf } from '@/lib/images';
import { SITE } from '@/lib/siteConfig';
import { ProductCard } from '@/components/ProductCard';

const SIZE_CHART = [
  ['S', '40"', '27.5"', '20"'],
  ['M', '42"', '28.5"', '21"'],
  ['L', '44"', '29.5"', '22"'],
  ['XL', '46"', '30.5"', '23"'],
  ['XXL', '48"', '31.5"', '24"'],
];

function Img({ src, alt, priority = false, sizes }: { src: string; alt: string; priority?: boolean; sizes: string }) {
  return (
    <Image src={src} alt={alt} fill priority={priority} sizes={sizes} unoptimized={src.startsWith('data:')} className="object-cover" />
  );
}

export default function ProductDetailClient({ productId }: { productId: string }) {
  const router = useRouter();
  const { products, productsLoading, reviews, addToCart, toggleWishlist, isInWishlist, addReview } = useStore();

  const product = products.find((p) => p.id === productId);

  const [active, setActive] = useState(0);
  const [color, setColor] = useState('');
  const [size, setSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [sizeGuide, setSizeGuide] = useState(false);
  const [added, setAdded] = useState(false);
  const [review, setReview] = useState({ author: '', rating: 5, title: '', comment: '' });
  const [reviewSent, setReviewSent] = useState(false);

  useEffect(() => {
    if (!product) return;
    setActive(0);
    setColor(product.colors[0]?.name || 'Standard');
    setSize(product.sizes.includes('M') ? 'M' : product.sizes[0] || 'Standard');
    setQuantity(1);
  }, [product?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const backIndex = useMemo(() => {
    if (!product) return -1;
    const back = backImageOf(product);
    return back ? product.images.indexOf(back) : -1;
  }, [product]);

  const related = useMemo(
    () => (product ? products.filter((p) => p.inStock && p.id !== product.id && p.category === product.category).slice(0, 4) : []),
    [products, product]
  );

  if (!product) {
    if (productsLoading) {
      return (
        <div className="container-x grid gap-10 py-10 lg:grid-cols-2">
          <div className="skeleton aspect-[4/5] rounded-3xl" />
          <div className="space-y-4 pt-4">
            <div className="skeleton h-4 w-1/4" />
            <div className="skeleton h-10 w-3/4" />
            <div className="skeleton h-8 w-1/3" />
            <div className="skeleton h-40 w-full" />
          </div>
        </div>
      );
    }
    return (
      <div className="container-x py-24 text-center">
        <h1 className="font-display text-3xl font-extrabold">This piece isn’t available</h1>
        <p className="mt-2 text-ink-muted">It may have sold out or been removed.</p>
        <Link href="/products" className="btn btn-primary mt-6">
          Browse the collection <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const isWished = isInWishlist(product.id);
  const productReviews = reviews.filter((r) => r.productId === product.id);
  const hasBack = backIndex > 0;
  const showFlip = hasBack && (active === 0 || active === backIndex);
  const isFlipped = showFlip && active === backIndex;
  const isApparel = product.sizes.length > 1;
  const sizesLabel = isApparel ? size : product.sizes[0];

  const handleAdd = () => {
    addToCart(product, color, size, quantity);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  const handleBuyNow = () => {
    addToCart(product, color, size, quantity);
    router.push('/checkout');
  };

  const submitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!review.author || !review.comment) return;
    addReview({
      productId: product.id,
      author: review.author,
      rating: review.rating,
      title: review.title || 'Loved it',
      comment: review.comment,
      verifiedPurchase: false,
    });
    setReviewSent(true);
  };

  return (
    <div className="pb-28 lg:pb-0">
      <div className="container-x py-6 lg:py-10">
        <nav className="mb-6 text-xs text-ink-muted" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-ink">Home</Link>
          <span className="mx-1.5">/</span>
          <Link href={`/products?category=${encodeURIComponent(product.category)}`} className="hover:text-ink">
            {product.category}
          </Link>
          <span className="mx-1.5">/</span>
          <span className="text-ink">{product.title}</span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-12 lg:gap-14">
          {/* Gallery */}
          <div className="lg:col-span-7">
            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              {product.images.length > 1 && (
                <div className="no-scrollbar flex gap-2 overflow-x-auto sm:w-20 sm:flex-col sm:overflow-visible">
                  {product.images.map((img, i) => {
                    const label = imageLabelAt(product, i);
                    const selected = i === active;
                    return (
                      <button
                        key={`${img}-${i}`}
                        onClick={() => setActive(i)}
                        aria-label={`Show ${label}`}
                        aria-pressed={selected}
                        className={`group relative aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-xl bg-sand transition-all sm:w-full ${
                          selected ? 'ring-2 ring-ink ring-offset-2 ring-offset-paper' : 'opacity-70 hover:opacity-100'
                        }`}
                      >
                        <Img src={img} alt="" sizes="80px" />
                        <span className="absolute inset-x-1 bottom-1 truncate rounded-md bg-white/90 px-1 py-0.5 text-center text-[9px] font-semibold">
                          {label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="relative flex-1">
                <div className="flip-scene relative aspect-[4/5] w-full">
                  {showFlip ? (
                    <div className={`flip-card ${isFlipped ? 'is-flipped' : ''}`}>
                      <div className="flip-face overflow-hidden rounded-3xl bg-sand">
                        <Img src={product.images[0]} alt={`${product.title} - front`} priority sizes="(max-width: 1024px) 100vw, 55vw" />
                      </div>
                      <div className="flip-face flip-face-back overflow-hidden rounded-3xl bg-sand">
                        <Img src={product.images[backIndex]} alt={`${product.title} - back`} sizes="(max-width: 1024px) 100vw, 55vw" />
                      </div>
                    </div>
                  ) : (
                    <div key={active} className="absolute inset-0 animate-fade-in overflow-hidden rounded-3xl bg-sand">
                      <Img
                        src={product.images[active] || product.images[0]}
                        alt={`${product.title} - ${imageLabelAt(product, active)}`}
                        priority={active === 0}
                        sizes="(max-width: 1024px) 100vw, 55vw"
                      />
                    </div>
                  )}
                </div>

                {product.discountPercentage > 0 && (
                  <span className="chip absolute left-4 top-4 bg-ember text-white">−{product.discountPercentage}%</span>
                )}

                {hasBack && (
                  <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-white/95 p-1 shadow-lift backdrop-blur">
                    {[
                      { label: 'Front', index: 0 },
                      { label: 'Back', index: backIndex },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        onClick={() => setActive(opt.index)}
                        aria-pressed={active === opt.index}
                        className={`h-9 rounded-full px-5 text-xs font-semibold transition-colors ${
                          active === opt.index ? 'bg-ink text-white' : 'text-ink hover:bg-sand'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                    <span className="hidden items-center gap-1 pl-2 pr-3 text-[11px] text-ink-muted sm:flex">
                      <Repeat2 className="h-3.5 w-3.5" /> Flip
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Buy panel */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24">
              <p className="eyebrow">{product.collection}</p>
              <h1 className="mt-2 font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{product.title}</h1>

              {product.reviewsCount > 0 && (
                <div className="mt-3 flex items-center gap-2 text-sm">
                  <span className="flex text-honey">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className={`h-4 w-4 ${i < Math.round(product.rating) ? 'fill-honey' : 'text-line-strong'}`} />
                    ))}
                  </span>
                  <span className="font-semibold">{product.rating}</span>
                  <span className="text-ink-muted">({product.reviewsCount} reviews)</span>
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-baseline gap-3">
                <span className="font-display text-3xl font-extrabold">₹{product.price.toLocaleString('en-IN')}</span>
                {product.originalPrice > product.price && (
                  <>
                    <span className="text-lg text-ink-faint line-through">₹{product.originalPrice.toLocaleString('en-IN')}</span>
                    <span className="chip bg-ember-soft text-ember">
                      Save ₹{(product.originalPrice - product.price).toLocaleString('en-IN')}
                    </span>
                  </>
                )}
              </div>
              <p className="mt-1 text-xs text-ink-muted">Inclusive of all taxes</p>

              <div className="divider my-6" />

              {/* Colour */}
              {product.colors.length > 0 && (
                <div>
                  <p className="text-sm">
                    <span className="font-semibold">Colour:</span> <span className="text-ink-muted">{color}</span>
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    {product.colors.map((c) => (
                      <button
                        key={c.name}
                        onClick={() => setColor(c.name)}
                        aria-label={c.name}
                        aria-pressed={color === c.name}
                        title={c.name}
                        className={`h-10 w-10 rounded-full p-[3px] transition-all ${
                          color === c.name ? 'ring-2 ring-ink' : 'ring-1 ring-line hover:ring-ink-faint'
                        }`}
                      >
                        <span className="block h-full w-full rounded-full border border-black/10" style={{ backgroundColor: c.hex }} />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Size */}
              {isApparel && (
                <div className="mt-6">
                  <div className="flex items-center justify-between text-sm">
                    <p>
                      <span className="font-semibold">Size:</span> <span className="text-ink-muted">{size}</span>
                    </p>
                    <button onClick={() => setSizeGuide(true)} className="flex items-center gap-1.5 font-medium underline-offset-4 hover:underline">
                      <Ruler className="h-4 w-4" /> Size guide
                    </button>
                  </div>
                  <div className="mt-3 grid grid-cols-5 gap-2">
                    {product.sizes.map((s) => (
                      <button
                        key={s}
                        onClick={() => setSize(s)}
                        aria-pressed={size === s}
                        className={`h-12 rounded-xl border text-sm font-semibold transition-all ${
                          size === s ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-ink-muted">Oversized fit. Take your usual size for a relaxed drop-shoulder look.</p>
                </div>
              )}

              {/* Quantity + actions */}
              <div className="mt-6 flex gap-3">
                <div className="flex h-12 items-center rounded-full border border-line bg-white">
                  <button
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="flex h-12 w-11 items-center justify-center rounded-full hover:bg-sand"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-6 text-center font-semibold tabular-nums">{quantity}</span>
                  <button
                    onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                    className="flex h-12 w-11 items-center justify-center rounded-full hover:bg-sand"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <button onClick={handleAdd} className="btn btn-primary btn-lg flex-1">
                  {added ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
                  {added ? 'Added to bag' : 'Add to bag'}
                </button>
                <button
                  onClick={() => toggleWishlist(product.id)}
                  aria-pressed={isWished}
                  aria-label={isWished ? 'Remove from wishlist' : 'Save to wishlist'}
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-line bg-white transition-colors hover:border-ink"
                >
                  <Heart className={`h-5 w-5 ${isWished ? 'fill-ember text-ember' : ''}`} />
                </button>
              </div>
              <button onClick={handleBuyNow} className="btn btn-honey btn-lg mt-3 w-full">
                Buy it now <ArrowRight className="h-4 w-4" />
              </button>

              {/* Trust */}
              <ul className="mt-6 grid grid-cols-2 gap-3 text-xs">
                {[
                  { icon: Truck, text: `Free shipping over ₹${SITE.freeShippingThreshold}` },
                  { icon: RefreshCw, text: '7-day size & defect replacement' },
                  { icon: Banknote, text: 'Cash on delivery available' },
                  { icon: ShieldCheck, text: 'Secure UPI & card payments' },
                ].map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-center gap-2.5 rounded-xl bg-white p-3 ring-1 ring-line">
                    <Icon className="h-4 w-4 shrink-0 text-honey-deep" />
                    <span className="leading-snug">{text}</span>
                  </li>
                ))}
              </ul>

              {/* Details */}
              <div className="mt-6 divide-y divide-line border-y border-line">
                {[
                  { title: 'Description', body: <p>{product.description}</p>, open: true },
                  {
                    title: 'Fabric & care',
                    body: (
                      <ul className="list-disc space-y-1 pl-4">
                        <li>{product.material}</li>
                        <li>{product.printType}</li>
                        <li>Machine wash cold, inside out. Don’t iron directly on the print.</li>
                        <li>Hang dry in shade to keep the print sharp.</li>
                      </ul>
                    ),
                  },
                  {
                    title: 'Shipping & returns',
                    body: (
                      <p>
                        Printed after you order and dispatched within 24–48 hours. Delivery usually takes 3–5 days. Wrong
                        size or a print defect? Tell us within 7 days for a free replacement.{' '}
                        <Link href="/policies#refund" className="font-semibold underline">Read the policy</Link>.
                      </p>
                    ),
                  },
                ].map((s) => (
                  <details key={s.title} open={s.open} className="group py-4">
                    <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold">
                      {s.title}
                      <Plus className="h-4 w-4 transition-transform group-open:rotate-45" />
                    </summary>
                    <div className="pt-3 text-sm leading-relaxed text-ink-muted">{s.body}</div>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section className="container-x mt-16 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="eyebrow">Reviews</p>
          <h2 className="h-section mt-2">What people say</h2>
          <p className="mt-3 text-sm text-ink-muted">
            {productReviews.length === 0 ? 'No reviews yet. Bought this? Be the first to share.' : `${productReviews.length} review${productReviews.length === 1 ? '' : 's'}`}
          </p>
        </div>
        <div className="space-y-4 lg:col-span-8">
          {productReviews.map((r) => (
            <article key={r.id} className="card card-pad">
              <div className="flex items-center justify-between">
                <span className="flex text-honey">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className={`h-4 w-4 ${i < r.rating ? 'fill-honey' : 'text-line-strong'}`} />
                  ))}
                </span>
                <span className="text-xs text-ink-muted">{r.date}</span>
              </div>
              <h3 className="mt-3 font-semibold">{r.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">{r.comment}</p>
              <p className="mt-3 text-xs font-semibold">
                {r.author}
                {r.verifiedPurchase && <span className="ml-2 font-medium text-leaf">✓ Verified buyer</span>}
              </p>
            </article>
          ))}

          <div className="card card-pad">
            {reviewSent ? (
              <p className="flex items-center gap-2 text-sm font-semibold text-leaf">
                <Check className="h-4 w-4" /> Thanks! Your review has been added.
              </p>
            ) : (
              <form onSubmit={submitReview} className="space-y-3">
                <h3 className="font-semibold">Write a review</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    required
                    placeholder="Your name"
                    value={review.author}
                    onChange={(e) => setReview({ ...review, author: e.target.value })}
                    className="input"
                    aria-label="Your name"
                  />
                  <select
                    value={review.rating}
                    onChange={(e) => setReview({ ...review, rating: Number(e.target.value) })}
                    className="input"
                    aria-label="Rating"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {'★'.repeat(n)} {n} star{n > 1 ? 's' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  placeholder="Headline (optional)"
                  value={review.title}
                  onChange={(e) => setReview({ ...review, title: e.target.value })}
                  className="input"
                  aria-label="Review headline"
                />
                <textarea
                  required
                  rows={3}
                  placeholder="How’s the fit, fabric and print?"
                  value={review.comment}
                  onChange={(e) => setReview({ ...review, comment: e.target.value })}
                  className="input"
                  aria-label="Your review"
                />
                <button type="submit" className="btn btn-primary btn-sm">
                  Post review
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="container-x mt-20">
          <div className="mb-6 flex items-end justify-between">
            <h2 className="h-section">You may also like</h2>
            <Link href={`/products?category=${encodeURIComponent(product.category)}`} className="text-sm font-semibold underline-offset-4 hover:underline">
              See more
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile sticky buy bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 p-3 backdrop-blur-xl lg:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-ink-muted">
              {color}
              {sizesLabel ? ` · ${sizesLabel}` : ''}
            </p>
            <p className="font-display text-lg font-extrabold">₹{product.price.toLocaleString('en-IN')}</p>
          </div>
          <button onClick={handleAdd} className="btn btn-primary h-12 flex-1">
            {added ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
            {added ? 'Added' : 'Add to bag'}
          </button>
        </div>
      </div>

      {/* Size guide */}
      {sizeGuide && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label="Size guide">
          <div className="absolute inset-0 animate-fade-in bg-ink/40 backdrop-blur-sm" onClick={() => setSizeGuide(false)} />
          <div className="relative w-full max-w-lg animate-pop-in rounded-t-3xl bg-paper p-6 sm:rounded-3xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold">Size guide</h3>
              <button onClick={() => setSizeGuide(false)} className="btn-icon" aria-label="Close size guide">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-sm text-ink-muted">Oversized fit · measurements in inches</p>
            <table className="mt-5 w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wider text-ink-muted">
                  <th className="py-2 font-semibold">Size</th>
                  <th className="py-2 font-semibold">Chest</th>
                  <th className="py-2 font-semibold">Length</th>
                  <th className="py-2 font-semibold">Shoulder</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {SIZE_CHART.map(([s, ...rest]) => (
                  <tr key={s} className={s === size ? 'bg-honey-soft' : ''}>
                    <td className="py-2.5 font-semibold">{s}</td>
                    {rest.map((v, i) => (
                      <td key={i} className="py-2.5">{v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <button onClick={() => setSizeGuide(false)} className="btn btn-primary mt-6 w-full">
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
