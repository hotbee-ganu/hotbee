'use client';

import React, { memo, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Heart, Plus, Repeat2 } from 'lucide-react';
import { Product } from '@/lib/types';
import { useStore } from '@/lib/store';
import { backImageOf, imageLabelAt } from '@/lib/images';

const FALLBACK_IMAGE = '/logo-256.jpg';
const CARD_SIZES = '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw';

interface ProductCardProps {
  product: Product;
  priority?: boolean;
  className?: string;
  /** Allow swiping through photos on touch screens (off inside sideways-scrolling rows). */
  swipePhotos?: boolean;
}

/** True on phones/tablets (no hover), where photos are swiped instead of hovered. */
function useTouchDevice() {
  const [touch, setTouch] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(hover: none)');
    setTouch(mq.matches);
    const on = () => setTouch(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  return touch;
}

/** Swipeable photo strip for touch screens, with dots and the current angle. */
function SwipePhotos({ product, href, priority }: { product: Product; href: string; priority: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const images = product.images.slice(0, 6);

  return (
    <>
      <div
        ref={ref}
        onScroll={() => {
          const el = ref.current;
          if (el?.clientWidth) setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
        className="no-scrollbar absolute inset-0 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
      >
        {images.map((src, i) => (
          <Link key={`${src}-${i}`} href={href} tabIndex={-1} aria-hidden="true" className="relative h-full w-full shrink-0 snap-center">
            <Image
              src={src}
              alt=""
              fill
              sizes={CARD_SIZES}
              priority={priority && i === 0}
              loading={i === 0 ? undefined : 'lazy'}
              unoptimized={src.startsWith('data:')}
              className="object-cover"
            />
          </Link>
        ))}
      </div>
      {images.length > 1 && (
        <>
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1">
            {images.map((_, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all ${i === index ? 'w-4 bg-ink' : 'w-1.5 bg-ink/30'}`} />
            ))}
          </div>
          <span className="chip pointer-events-none absolute bottom-8 left-3 bg-white/90 text-ink shadow-soft">
            {imageLabelAt(product, index)}
          </span>
        </>
      )}
    </>
  );
}

const ProductCardComponent: React.FC<ProductCardProps> = ({ product, priority = false, className = '', swipePhotos = true }) => {
  const { addToCart, toggleWishlist, isInWishlist } = useStore();
  const isWished = isInWishlist(product.id);

  const touch = useTouchDevice();
  const front = product.images[0] || FALLBACK_IMAGE;
  const back = backImageOf(product);
  const href = `/products/${product.id}`;

  return (
    <article className={`group relative flex flex-col ${className}`}>
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-sand">
        {touch && swipePhotos && product.images.length > 1 ? (
          <SwipePhotos product={product} href={href} priority={priority} />
        ) : (
          <Link href={href} tabIndex={-1} aria-hidden="true" className="absolute inset-0">
            <Image
              src={front}
              alt=""
              fill
              sizes={CARD_SIZES}
              priority={priority}
              unoptimized={front.startsWith('data:')}
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
            />
            {back && (
              <Image
                src={back}
                alt=""
                fill
                sizes={CARD_SIZES}
                unoptimized={back.startsWith('data:')}
                className="img-alt object-cover"
              />
            )}
          </Link>
        )}

        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {product.discountPercentage > 0 && (
            <span className="chip bg-ember text-white">−{product.discountPercentage}%</span>
          )}
          {product.isNew && <span className="chip bg-white text-ink shadow-soft">New</span>}
        </div>

        <button
          onClick={() => toggleWishlist(product.id)}
          aria-pressed={isWished}
          aria-label={isWished ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-soft backdrop-blur transition-transform hover:scale-110"
        >
          <Heart className={`h-4 w-4 ${isWished ? 'fill-ember text-ember' : 'text-ink'}`} />
        </button>

        {back && !(touch && swipePhotos) && (
          <span className="pointer-events-none absolute bottom-3 left-3 chip bg-ink/80 text-white backdrop-blur transition-opacity duration-300 group-hover:opacity-0">
            <Repeat2 className="h-3 w-3" /> Front + Back
          </span>
        )}

        <button
          onClick={() => addToCart(product, product.colors[0]?.name || 'Standard', product.sizes[0] || 'M')}
          aria-label={`Quick add ${product.title} to bag`}
          className="absolute bottom-3 right-3 flex h-10 items-center gap-1.5 rounded-full bg-ink px-3 text-xs font-semibold text-white shadow-lift transition-all duration-300 hover:bg-ink-soft sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Quick add</span>
        </button>
      </div>

      <div className="flex flex-1 flex-col px-0.5 pt-3">
        <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">{product.category}</p>
        <h3 className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-ink">
          <Link href={href} className="hover:underline hover:decoration-honey hover:decoration-2 hover:underline-offset-4">
            {product.title}
          </Link>
        </h3>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="text-[15px] font-bold">₹{product.price.toLocaleString('en-IN')}</span>
          {product.originalPrice > product.price && (
            <span className="text-xs text-ink-faint line-through">₹{product.originalPrice.toLocaleString('en-IN')}</span>
          )}
        </div>
      </div>
    </article>
  );
};

export const ProductCard = memo(ProductCardComponent);
