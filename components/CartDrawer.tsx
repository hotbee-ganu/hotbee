'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { X, Trash2, Plus, Minus, Tag, ArrowRight, ShoppingBag, Check, Truck } from 'lucide-react';
import { useStore } from '@/lib/store';
import { SITE } from '@/lib/siteConfig';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeFromCart,
    applyCoupon,
    removeCoupon,
    appliedCoupon,
    subtotal,
    discountAmount,
    shippingFee,
    finalTotal,
  } = useStore();

  const [couponCode, setCouponCode] = useState('');
  const [feedback, setFeedback] = useState<{ success?: boolean; message?: string }>({});

  useEffect(() => {
    if (!isCartOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setIsCartOpen(false);
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [isCartOpen, setIsCartOpen]);

  if (!isCartOpen) return null;

  const threshold = SITE.freeShippingThreshold;
  const progress = Math.min(100, Math.round((subtotal / threshold) * 100));
  const remaining = threshold - subtotal;
  const itemCount = cart.reduce((a, b) => a + b.quantity, 0);

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    const result = applyCoupon(couponCode);
    setFeedback(result);
    if (result.success) setCouponCode('');
  };

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Shopping bag" data-lenis-prevent>
      <div className="absolute inset-0 animate-fade-in bg-ink/40 backdrop-blur-sm" onClick={() => setIsCartOpen(false)} />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-md animate-slide-in-right flex-col bg-paper shadow-lift">
        <div className="flex h-16 items-center justify-between border-b border-line px-5">
          <h2 className="font-display text-lg font-bold">
            Your bag <span className="text-ink-muted">({itemCount})</span>
          </h2>
          <button onClick={() => setIsCartOpen(false)} className="btn-icon -mr-2" aria-label="Close bag">
            <X className="h-5 w-5" />
          </button>
        </div>

        {cart.length > 0 && (
          <div className="border-b border-line bg-white px-5 py-3.5">
            <p className="flex items-center gap-2 text-xs font-medium">
              <Truck className="h-4 w-4 text-honey-deep" />
              {remaining > 0 ? (
                <span>
                  Add <b>₹{remaining.toLocaleString('en-IN')}</b> more for <b>free shipping</b>
                </span>
              ) : (
                <span className="text-leaf">You’ve unlocked free shipping</span>
              )}
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sand">
              <div className="h-full rounded-full bg-honey transition-all duration-500" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-sand">
                <ShoppingBag className="h-7 w-7 text-ink-muted" />
              </span>
              <div>
                <p className="font-display text-lg font-bold">Your bag is empty</p>
                <p className="mt-1 text-sm text-ink-muted">Find something you’ll wear on repeat.</p>
              </div>
              <Link href="/products" onClick={() => setIsCartOpen(false)} className="btn btn-primary">
                Start shopping <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {cart.map((item) => (
                <li key={`${item.product.id}-${item.selectedColor}-${item.selectedSize}`} className="flex gap-4 py-4">
                  <Link
                    href={`/products/${item.product.id}`}
                    onClick={() => setIsCartOpen(false)}
                    className="relative h-28 w-[88px] shrink-0 overflow-hidden rounded-xl bg-sand"
                  >
                    <Image
                      src={item.product.images[0]}
                      alt={item.product.title}
                      fill
                      sizes="88px"
                      unoptimized={item.product.images[0]?.startsWith('data:')}
                      className="object-cover"
                    />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <p className="line-clamp-2 text-sm font-semibold leading-snug">{item.product.title}</p>
                      <button
                        onClick={() => removeFromCart(item.product.id, item.selectedColor, item.selectedSize)}
                        className="-mr-1 -mt-1 rounded-full p-1.5 text-ink-faint hover:bg-sand hover:text-ember"
                        aria-label={`Remove ${item.product.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">
                      {item.selectedColor} · Size {item.selectedSize}
                    </p>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="flex items-center rounded-full border border-line bg-white">
                        <button
                          onClick={() =>
                            updateQuantity(item.product.id, item.selectedColor, item.selectedSize, item.quantity - 1)
                          }
                          className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-sand"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center text-sm font-semibold tabular-nums">{item.quantity}</span>
                        <button
                          onClick={() =>
                            updateQuantity(item.product.id, item.selectedColor, item.selectedSize, item.quantity + 1)
                          }
                          className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-sand"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-bold">
                        ₹{(item.product.price * item.quantity).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="space-y-4 border-t border-line bg-white px-5 py-5">
            {appliedCoupon ? (
              <div className="flex items-center justify-between rounded-xl bg-leaf-soft px-3.5 py-2.5 text-xs">
                <span className="flex items-center gap-2 font-semibold text-leaf">
                  <Check className="h-4 w-4" /> {appliedCoupon.code} applied
                </span>
                <button onClick={removeCoupon} className="font-semibold text-ink-muted hover:text-ember">
                  Remove
                </button>
              </div>
            ) : (
              <form onSubmit={handleApply} className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
                  <input
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Coupon code"
                    className="input h-10 pl-10 uppercase placeholder:normal-case"
                    aria-label="Coupon code"
                  />
                </div>
                <button type="submit" className="btn btn-outline btn-sm h-10">
                  Apply
                </button>
              </form>
            )}
            {feedback.message && !appliedCoupon && (
              <p className={`text-xs ${feedback.success ? 'text-leaf' : 'text-ember'}`}>{feedback.message}</p>
            )}

            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between text-ink-muted">
                <dt>Subtotal</dt>
                <dd className="text-ink">₹{subtotal.toLocaleString('en-IN')}</dd>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-leaf">
                  <dt>Discount</dt>
                  <dd>−₹{discountAmount.toLocaleString('en-IN')}</dd>
                </div>
              )}
              <div className="flex justify-between text-ink-muted">
                <dt>Shipping</dt>
                <dd className="text-ink">{shippingFee === 0 ? 'Free' : `₹${shippingFee}`}</dd>
              </div>
              <div className="flex justify-between pt-2 text-base font-bold">
                <dt>Total</dt>
                <dd>₹{finalTotal.toLocaleString('en-IN')}</dd>
              </div>
            </dl>

            <Link href="/checkout" onClick={() => setIsCartOpen(false)} className="btn btn-primary btn-lg w-full">
              Checkout securely <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
};
