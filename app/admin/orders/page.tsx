'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Search, RefreshCw, Loader2, Printer, Phone, ShoppingCart, MessageCircle, Truck, Check } from 'lucide-react';
import { useStore } from '@/lib/store';
import { useAdminGuard } from '@/lib/useAdminGuard';
import { ORDER_STATUS_LABEL } from '@/lib/qikink';
import { Order } from '@/lib/types';
import { isDataUrl } from '@/lib/images';
import { isTestOrderName } from '@/lib/orderUtils';
import { AdminShell, Notice } from '@/components/admin/AdminShell';
import { STATUS_STYLE } from '@/components/admin/StatusBadge';

const STATUSES: Order['status'][] = ['placed', 'qikink_submitted', 'printing', 'shipped', 'delivered', 'cancelled'];

/** Inline "add courier + tracking number" control. Saving marks the order as shipped. */
function TrackingEditor({ order, onSave }: { order: Order; onSave: (o: Order, courier: string, tracking: string) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [courier, setCourier] = useState(order.courierName || '');
  const [tracking, setTracking] = useState(order.trackingNumber || '');
  const [busy, setBusy] = useState(false);

  if (!open) {
    return order.trackingNumber ? (
      <button onClick={() => setOpen(true)} className="flex items-center gap-1.5 text-left font-medium text-ink hover:underline">
        <Truck className="h-3.5 w-3.5" /> {order.courierName || 'Courier'} · {order.trackingNumber}
      </button>
    ) : (
      <button onClick={() => setOpen(true)} className="btn btn-outline btn-sm h-8 w-fit">
        <Truck className="h-3.5 w-3.5" /> Add tracking
      </button>
    );
  }
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!tracking.trim()) return;
        setBusy(true);
        await onSave(order, courier.trim(), tracking.trim());
        setBusy(false);
        setOpen(false);
      }}
      className="flex flex-wrap items-center gap-2"
    >
      <input value={courier} onChange={(e) => setCourier(e.target.value)} placeholder="Courier (e.g. Delhivery)" aria-label="Courier name" className="input h-8 w-40 px-3 text-xs" />
      <input value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="Tracking / AWB no." aria-label="Tracking number" required className="input h-8 w-40 px-3 text-xs" />
      <button type="submit" disabled={busy} className="btn btn-primary btn-sm h-8">
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Save
      </button>
      <button type="button" onClick={() => setOpen(false)} className="text-xs font-medium hover:underline">Cancel</button>
    </form>
  );
}

