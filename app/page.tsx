'use client';

import React, { useMemo, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowRight, ArrowUpRight, Shirt, Printer, PackageCheck, ShieldCheck, Truck, RefreshCw, MessageCircle } from 'lucide-react';
import { useStore } from '@/lib/store';
import { INITIAL_CATEGORIES } from '@/lib/mockData';
import { backImageOf } from '@/lib/images';
import { SITE } from '@/lib/siteConfig';
import { HeroFlip } from '@/components/home/HeroFlip';
import { DropReel } from '@/components/home/DropReel';
import { Reveal } from '@/components/Reveal';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const PROMISES = [
  { icon: Shirt, title: '240 GSM heavyweight', text: 'Combed cotton that holds its shape.' },
  { icon: ShieldCheck, title: 'Prints that last', text: 'DTF prints tested past 30 washes.' },
  { icon: Truck, title: 'Ships across India', text: `Free over ₹${SITE.freeShippingThreshold}. Tracked end-to-end.` },
  { icon: RefreshCw, title: '7-day replacement', text: 'Wrong size or a defect? We fix it.' },
];

const STEPS = [
  { icon: Shirt, title: 'You pick it', text: 'Choose your piece, size and colour. Pay by UPI, card or cash on delivery.' },
  { icon: Printer, title: 'We print it fresh', text: 'Your order goes straight to the press. Printed, checked and packed within 24–48 hours.' },
  { icon: PackageCheck, title: 'It lands at your door', text: 'Shipped with tracking to anywhere in India, usually in 3–5 days.' },
];

