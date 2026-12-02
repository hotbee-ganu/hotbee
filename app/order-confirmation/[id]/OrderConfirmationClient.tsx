'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import confetti from 'canvas-confetti';
import { Check, Copy, Truck, Printer, ArrowRight, MessageCircle } from 'lucide-react';
import { useStore } from '@/lib/store';
import { SITE } from '@/lib/siteConfig';
import { isTestOrderName } from '@/lib/orderUtils';

export default function OrderConfirmationClient({ orderId }: { orderId: string }) {
  const { getOrder } = useStore();
  const order = getOrder(orderId);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    try {
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.35 }, colors: ['#f5a400', '#ffc23d', '#15130f', '#ffffff'] });
    } catch {}
  }, []);

  if (!order) {
    return (
      <div className="container-x max-w-md py-24 text-center">
        <h1 className="font-display text-2xl font-extrabold">Order {orderId}</h1>
        <p className="mt-2 text-sm text-ink-muted">Track this order with the phone number you used at checkout.</p>
        <Link href={`/track-order?id=${encodeURIComponent(orderId)}`} className="btn btn-primary mt-6">Track this order</Link>
      </div>
    );
  }

  const synced = Boolean(order.qikinkOrderId) && order.status !== 'placed';

  return (
    <div className="container-x max-w-3xl py-12 lg:py-16">
      <div className="text-center">
        <span className="mx-auto flex h-16 w-16 animate-pop-in items-center justify-center rounded-full bg-leaf text-white">
          <Check className="h-8 w-8" strokeWidth={3} />
        </span>
        <p className="eyebrow mt-6">
          {order.paymentStatus === 'paid' ? 'Payment received' : 'Order placed'}
          {synced ? ' · Sent to print' : ''}
        </p>
        <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">Thank you, {order.customerName.split(' ')[0]}!</h1>
        <p className="mx-auto mt-3 max-w-md text-ink-muted">
          We’ll print your order fresh and ship it within 24–48 hours. Keep your order ID handy, you’ll need it (with your phone number) to track it.
        </p>
        <div className="mt-6 inline-flex flex-wrap items-center justify-center gap-3 rounded-2xl bg-white px-5 py-3 ring-1 ring-line">
          <span className="text-sm text-ink-muted">Order ID</span>
          <span className="font-mono text-lg font-bold tracking-wider">{order.id}</span>
          <button
            onClick={() => {
              navigator.clipboard?.writeText(order.id);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1500);
            }}
            className="btn btn-outline btn-sm h-8"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-leaf" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        {isTestOrderName(order.customerName) && (
          <p className="mx-auto mt-4 max-w-md rounded-xl bg-honey-soft px-4 py-2 text-sm text-honey-deep">
            Test order: saved, but not sent for printing.
          </p>
        )}
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <div className="card card-pad">
          <h2 className="flex items-center gap-2 text-sm font-semibold"><Truck className="h-4 w-4 text-honey-deep" /> Delivering to</h2>
          <div className="mt-3 space-y-0.5 text-sm text-ink-muted">
            <p className="font-semibold text-ink">{order.shippingAddress.fullName}</p>
            <p>{order.shippingAddress.street}</p>
            <p>{order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.pincode}</p>
            <p>{order.shippingAddress.phone}</p>
          </div>
          <p className="mt-4 border-t border-line pt-3 text-sm">Estimated delivery: <b>{order.estimatedDelivery}</b></p>
        </div>
        <div className="card card-pad">
          <h2 className="text-sm font-semibold">Payment</h2>
          <p className="mt-3 text-sm text-ink-muted">{order.paymentStatus === 'paid' ? 'Paid online (UPI / card)' : 'Cash on delivery'}</p>
          <span className={`chip mt-2 ${order.paymentStatus === 'paid' ? 'bg-leaf-soft text-leaf' : 'bg-honey-soft text-honey-deep'}`}>
            {order.paymentStatus === 'paid' ? 'Paid' : 'Pay on delivery'}
          </span>
          <p className="mt-4 border-t border-line pt-3 text-sm text-ink-muted">
            Print status: <b className="text-ink">{synced ? 'Sent to the press' : 'Queued for printing'}</b>
          </p>
        </div>
      </div>

      <div className="card card-pad mt-5">
        <h2 className="text-sm font-semibold">Your items</h2>
        <ul className="mt-3 divide-y divide-line">
          {order.items.map((item, i) => (
            <li key={i} className="flex items-center gap-4 py-3">
              <span className="relative h-16 w-[52px] shrink-0 overflow-hidden rounded-lg bg-sand">
                <Image src={item.productImage} alt="" fill sizes="52px" unoptimized={item.productImage?.startsWith('data:')} className="object-cover" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{item.productTitle}</span>
                <span className="text-xs text-ink-muted">Size {item.selectedSize} · {item.selectedColor} · Qty {item.quantity}</span>
              </span>
              <span className="text-sm font-semibold">₹{(item.price * item.quantity).toLocaleString('en-IN')}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1.5 border-t border-line pt-4 text-sm">
          <div className="flex justify-between text-ink-muted"><dt>Subtotal</dt><dd className="text-ink">₹{order.subtotal.toLocaleString('en-IN')}</dd></div>
          {order.discount > 0 && <div className="flex justify-between text-leaf"><dt>Discount</dt><dd>−₹{order.discount.toLocaleString('en-IN')}</dd></div>}
          <div className="flex justify-between text-ink-muted"><dt>Shipping</dt><dd className="text-ink">{order.shippingFee === 0 ? 'Free' : `₹${order.shippingFee}`}</dd></div>
          <div className="flex justify-between pt-2 text-base font-bold"><dt>Total</dt><dd>₹{order.totalAmount.toLocaleString('en-IN')}</dd></div>
        </dl>
      </div>

      <div className="no-print mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Link href={`/track-order?id=${order.id}`} className="btn btn-primary btn-lg">
          Track my order <ArrowRight className="h-4 w-4" />
        </Link>
        <button onClick={() => window.print()} className="btn btn-outline btn-lg">
          <Printer className="h-4 w-4" /> Print receipt
        </button>
        <a href={SITE.whatsappUrl} target="_blank" rel="noreferrer" className="btn btn-ghost btn-lg">
          <MessageCircle className="h-4 w-4" /> Need help?
        </a>
      </div>
    </div>
  );
}
