import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Leaf, Shirt, Flame, ArrowRight } from 'lucide-react';

export const metadata = { title: 'Our story' };

const PILLARS = [
  { icon: Leaf, title: 'Zero deadstock', text: 'Every piece is printed only after it’s ordered. Nothing piles up in a warehouse, nothing goes to landfill.' },
  { icon: Shirt, title: 'Heavyweight by default', text: '240 GSM combed cotton tees and 380 GSM fleece hoodies that feel substantial and keep their shape.' },
  { icon: Flame, title: 'Loud, on purpose', text: 'Graphics with heat. Sharp DTF prints built to survive 30+ washes without cracking or fading.' },
];

export default function AboutPage() {
  return (
    <div>
      <section className="relative overflow-hidden bg-ink text-white">
        <div className="honeycomb absolute inset-0" aria-hidden />
        <div className="container-x relative grid items-center gap-10 py-20 lg:grid-cols-2 lg:py-28">
          <div>
            <p className="eyebrow text-honey">Our story</p>
            <h1 className="mt-3 font-display text-5xl font-extrabold leading-[0.95] tracking-tight sm:text-7xl">
              Be as <span className="text-honey">bee.</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-white/70">
              Bees don’t waste. They build with purpose and they move with energy. HOTBEE started with the same idea:
              streetwear that hits hard, made only when someone actually wants it.
            </p>
          </div>
          <div className="flex justify-center lg:justify-end">
            <Image src="/logo.jpeg" alt="HOTBEE mascot" width={420} height={420} className="rounded-[2rem] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)]" priority />
          </div>
        </div>
      </section>

      <section className="container-x py-16 lg:py-24">
        <div className="grid gap-4 md:grid-cols-3">
          {PILLARS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card p-7">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-honey-soft text-honey-deep">
                <Icon className="h-5 w-5" />
              </span>
              <h2 className="mt-5 font-display text-xl font-bold">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{text}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 text-center">
          <h2 className="h-section">Ready to wear the heat?</h2>
          <Link href="/products" className="btn btn-primary btn-lg mt-6">
            Shop the collection <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
