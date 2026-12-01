'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { Search, Check, PackageSearch, Loader2 } from 'lucide-react';
import { useStore } from '@/lib/store';
import { generateQikinkTimeline, ORDER_STATUS_LABEL } from '@/lib/qikink';
import { Order } from '@/lib/types';

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const initialId = searchParams.get('id') || '';

  const { getOrder } = useStore();
  const [orderId, setOrderId] = useState(initialId);
  const [phone, setPhone] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [searched, setSearched] = useState(false);
  const [busy, setBusy] = useState(false);

  // Orders placed on this device can be shown straight away.
  useEffect(() => {
    if (initialId) {
      const local = getOrder(initialId);
      if (local) {
        setOrder(local);
        setSearched(true);
      }
    }
  }, [initialId, getOrder]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = orderId.trim();
    if (!id) return;
    setBusy(true);
    const local = getOrder(id);
    if (local) {
      setOrder(local);
    } else {
      try {
        const res = await fetch(`/api/orders?id=${encodeURIComponent(id)}&phone=${encodeURIComponent(phone)}`, { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        setOrder(res.ok && data?.order ? (data.order as Order) : null);
      } catch {
        setOrder(null);
      }
    }
    setSearched(true);
    setBusy(false);
  };

  const steps = order ? generateQikinkTimeline(order) : [];

  return (
    <div className="container-x max-w-3xl py-12 lg:py-16">
      <div className="text-center">
        <p className="eyebrow">Order tracking</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">Where’s my order?</h1>
        <p className="mx-auto mt-3 max-w-md text-ink-muted">
          Enter your order ID (like HB-12345) and the mobile number you ordered with.
        </p>
      </div>

      <form onSubmit={handleSearch} className="mx-auto mt-8 grid max-w-xl gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
          <input
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            placeholder="Order ID, e.g. HB-12345"
            aria-label="Order ID"
            required
            className="input h-12 rounded-full pl-11 uppercase placeholder:normal-case"
          />
        </div>
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Mobile number"
          aria-label="Mobile number used for the order"
          type="tel"
          inputMode="tel"
          className="input h-12 rounded-full px-5"
        />
        <button type="submit" disabled={busy} className="btn btn-primary btn-lg">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Track'}
        </button>
      </form>

      {searched && !order && (
        <div className="card card-pad mx-auto mt-10 max-w-md text-center">
          <PackageSearch className="mx-auto h-10 w-10 text-ink-faint" />
          <h2 className="mt-3 font-display text-lg font-bold">We couldn’t find that order</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Check the order ID in your confirmation and use the same mobile number you ordered with, or message us on WhatsApp and we’ll look it up.
          </p>
        </div>
      )}

      {order && (
        <div className="mt-10 animate-fade-up space-y-5">
          <div className="card card-pad flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs text-ink-muted">Order</p>
              <p className="font-display text-xl font-extrabold">#{order.id}</p>
              <p className="mt-1 text-sm text-ink-muted">{order.customerName}</p>
            </div>
            <div className="text-right">
              <span className="chip bg-honey-soft text-honey-deep">{ORDER_STATUS_LABEL[order.status]}</span>
              <p className="mt-2 text-sm text-ink-muted">
                Estimated delivery: <b className="text-ink">{order.estimatedDelivery}</b>
              </p>
            </div>
          </div>

          <div className="card card-pad">
            <ol className="relative space-y-7 pl-10">
              <span className="absolute bottom-3 left-[15px] top-3 w-px bg-line" aria-hidden />
              {steps.map((step, i) => (
                <li key={step.status} className="relative">
                  <span
                    className={`absolute -left-10 flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                      step.completed ? 'bg-ink text-honey' : 'border border-line bg-white text-ink-faint'
                    } ${step.current ? 'ring-4 ring-honey/25' : ''}`}
                  >
                    {step.completed ? <Check className="h-4 w-4" /> : i + 1}
                  </span>
                  <p className={`text-sm font-semibold ${step.completed ? '' : 'text-ink-faint'}`}>{step.label}</p>
                  {step.date && <p className="mt-0.5 text-xs text-ink-muted">{step.date}</p>}
                </li>
              ))}
            </ol>
          </div>

          <div className="card card-pad">
            <h2 className="text-sm font-semibold">In this package</h2>
            <ul className="mt-3 divide-y divide-line">
              {order.items.map((item, i) => (
                <li key={i} className="flex items-center gap-3 py-3">
                  <span className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-sand">
                    <Image src={item.productImage} alt="" fill sizes="44px" unoptimized={item.productImage?.startsWith('data:')} className="object-cover" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{item.productTitle}</span>
                    <span className="text-xs text-ink-muted">Qty {item.quantity} · {item.selectedSize} · {item.selectedColor}</span>
                  </span>
                  <span className="text-sm font-semibold">₹{(item.price * item.quantity).toLocaleString('en-IN')}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="container-x min-h-[60vh]" />}>
      <TrackOrderContent />
    </Suspense>
  );
}
