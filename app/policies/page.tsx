'use client';

import React, { useEffect, useState } from 'react';
import { SITE } from '@/lib/siteConfig';

type Tab = 'shipping' | 'refund' | 'privacy' | 'terms';

const TABS: { id: Tab; label: string }[] = [
  { id: 'shipping', label: 'Shipping' },
  { id: 'refund', label: 'Returns & replacements' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'terms', label: 'Terms' },
];

export default function PoliciesPage() {
  const [tab, setTab] = useState<Tab>('shipping');

  // Footer links use #refund, #privacy... so open the matching tab.
  useEffect(() => {
    const sync = () => {
      const hash = window.location.hash.replace('#', '') as Tab;
      if (TABS.some((t) => t.id === hash)) setTab(hash);
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  const choose = (id: Tab) => {
    setTab(id);
    history.replaceState(null, '', `#${id}`);
  };

  return (
    <div className="container-x max-w-3xl py-12 lg:py-16">
      <p className="eyebrow">Policies</p>
      <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight">The fine print, made simple.</h1>

      <div className="no-scrollbar mt-8 flex gap-2 overflow-x-auto border-b border-line pb-3">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => choose(t.id)}
            aria-pressed={tab === t.id}
            className={`h-9 shrink-0 rounded-full px-4 text-[13px] font-medium ${tab === t.id ? 'bg-ink text-white' : 'border border-line bg-white hover:border-ink'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <article className="prose-sm mt-8 space-y-4 text-[15px] leading-relaxed text-ink-muted [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ink [&_strong]:text-ink">
        {tab === 'shipping' && (
          <>
            <h2>Shipping</h2>
            <p>Every order is printed after you place it and dispatched within <strong>24–48 hours</strong>.</p>
            <p>Delivery usually takes <strong>3–5 business days</strong> across India (metro cities are often faster). You’ll get a tracking number as soon as your parcel ships.</p>
            <p>Shipping is <strong>free on orders above ₹{SITE.freeShippingThreshold}</strong>; below that a flat ₹{SITE.shippingFee} applies.</p>
          </>
        )}
        {tab === 'refund' && (
          <>
            <h2>Returns & replacements</h2>
            <p>Because every piece is made to order, we don’t accept returns for change of mind. But if something isn’t right, we’ll make it right.</p>
            <p>If your item has a <strong>print defect, damage, or the wrong size was sent</strong>, message us within <strong>7 days</strong> of delivery at {SITE.supportEmail} or on WhatsApp with a photo or unboxing video, and we’ll send a free replacement.</p>
            <p>Orders can be cancelled within 2 hours of placing them, before printing starts.</p>
          </>
        )}
        {tab === 'privacy' && (
          <>
            <h2>Privacy</h2>
            <p>We only collect what we need to deliver your order: your name, address, phone number and email.</p>
            <p>We never sell or rent your data. Your details are shared only with our print and delivery partners to fulfil your order. Payments are handled by Razorpay; we never see or store your card details.</p>
          </>
        )}
        {tab === 'terms' && (
          <>
            <h2>Terms of service</h2>
            <p>By placing an order on HOTBEE you agree to these terms. All designs, graphics and brand assets belong to HOTBEE and may not be reproduced without permission.</p>
            <p>Prices include applicable taxes. Product colours may vary slightly from screen to fabric.</p>
          </>
        )}
      </article>
    </div>
  );
}