/** Big honey band whose text slides with the scroll. */
function ScrollBand() {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '[data-band-row="a"]',
          { xPercent: 0 },
          { xPercent: -25, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'bottom top', scrub: true } }
        );
        gsap.fromTo(
          '[data-band-row="b"]',
          { xPercent: -25 },
          { xPercent: 0, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'bottom top', scrub: true } }
        );
      });
      return () => mm.revert();
    },
    { scope: ref }
  );

  const words = ['Heavyweight', 'Printed on demand', 'Made in India', 'Be as bee'];
  return (
    <div ref={ref} className="overflow-hidden bg-honey py-6 text-ink sm:py-8" aria-hidden>
      {(['a', 'b'] as const).map((row) => (
        <div
          key={row}
          data-band-row={row}
          className={`flex w-max gap-8 whitespace-nowrap font-display text-4xl font-extrabold tracking-tight sm:text-6xl ${
            row === 'b' ? 'mt-2 text-transparent [-webkit-text-stroke:1.5px_#15130f]' : ''
          }`}
        >
          {[...words, ...words, ...words].map((w, i) => (
            <span key={i} className="flex items-center gap-8">
              {w} <span className="text-2xl sm:text-4xl">✦</span>
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

export default function HomePage() {
  const { products, productsLoading } = useStore();

  const live = useMemo(() => products.filter((p) => p.inStock), [products]);

  // Feature a piece that has a back photo so the hero can show the turn-around.
  const featured = useMemo(
    () =>
      live.find((p) => p.isTrending && backImageOf(p)) ||
      live.find((p) => backImageOf(p)) ||
      live[0],
    [live]
  );

  const latest = useMemo(() => live.slice(0, 8), [live]);

  // Only show categories that actually have products, so nobody lands on an empty page.
  const categories = useMemo(() => {
    const all = INITIAL_CATEGORIES.map((cat) => {
      const inCat = live.filter((p) => p.category === cat.name);
      return { ...cat, count: inCat.length, image: inCat[0]?.images[0] || cat.image };
    });
    const filled = all.filter((c) => c.count > 0);
    return filled.length ? filled : all;
  }, [live]);

  return (
    <div>
      {productsLoading && !featured ? (
        <div className="min-h-[80vh] bg-ink" />
      ) : (
        <HeroFlip product={featured} />
      )}

      {/* Promises */}
      <section className="border-b border-line bg-white">
        <Reveal stagger className="container-x grid grid-cols-2 gap-y-6 py-8 lg:grid-cols-4">
          {PROMISES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-start gap-3 pr-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-honey-soft text-honey-deep">
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <div>
                <p className="text-sm font-semibold">{title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{text}</p>
              </div>
            </div>
          ))}
        </Reveal>
      </section>

      {/* Categories */}
      <section className="container-x py-16 lg:py-24">
        <Reveal className="mb-8 flex items-end justify-between gap-6">
          <div>
            <p className="eyebrow">Shop by category</p>
            <h2 className="h-section mt-2">Find your fit</h2>
          </div>
          <Link href="/products" className="hidden text-sm font-semibold underline-offset-4 hover:underline sm:block">
            Browse everything
          </Link>
        </Reveal>

        <Reveal stagger className={`grid grid-cols-2 gap-3 sm:gap-4 ${categories.length >= 4 ? 'lg:grid-cols-4' : categories.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2'}`}>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/products?category=${encodeURIComponent(cat.name)}`}
              className={`group relative block overflow-hidden rounded-2xl bg-sand ${
                categories.length === 1 ? 'col-span-2 aspect-[16/9]' : 'aspect-[4/5]'
              }`}
            >
              <Image
                src={cat.image}
                alt={cat.name}
                fill
                sizes="(max-width: 1024px) 50vw, 25vw"
                unoptimized={cat.image.startsWith('data:')}
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/5 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4 text-white sm:p-5">
                <div>
                  <h3 className="font-display text-lg font-bold leading-tight sm:text-xl">{cat.name}</h3>
                  {cat.count > 0 && <p className="mt-0.5 text-xs text-white/70">{cat.count} {cat.count === 1 ? 'style' : 'styles'}</p>}
                </div>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-ink transition-transform duration-300 group-hover:rotate-45">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
            </Link>
          ))}
        </Reveal>
      </section>

      <ScrollBand />

      <DropReel products={latest} />

      {/* How it works */}
      <section className="bg-white py-16 lg:py-24">
        <div className="container-x">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">From click to closet</p>
            <h2 className="h-section mt-2">Made for you. Not for a warehouse.</h2>
            <p className="mt-4 text-ink-muted">
              Nothing sits on a shelf. Every HOTBEE piece is printed after you order it, so it reaches you fresh and
              nothing goes to waste.
            </p>
          </Reveal>
          <Reveal stagger className="mt-12 grid gap-4 md:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <div key={title} className="card relative overflow-hidden p-7">
                <span className="absolute -right-2 -top-6 font-display text-[120px] font-extrabold leading-none text-sand">
                  {i + 1}
                </span>
                <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-ink text-honey">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="relative mt-6 font-display text-xl font-bold">{title}</h3>
                <p className="relative mt-2 text-sm leading-relaxed text-ink-muted">{text}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="container-x pt-16 lg:pt-24">
        <Reveal className="relative overflow-hidden rounded-4xl bg-ink px-6 py-14 text-center text-white sm:px-12 sm:py-20">
          <div className="honeycomb absolute inset-0" aria-hidden />
          <div className="absolute left-1/2 top-0 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-honey/15 blur-[100px]" aria-hidden />
          <div className="relative mx-auto max-w-xl">
            <Image src="/logo-256.jpg" alt="" width={72} height={72} className="mx-auto rounded-full ring-4 ring-white/10" />
            <h2 className="mt-6 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
              Join the <span className="text-honey">hive.</span>
            </h2>
            <p className="mt-4 text-white/65">
              Get first dibs on new drops and members-only codes, straight to your WhatsApp. No spam, just heat.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <a href={SITE.whatsappUrl} target="_blank" rel="noreferrer" className="btn btn-honey btn-lg">
                <MessageCircle className="h-4 w-4" /> Join on WhatsApp
              </a>
              <Link href="/products" className="btn btn-lg border border-white/20 text-white hover:border-white">
                Shop now <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
