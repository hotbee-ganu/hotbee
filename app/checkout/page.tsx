'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ShieldCheck, Lock, ShoppingBag, AlertCircle, Loader2, Smartphone, Banknote, Check } from 'lucide-react';
import { useStore, PlaceOrderResult } from '@/lib/store';
import { triggerRazorpayPayment } from '@/lib/razorpay';

const STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
  'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
];

function Field({
  label, className = '', ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <div className={className}>
      <label htmlFor={props.id} className="label">{label}</label>
      <input {...props} className="input" />
    </div>
  );
}

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, subtotal, discountAmount, shippingFee, finalTotal, placeOrder, appliedCoupon } = useStore();

  const [address, setAddress] = useState({
    fullName: '', phone: '', email: '', street: '', city: '', state: '', pincode: '', landmark: '',
  });
  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'cod'>('razorpay');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const itemCount = cart.reduce((a, b) => a + b.quantity, 0);

  const set = (key: keyof typeof address) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setAddress((a) => ({ ...a, [key]: e.target.value }));

  if (cart.length === 0) {
    return (
      <div className="container-x py-24 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-sand">
          <ShoppingBag className="h-7 w-7 text-ink-muted" />
        </span>
        <h1 className="mt-4 font-display text-3xl font-extrabold">Your bag is empty</h1>
        <p className="mt-2 text-ink-muted">Add something you love, then come back here.</p>
        <Link href="/products" className="btn btn-primary mt-6">Shop the collection</Link>
      </div>
    );
  }

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const phoneDigits = address.phone.replace(/\D/g, '').slice(-10);
    if (phoneDigits.length !== 10) return setErrorMsg('Please enter a valid 10-digit mobile number.');
    if (!/^\d{6}$/.test(address.pincode.trim())) return setErrorMsg('Please enter a valid 6-digit pincode.');
    if (!address.state) return setErrorMsg('Please choose your state.');

    setIsProcessing(true);

    const orderItems = cart.map((item) => ({
      productId: item.product.id,
      productTitle: item.product.title,
      productImage: item.product.images[0],
      selectedColor: item.selectedColor,
      selectedSize: item.selectedSize,
      quantity: item.quantity,
      price: item.product.price,
    }));

    const baseDraft = {
      customerName: address.fullName.trim(),
      customerEmail: address.email.trim(),
      customerPhone: address.phone.trim(),
      shippingAddress: address,
      items: orderItems,
      subtotal,
      discount: discountAmount,
      shippingFee,
      totalAmount: finalTotal,
      estimatedDelivery: '3 to 5 Days',
      status: 'placed' as const,
    };

    const finish = (result: PlaceOrderResult, paidWith?: string) => {
      if (result.ok) {
        router.push(`/order-confirmation/${result.order.id}`);
        return;
      }
      setIsProcessing(false);
      setErrorMsg(
        paidWith
          ? `${result.error} Your payment reference is ${paidWith}. Please WhatsApp us this reference and we will sort it out right away.`
          : result.error
      );
    };

    if (paymentMethod === 'razorpay') {
      await triggerRazorpayPayment(
        {
          items: cart.map((i) => ({
            productId: i.product.id,
            quantity: i.quantity,
            selectedSize: i.selectedSize,
            selectedColor: i.selectedColor,
          })),
          couponCode: appliedCoupon?.code,
          customerName: address.fullName,
          customerEmail: address.email,
          customerPhone: address.phone,
          description: `HOTBEE order (${itemCount} item${itemCount === 1 ? '' : 's'})`,
        },
        async (payment) => {
          // The server re-checks the signature and the amount before anything is printed.
          const result = await placeOrder(
            { ...baseDraft, paymentMethod: 'Online', paymentStatus: 'paid', razorpayPaymentId: payment.paymentId },
            {
              razorpayOrderId: payment.razorpayOrderId,
              razorpayPaymentId: payment.paymentId,
              razorpaySignature: payment.signature,
            }
          );
          finish(result, payment.paymentId);
        },
        (error) => {
          setIsProcessing(false);
          setErrorMsg(error || 'Payment was cancelled. You have not been charged.');
        }
      );
    } else {
      const result = await placeOrder({ ...baseDraft, paymentMethod: 'Cash on Delivery', paymentStatus: 'pending' });
      finish(result);
    }
  };

  return (
    <div className="container-x py-10 lg:py-14">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">Checkout</h1>
        <p className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
          <Lock className="h-3.5 w-3.5" /> Secure, encrypted checkout
        </p>
      </div>

      <form onSubmit={handlePlaceOrder} className="mt-8 grid gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="space-y-6 lg:col-span-7">
          <section className="card card-pad">
            <h2 className="flex items-center gap-3 font-display text-lg font-bold">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-xs text-white">1</span>
              Contact
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field id="c-name" label="Full name" required autoComplete="name" placeholder="Rahul Sharma" value={address.fullName} onChange={set('fullName')} />
              <Field id="c-phone" label="Mobile number" required type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" value={address.phone} onChange={set('phone')} />
              <Field id="c-email" label="Email (for your receipt)" required type="email" autoComplete="email" placeholder="you@example.com" value={address.email} onChange={set('email')} className="sm:col-span-2" />
            </div>
          </section>

          <section className="card card-pad">
            <h2 className="flex items-center gap-3 font-display text-lg font-bold">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-xs text-white">2</span>
              Delivery address
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-6">
              <Field id="c-street" label="House no., building, street" required autoComplete="street-address" value={address.street} onChange={set('street')} className="sm:col-span-6" />
              <Field id="c-landmark" label="Landmark (optional)" value={address.landmark} onChange={set('landmark')} className="sm:col-span-6" />
              <Field id="c-pin" label="Pincode" required inputMode="numeric" maxLength={6} autoComplete="postal-code" placeholder="560038" value={address.pincode} onChange={set('pincode')} className="sm:col-span-2" />
              <Field id="c-city" label="City" required autoComplete="address-level2" value={address.city} onChange={set('city')} className="sm:col-span-2" />
              <div className="sm:col-span-2">
                <label htmlFor="c-state" className="label">State</label>
                <select id="c-state" required value={address.state} onChange={set('state')} className="input">
                  <option value="" disabled>Choose…</option>
                  {STATES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <section className="card card-pad">
            <h2 className="flex items-center gap-3 font-display text-lg font-bold">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-xs text-white">3</span>
              Payment
            </h2>
            <div className="mt-5 grid gap-3">
              {[
                { id: 'razorpay' as const, icon: Smartphone, title: 'UPI, cards & netbanking', text: 'GPay, PhonePe, Paytm, all major cards. Powered by Razorpay.', tag: 'Fastest' },
                { id: 'cod' as const, icon: Banknote, title: 'Cash on delivery', text: 'Pay in cash when your order arrives.' },
              ].map((opt) => {
                const selected = paymentMethod === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`flex cursor-pointer items-center gap-4 rounded-2xl border p-4 transition-all ${
                      selected ? 'border-ink bg-white ring-4 ring-honey/15' : 'border-line bg-white hover:border-ink-faint'
                    }`}
                  >
                    <input type="radio" name="payment" checked={selected} onChange={() => setPaymentMethod(opt.id)} className="sr-only" />
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${selected ? 'border-ink bg-ink' : 'border-line-strong'}`}>
                      {selected && <Check className="h-3 w-3 text-white" />}
                    </span>
                    <opt.icon className="h-5 w-5 shrink-0 text-ink-muted" />
                    <span className="flex-1">
                      <span className="block text-sm font-semibold">{opt.title}</span>
                      <span className="block text-xs text-ink-muted">{opt.text}</span>
                    </span>
                    {opt.tag && <span className="chip bg-honey-soft text-honey-deep">{opt.tag}</span>}
                  </label>
                );
              })}
            </div>
          </section>
        </div>

        <aside className="lg:col-span-5">
          <div className="card card-pad lg:sticky lg:top-24">
            <h2 className="font-display text-lg font-bold">Order summary <span className="text-ink-muted">({itemCount})</span></h2>
            <ul className="mt-4 max-h-72 space-y-4 overflow-y-auto pr-1">
              {cart.map((item) => (
                <li key={`${item.product.id}-${item.selectedColor}-${item.selectedSize}`} className="flex items-center gap-3">
                  <span className="relative h-16 w-[52px] shrink-0 overflow-hidden rounded-lg bg-sand">
                    <Image src={item.product.images[0]} alt="" fill sizes="52px" unoptimized={item.product.images[0]?.startsWith('data:')} className="object-cover" />
                    <span className="absolute -right-0 -top-0 flex h-5 min-w-5 items-center justify-center rounded-bl-lg bg-ink px-1 text-[10px] font-bold text-white">
                      {item.quantity}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{item.product.title}</span>
                    <span className="text-xs text-ink-muted">{item.selectedColor} · {item.selectedSize}</span>
                  </span>
                  <span className="text-sm font-semibold">₹{(item.product.price * item.quantity).toLocaleString('en-IN')}</span>
                </li>
              ))}
            </ul>

            <dl className="mt-5 space-y-2 border-t border-line pt-5 text-sm">
              <div className="flex justify-between text-ink-muted"><dt>Subtotal</dt><dd className="text-ink">₹{subtotal.toLocaleString('en-IN')}</dd></div>
              {appliedCoupon && (
                <div className="flex justify-between text-leaf"><dt>Coupon {appliedCoupon.code}</dt><dd>−₹{discountAmount.toLocaleString('en-IN')}</dd></div>
              )}
              <div className="flex justify-between text-ink-muted"><dt>Shipping</dt><dd className="text-ink">{shippingFee === 0 ? 'Free' : `₹${shippingFee}`}</dd></div>
              <div className="flex items-baseline justify-between border-t border-line pt-3">
                <dt className="font-semibold">Total</dt>
                <dd className="font-display text-2xl font-extrabold">₹{finalTotal.toLocaleString('en-IN')}</dd>
              </div>
            </dl>

            {errorMsg && (
              <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-ember-soft p-3 text-sm text-ember">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {errorMsg}
              </p>
            )}

            <button type="submit" disabled={isProcessing} className="btn btn-primary btn-lg mt-5 w-full">
              {isProcessing ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Processing…</>
              ) : paymentMethod === 'cod' ? (
                'Place order'
              ) : (
                <>Pay ₹{finalTotal.toLocaleString('en-IN')}</>
              )}
            </button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-ink-muted">
              <ShieldCheck className="h-3.5 w-3.5" /> Payments verified by Razorpay
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
