'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowRight } from 'lucide-react';
import { Product } from '@/lib/types';
import { ProductCard } from '@/components/ProductCard';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * "The latest drop" - on desktop the section pins and the row of products
 * glides sideways as you scroll down. On phones it is a native swipe row.
 */
export function DropReel({ products }: { products: Product[] }) {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        const el = track.current;
        if (!el) return;
        const distance = () => Math.max(0, el.scrollWidth - el.clientWidth);
        if (distance() < 40) return;

        gsap.to(el.children, {
          x: () => -distance(),
          ease: 'none',
          scrollTrigger: {
            trigger: root.current,
            start: 'top 72px',
            end: () => `+=${distance()}`,
            scrub: 0.6,
            pin: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [products.length] }
  );

  if (products.length === 0) return null;

  return (
    <section ref={root} className="overflow-hidden bg-paper py-16 lg:flex lg:min-h-[calc(100vh-72px)] lg:flex-col lg:justify-center lg:py-0">
      <div className="container-x mb-8 flex items-end justify-between gap-6">
        <div>
          <p className="eyebrow">Just landed</p>
          <h2 className="h-section mt-2">The latest drop</h2>
        </div>
        <Link href="/products" className="btn btn-outline btn-sm shrink-0">
          View all <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div
        ref={track}
        className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 sm:px-6 lg:snap-none lg:gap-6 lg:overflow-visible lg:px-[max(2rem,calc((100vw-80rem)/2+2rem))]"
      >
        {products.map((product, i) => (
          <div key={product.id} className="w-[68vw] shrink-0 snap-start sm:w-[40vw] lg:w-[300px]">
            <ProductCard product={product} priority={i < 2} swipePhotos={false} />
          </div>
        ))}
        <Link
          href="/products"
          className="group flex w-[68vw] shrink-0 snap-start flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line-strong bg-white text-center sm:w-[40vw] lg:w-[300px]"
          style={{ aspectRatio: '4 / 5' }}
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-ink text-white transition-transform group-hover:scale-110">
            <ArrowRight className="h-5 w-5" />
          </span>
          <span className="font-display text-lg font-bold">See everything</span>
        </Link>
      </div>
    </section>
  );
}