export default function AdminOrdersPage() {
  const { ready } = useAdminGuard();
  const { orders, updateOrderStatus, refreshOrders } = useStore();
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [filter, setFilter] = useState<Order['status'] | 'all'>('all');
  const [query, setQuery] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter !== 'all' && o.status !== filter) return false;
      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.includes(q) ||
        (o.qikinkOrderId || '').toLowerCase().includes(q)
      );
    });
  }, [orders, filter, query]);

  useEffect(() => {
    if (!ready) return;
    refreshOrders().then((r) => {
      setLoadError(r.ok ? '' : r.message || 'Could not load orders.');
      setLoadingOrders(false);
    });
  }, [ready, refreshOrders]);

  const changeStatus = async (id: string, status: Order['status']) => {
    setSaveError('');
    const r = await updateOrderStatus(id, status);
    if (!r.saved) setSaveError(`Order #${id}: status changed on this screen but not saved. ${r.message || ''}`);
  };

  const saveTracking = async (o: Order, courierName: string, trackingNumber: string) => {
    setSaveError('');
    const status = o.status === 'delivered' ? 'delivered' : 'shipped';
    const r = await updateOrderStatus(o.id, status, trackingNumber, courierName);
    if (!r.saved) setSaveError(`Order #${o.id}: tracking not saved. ${r.message || ''}`);
  };

  const countFor = (s: Order['status'] | 'all') => (s === 'all' ? orders.length : orders.filter((o) => o.status === s).length);

  const runSync = async () => {
    setSyncing(true);
    setSyncMessage('');
    try {
      const res = await fetch('/api/orders/sync', { method: 'POST' });
      const data = await res.json();
      setSyncMessage(data?.message || data?.error || 'Sync completed.');
      await refreshOrders();
    } catch {
      setSyncMessage('Network error during sync.');
    } finally {
      setSyncing(false);
    }
  };

  const whatsappLink = (o: Order) => {
    const digits = o.customerPhone.replace(/\D/g, '').slice(-10);
    const text = `Hi ${o.customerName.split(' ')[0]}, this is HOTBEE about your order #${o.id}.`;
    return `https://wa.me/91${digits}?text=${encodeURIComponent(text)}`;
  };

  return (
    <AdminShell
      title="Orders"
      subtitle="Update a status from the dropdown. Orders with a Qikink ID were sent to print automatically."
      actions={
        <button onClick={runSync} disabled={syncing} className="btn btn-primary btn-sm">
          {syncing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
          {syncing ? 'Syncing…' : 'Sync from Qikink'}
        </button>
      }
    >
      {syncMessage && <div className="mb-5"><Notice tone="info" onClose={() => setSyncMessage('')}>{syncMessage}</Notice></div>}
      {loadError && <div className="mb-5"><Notice tone="error" onClose={() => setLoadError('')}>{loadError} Showing only orders placed from this browser.</Notice></div>}
      {saveError && <div className="mb-5"><Notice tone="error" onClose={() => setSaveError('')}>{saveError}</Notice></div>}

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
          {(['all', ...STATUSES] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              aria-pressed={filter === s}
              className={`flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-[13px] font-medium ${
                filter === s ? 'bg-ink text-white' : 'border border-line bg-white hover:border-ink'
              }`}
            >
              {s === 'all' ? 'All' : ORDER_STATUS_LABEL[s]}
              <span className={`rounded-full px-1.5 text-[11px] ${filter === s ? 'bg-white/15' : 'bg-sand'}`}>{countFor(s)}</span>
            </button>
          ))}
        </div>
        <div className="relative lg:w-72">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Order ID, name or phone"
            aria-label="Search orders"
            className="input h-10 rounded-full pl-10"
          />
        </div>
      </div>

      {loadingOrders && orders.length === 0 ? (
        <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="skeleton h-28" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="card flex flex-col items-center p-12 text-center">
          <ShoppingCart className="h-10 w-10 text-ink-faint" />
          <p className="mt-3 font-semibold">{orders.length ? 'No orders match' : 'No orders yet'}</p>
          <p className="mt-1 text-sm text-ink-muted">{orders.length ? 'Try a different filter or search.' : 'New orders appear here as soon as customers check out.'}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((o) => (
            <article key={o.id} className="card p-4 sm:p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <div className="flex -space-x-3">
                    {o.items.slice(0, 3).map((it, i) => (
                      <span key={i} className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-sand ring-2 ring-white">
                        <Image src={it.productImage} alt="" fill sizes="44px" unoptimized={isDataUrl(it.productImage || '')} className="object-cover" />
                      </span>
                    ))}
                  </div>
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-x-2 text-sm">
                      <span className="font-semibold">#{o.id}</span>
                      <span className="text-ink-muted">
                        {new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    </p>
                    <p className="flex items-center gap-2 truncate text-sm font-medium">
                      {o.customerName}
                      {isTestOrderName(o.customerName) && <span className="chip bg-sand text-ink-muted">Test</span>}
                    </p>
                    <p className="truncate text-xs text-ink-muted">
                      {o.items.map((i) => `${i.productTitle} (${i.selectedSize}) ×${i.quantity}`).join(', ')}
                    </p>
                    <p className="truncate text-xs text-ink-muted">
                      {o.shippingAddress.city}, {o.shippingAddress.state} {o.shippingAddress.pincode}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap">
                  <div className="mr-2 text-left lg:text-right">
                    <p className="font-display text-lg font-extrabold">₹{o.totalAmount.toLocaleString('en-IN')}</p>
                    <p className={`text-xs font-semibold ${o.paymentStatus === 'paid' ? 'text-leaf' : 'text-honey-deep'}`}>
                      {o.paymentStatus === 'paid' ? 'Paid online' : 'Cash on delivery'}
                    </p>
                  </div>
                  <label className="sr-only" htmlFor={`st-${o.id}`}>Status for {o.id}</label>
                  <select
                    id={`st-${o.id}`}
                    value={o.status}
                    onChange={(e) => changeStatus(o.id, e.target.value as Order['status'])}
                    className={`h-9 cursor-pointer rounded-full border-0 px-4 text-xs font-semibold ring-1 ring-line ${STATUS_STYLE[o.status]}`}
                  >
                    {STATUSES.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABEL[s]}</option>)}
                  </select>
                  <a href={whatsappLink(o)} target="_blank" rel="noreferrer" className="btn-icon h-9 w-9 border border-line text-leaf" title="WhatsApp customer" aria-label={`WhatsApp ${o.customerName}`}>
                    <MessageCircle className="h-4 w-4" />
                  </a>
                  <a href={`tel:${o.customerPhone}`} className="btn-icon h-9 w-9 border border-line" title="Call customer" aria-label={`Call ${o.customerName}`}>
                    <Phone className="h-4 w-4" />
                  </a>
                  <Link href={`/order-confirmation/${o.id}`} className="btn-icon h-9 w-9 border border-line" title="Receipt" aria-label={`Receipt for ${o.id}`}>
                    <Printer className="h-4 w-4" />
                  </Link>
                </div>
              </div>
              {o.paymentMethod.includes('ON HOLD') && (
                <p className="mt-3 rounded-xl bg-ember-soft px-3 py-2 text-xs font-medium text-ember">
                  ⚠ Not sent for printing: {o.paymentMethod.split('ON HOLD:')[1]?.trim()}
                </p>
              )}
              <div className="mt-3 flex flex-col gap-2 border-t border-line pt-3 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
                <p>
                  Qikink:{' '}
                  {o.qikinkOrderId ? (
                    <b className="font-mono text-ink">{o.qikinkOrderId}</b>
                  ) : isTestOrderName(o.customerName) ? (
                    <span>test order, not sent</span>
                  ) : (
                    <span className="text-honey-deep" title={o.qikinkSyncMessage}>
                      not sent{o.qikinkSyncMessage ? ` (${o.qikinkSyncMessage})` : ''}. Place it on board.qikink.com if needed
                    </span>
                  )}
                </p>
                <TrackingEditor order={o} onSave={saveTracking} />
              </div>
            </article>
          ))}
        </div>
      )}
    </AdminShell>
  );
}
