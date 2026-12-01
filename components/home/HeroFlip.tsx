'use client';

import React, { useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowRight, ArrowDown } from 'lucide-react';
import { Product } from '@/lib/types';
import { backImageOf } from '@/lib/images';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Cinematic opening scene. The section pins while you scroll and the featured
 * garment turns from its front to its back print - the same front/back photos
 * the admin uploads in the Product Studio, so it updates with every new drop.
 */
export function HeroFlip({ product }: { product?: Product }) {
  const root = useRef<HTMLElement>(null);

  const front = product?.images[0];
  const back = product ? backImageOf(product) : undefined;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          desktop: '(min-width: 1024px)',
          mobile: '(max-width: 1023px)',
          motion: '(prefers-reduced-motion: no-preference)',
        },
        (ctx) => {
          const { desktop, motion } = ctx.conditions as { desktop: boolean; motion: boolean };

          // Intro: headline lines rise in.
          gsap.from('[data-hero-line]', {
            yPercent: 110,
            duration: 1.1,
            ease: 'expo.out',
            stagger: 0.08,
            delay: 0.1,
          });
          gsap.from('[data-hero-fade]', { opacity: 0, y: 16, duration: 0.9, ease: 'power3.out', delay: 0.45, stagger: 0.08 });
          gsap.from('[data-hero-card]', { opacity: 0, y: 60, rotateX: 12, duration: 1.3, ease: 'expo.out', delay: 0.2 });

          if (!motion) return;

          const tl = gsap.timeline({
            defaults: { ease: 'none' },
            scrollTrigger: {
              trigger: root.current,
              // Pin just below the sticky header (72px desktop / 64px mobile).
              start: desktop ? 'top 72px' : 'top 64px',
              end: desktop ? '+=140%' : '+=110%',
              scrub: 0.8,
              pin: true,
              anticipatePin: 1,
            },
          });

          tl.to('[data-hero-flip]', { rotateY: 180, duration: 1 }, 0.1)
            .to('[data-hero-card]', { scale: desktop ? 1.06 : 1.03, duration: 0.5 }, 0.1)
            .to('[data-hero-card]', { scale: 1, duration: 0.5 }, 0.6)
            .to('[data-hero-caption="front"]', { opacity: 0, y: -12, duration: 0.15 }, 0.3)
            .fromTo('[data-hero-caption="back"]', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.15 }, 0.55)
            .to('[data-hero-progress]', { scaleX: 1, duration: 1.1 }, 0)
            .to('[data-hero-ghost]', { xPercent: -18, duration: 1.1 }, 0)
            .to('[data-hero-scrollhint]', { opacity: 0, duration: 0.1 }, 0);
        }
      );

      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <section ref={root} className="relative overflow-hidden bg-ink text-white" aria-label="Featured drop">
      <div className="honeycomb absolute inset-0" aria-hidden />
      <div
        className="pointer-events-none absolute -right-40 top-1/2 h-[640px] w-[640px] -translate-y-1/2 rounded-full bg-honey/10 blur-[120px]"
        aria-hidden
      />
      {/* Oversized ghost word drifting behind the scene */}
      <div
        data-hero-ghost
        className="pointer-events-none absolute bottom-[-4vw] left-0 select-none whitespace-nowrap font-display text-[26vw] font-extrabold leading-none tracking-tighter text-white/[0.035]"
        aria-hidden
      >
        BE AS BEE · BE AS BEE
      </div>

      <div className="container-x relative grid min-h-[calc(100svh-64px)] lg:min-h-[calc(100svh-72px)] grid-cols-1 items-center gap-10 py-12 lg:grid-cols-12 lg:py-0">
        {/* Copy */}
        <div className="lg:col-span-6">
          <p data-hero-fade className="eyebrow mb-5 text-honey">
            New drop · Printed on demand
          </p>
          <h1 className="font-display text-[13vw] font-extrabold leading-[0.88] tracking-tighter sm:text-7xl lg:text-[6.4rem]">
            {['Wear the', 'heat.', 'Be as bee.'].map((line, i) => (
              <span key={line} className="block overflow-hidden pb-[0.06em]">
                <span data-hero-line className={`block ${i === 2 ? 'text-honey' : ''}`}>
                  {line}
                </span>
              </span>
            ))}
          </h1>
          <p data-hero-fade className="mt-6 max-w-md text-base leading-relaxed text-white/65">
            Heavyweight 240 GSM tees and fleece hoodies with prints that stay sharp wash after wash. Made the moment you
            order, delivered across India.
          </p>
          <div data-hero-fade className="mt-8 flex flex-wrap gap-3">
            <Link href="/products" className="btn btn-honey btn-lg">
              Shop the drop <ArrowRight className="h-4 w-4" />
            </Link>
            {product && (
              <Link
                href={`/products/${product.id}`}
                className="btn btn-lg border border-white/20 text-white hover:border-white hover:bg-white/5"
              >
                View this piece
              </Link>
            )}
          </div>
          <div data-hero-scrollhint className="mt-12 hidden items-center gap-3 text-xs text-white/45 lg:flex">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15">
              <ArrowDown className="h-4 w-4 animate-bounce" />
            </span>
            Scroll to turn it around
          </div>
        </div>

        {/* Garment stage */}
        <div className="flex justify-center lg:col-span-6 lg:justify-end">
          <div className="w-full max-w-[420px]">
            <div data-hero-card className="flip-scene relative aspect-[4/5] w-full">
              <div data-hero-flip className="flip-card">
                <div className="flip-face overflow-hidden rounded-[28px] bg-sand shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)]">
                  {front ? (
                    <Image
                      src={front}
                      alt={product ? `${product.title} - front` : 'HOTBEE'}
                      fill
                      priority
                      sizes="(max-width: 1024px) 90vw, 420px"
                      unoptimized={front.startsWith('data:')}
                      className="object-cover"
                    />
                  ) : (
                    <div className="skeleton h-full w-full rounded-none" />
                  )}
                </div>
                <div className="flip-face flip-face-back overflow-hidden rounded-[28px] bg-ink-soft shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)]">
                  {back ? (
                    <Image
                      src={back}
                      alt={product ? `${product.title} - back` : ''}
                      fill
                      sizes="(max-width: 1024px) 90vw, 420px"
                      unoptimized={back.startsWith('data:')}
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-4 p-10 text-center">
                      <Image src="/logo-256.jpg" alt="" width={140} height={140} className="rounded-full" />
                      <p className="font-display text-2xl font-extrabold">Printed fresh for you.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Captions + progress */}
            <div className="mt-5 flex items-end justify-between gap-4">
              <div className="relative h-12 flex-1">
                <div data-hero-caption="front" className="absolute inset-0">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-white/45">01 — Front</p>
                  <p className="mt-1 truncate font-semibold">{product?.title || 'The signature tee'}</p>
                </div>
                <div data-hero-caption="back" className="absolute inset-0 opacity-0">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-honey">02 — Back print</p>
                  <p className="mt-1 truncate font-semibold">Turn heads when you walk away.</p>
                </div>
              </div>
              {product && (
                <p className="shrink-0 font-display text-2xl font-extrabold">₹{product.price.toLocaleString('en-IN')}</p>
              )}
            </div>
            <div className="mt-4 h-[2px] overflow-hidden rounded-full bg-white/10">
              <div data-hero-progress className="h-full origin-left scale-x-0 bg-honey" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
