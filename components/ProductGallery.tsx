'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, X, ZoomIn, Expand } from 'lucide-react';
import { Product } from '@/lib/types';
import { imageLabelAt } from '@/lib/images';

interface ProductGalleryProps {
  product: Pick<Product, 'images' | 'imageLabels' | 'title' | 'discountPercentage'>;
}

const isData = (src: string) => src.startsWith('data:');

/** Keeps a scroll-snap track and an index in sync. */
function useSnapTrack(count: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const frame = useRef(0);

  const onScroll = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const el = ref.current;
      if (!el || !el.clientWidth) return;
      setIndex(Math.max(0, Math.min(count - 1, Math.round(el.scrollLeft / el.clientWidth))));
    });
  }, [count]);

  const goTo = useCallback(
    (i: number, smooth = true) => {
      const el = ref.current;
      if (!el) return;
      const next = (i + count) % count;
      el.scrollTo({ left: next * el.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
      setIndex(next);
    },
    [count]
  );

  return { ref, index, onScroll, goTo };
}

/* ── Full-screen viewer with swipe + tap-to-zoom ─────────────────── */
function Lightbox({
  product,
  start,
  onClose,
}: {
  product: ProductGalleryProps['product'];
  start: number;
  onClose: (lastIndex: number) => void;
}) {
  const count = product.images.length;
  const { ref, index, onScroll, goTo } = useSnapTrack(count);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState('50% 50%');

  useEffect(() => {
    goTo(start, false);
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [start, goTo]);

  useEffect(() => setZoom(false), [index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose(index);
      if (e.key === 'ArrowRight') goTo(index + 1);
      if (e.key === 'ArrowLeft') goTo(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, goTo, onClose]);

  const pointAt = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
  };

  return (
    <div className="fixed inset-0 z-[60] flex animate-fade-in flex-col bg-ink" role="dialog" aria-modal="true" aria-label="Photo viewer" data-lenis-prevent>
      <div className="flex h-14 shrink-0 items-center justify-between px-4 text-white">
        <span className="text-sm font-medium">
          {imageLabelAt(product, index)} <span className="text-white/50">· {index + 1}/{count}</span>
        </span>
        <button onClick={() => onClose(index)} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10" aria-label="Close photo viewer">
          <X className="h-6 w-6" />
        </button>
      </div>

      <div className="relative min-h-0 flex-1">
        <div
          ref={ref}
          onScroll={onScroll}
          className={`no-scrollbar flex h-full snap-x snap-mandatory ${zoom ? 'overflow-hidden' : 'overflow-x-auto'}`}
        >
          {product.images.map((src, i) => (
            <div key={`${src}-${i}`} className="relative h-full w-full shrink-0 snap-center overflow-hidden">
              <div
                onClick={(e) => {
                  if (i !== index) return;
                  pointAt(e as unknown as React.PointerEvent<HTMLElement>);
                  setZoom((z) => !z);
                }}
                onPointerMove={(e) => zoom && i === index && pointAt(e)}
                className={`relative h-full w-full transition-transform duration-300 ${zoom && i === index ? 'scale-[2.2] cursor-zoom-out' : 'cursor-zoom-in'}`}
                style={{ transformOrigin: origin, touchAction: zoom ? 'none' : 'pan-x pan-y' }}
              >
                <Image
                  src={src}
                  alt={`${product.title} - ${imageLabelAt(product, i)}`}
                  fill
                  sizes="(max-width: 1024px) 100vw, 55vw"
                  unoptimized={isData(src)}
                  className="object-contain"
                  priority={i === start}
                />
              </div>
            </div>
          ))}
        </div>

        {count > 1 && !zoom && (
          <>
            <button onClick={() => goTo(index - 1)} className="absolute left-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur hover:bg-white/20 sm:flex" aria-label="Previous photo">
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button onClick={() => goTo(index + 1)} className="absolute right-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur hover:bg-white/20 sm:flex" aria-label="Next photo">
              <ChevronRight className="h-6 w-6" />
            </button>
          </>
        )}
      </div>

      <div className="flex shrink-0 flex-col items-center gap-3 px-4 pb-6 pt-3">
        <p className="text-xs text-white/50">{zoom ? 'Move your finger or mouse to look around · tap to zoom out' : 'Swipe for more angles · tap to zoom'}</p>
        {count > 1 && (
          <div className="no-scrollbar flex max-w-full gap-2 overflow-x-auto">
            {product.images.map((src, i) => (
              <button
                key={`${src}-t${i}`}
                onClick={() => goTo(i)}
                aria-label={`Show ${imageLabelAt(product, i)}`}
                className={`relative h-14 w-11 shrink-0 overflow-hidden rounded-lg transition-all ${i === index ? 'ring-2 ring-honey' : 'opacity-50 hover:opacity-100'}`}
              >
                <Image src={src} alt="" fill sizes="44px" unoptimized={isData(src)} className="object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Product page gallery ─────────────────────────────────────────── */
export function ProductGallery({ product }: ProductGalleryProps) {
  const count = product.images.length;
  const { ref, index, onScroll, goTo } = useSnapTrack(count);
  const [viewer, setViewer] = useState<number | null>(null);
  const [hinted, setHinted] = useState(false);

  // Start at the front again when a different product is shown.
  useEffect(() => {
    goTo(0, false);
  }, [product.images.join('|'), goTo]); // eslint-disable-line react-hooks/exhaustive-deps

  // A gentle "peek" on first view so shoppers know they can swipe.
  useEffect(() => {
    if (count < 2 || hinted) return;
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t1 = window.setTimeout(() => el.scrollTo({ left: el.clientWidth * 0.18, behavior: 'smooth' }), 900);
    const t2 = window.setTimeout(() => {
      el.scrollTo({ left: 0, behavior: 'smooth' });
      setHinted(true);
    }, 1500);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [count, hinted, ref]);

  return (
    <div className="flex flex-col-reverse gap-3 sm:flex-row">
      {/* Thumbnails with angle names */}
      {count > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto sm:max-h-[640px] sm:w-20 sm:flex-col sm:overflow-y-auto">
          {product.images.map((src, i) => (
            <button
              key={`${src}-${i}`}
              onClick={() => goTo(i)}
              aria-label={`Show ${imageLabelAt(product, i)}`}
              aria-pressed={i === index}
              className={`relative aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-xl bg-sand transition-all sm:w-full ${
                i === index ? 'ring-2 ring-ink ring-offset-2 ring-offset-paper' : 'opacity-70 hover:opacity-100'
              }`}
            >
              <Image src={src} alt="" fill sizes="80px" unoptimized={isData(src)} className="object-cover" />
              <span className="absolute inset-x-1 bottom-1 truncate rounded-md bg-white/90 px-1 py-0.5 text-center text-[9px] font-semibold">
                {imageLabelAt(product, i)}
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="group relative flex-1">
        <div
          ref={ref}
          onScroll={onScroll}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') goTo(index + 1);
            if (e.key === 'ArrowLeft') goTo(index - 1);
          }}
          aria-roledescription="carousel"
          aria-label={`${product.title} photos`}
          className="no-scrollbar flex aspect-[4/5] w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-3xl bg-sand"
        >
          {product.images.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => setViewer(i)}
              className="relative h-full w-full shrink-0 snap-center cursor-zoom-in"
              aria-label={`Open ${imageLabelAt(product, i)} full screen`}
            >
              <Image
                src={src}
                alt={`${product.title} - ${imageLabelAt(product, i)}`}
                fill
                priority={i === 0}
                sizes="(max-width: 1024px) 100vw, 55vw"
                unoptimized={isData(src)}
                className="object-cover"
              />
            </button>
          ))}
        </div>

        {product.discountPercentage > 0 && (
          <span className="chip pointer-events-none absolute left-4 top-4 bg-ember text-white">−{product.discountPercentage}%</span>
        )}

        <span className="pointer-events-none absolute right-4 top-4 flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold shadow-soft backdrop-blur">
          {imageLabelAt(product, index)}
          {count > 1 && <span className="text-ink-muted">{index + 1}/{count}</span>}
        </span>

        {count > 1 && (
          <>
            <button
              onClick={() => goTo(index - 1)}
              className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 shadow-lift transition-opacity hover:bg-white sm:opacity-0 sm:group-hover:opacity-100"
              aria-label="Previous photo"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              onClick={() => goTo(index + 1)}
              className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 shadow-lift transition-opacity hover:bg-white sm:opacity-0 sm:group-hover:opacity-100"
              aria-label="Next photo"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center gap-1.5">
              {product.images.map((_, i) => (
                <span key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i === index ? 'w-6 bg-ink' : 'w-1.5 bg-ink/30'}`} />
              ))}
            </div>
          </>
        )}

        <button
          onClick={() => setViewer(index)}
          className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 shadow-soft"
          aria-label="View full screen"
        >
          {count > 1 ? <Expand className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
        </button>
      </div>

      {viewer !== null && (
        <Lightbox
          product={product}
          start={viewer}
          onClose={(last) => {
            setViewer(null);
            goTo(last, false);
          }}
        />
      )}
    </div>
  );
}
