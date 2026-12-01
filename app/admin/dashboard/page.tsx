'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Plus, ShoppingCart, Package, IndianRupee, Printer, RefreshCw, Loader2, ExternalLink, ArrowRight, ImagePlus, AlertTriangle, Store,
} from 'lucide-react';
import { useStore } from '@/lib/store';
import { useAdminGuard } from '@/lib/useAdminGuard';
import { useIntegrationStatus } from '@/lib/useIntegrationStatus';
import { ORDER_STATUS_LABEL } from '@/lib/qikink';
import { backImageOf, isDataUrl } from '@/lib/images';
import { AdminShell, Notice } from '@/components/admin/AdminShell';
import { StatusBadge } from '@/components/admin/StatusBadge';

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

export default function AdminDashboardPage() {
  const { ready } = useAdminGuard();
  const { orders, products, refreshOrders } = useStore();
  useEffect(() => {
    if (ready) void refreshOrders();
  }, [ready, refreshOrders]);
  const { status, loading: statusLoading, allLive } = useIntegrationStatus(ready);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');

  const m = useMemo(() => {
    const revenue = orders.reduce((s, o) => s + (o.paymentStatus === 'paid' ? o.totalAmount : 0), 0);
    const toProcess = orders.filter((o) => ['placed', 'qikink_submitted', 'printing'].includes(o.status)).length;
    const live = products.filter((p) => p.inStock).length;
    const noBack = products.filter((p) => !backImageOf(p));
    const noSku = products.filter((p) => !p.qikink_id);
    return { revenue, toProcess, live, noBack, noSku };
  }, [orders, products]);

  const runSync = async () => {
    setSyncing(true);
    setSyncMessage('');
    try {
      const res = await fetch('/api/orders/sync', { method: 'POST' });
      const data = await res.json();
      setSyncMessage(data?.message || data?.error || 'Sync finished.');
      await refreshOrders();
    } catch {
      setSyncMessage('Network error during sync.');
    } finally {
      setSyncing(false);
    }
  };

  const recent = orders.slice(0, 6);

  return (
    <AdminShell
      title={`${greeting()} 👋`}
      subtitle="Here’s what’s happening in your store."
      actions={
        <Link href="/" target="_blank" className="btn btn-outline btn-sm">
          <Store className="h-3.5 w-3.5" /> View store
        </Link>
      }
    >
      {/* Quick actions */}
      <div className="grid gap-4 md:grid-cols-3">
        <Link href="/admin/products/new" className="group relative overflow-hidden rounded-2xl bg-ink p-6 text-white md:col-span-2">
          <div className="honeycomb absolute inset-0" aria-hidden />
          <div className="relative flex h-full flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-honey text-ink">
                <Plus className="h-5 w-5" />
              </span>
              <h2 className="mt-4 font-display text-2xl font-extrabold">Add a new product</h2>
              <p className="mt-1 max-w-md text-sm text-white/60">Drop the front, back and side photos, set a price, publish. About a minute.</p>
            </div>
            <span className="btn btn-honey shrink-0 transition-transform group-hover:translate-x-1">
              Start <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </Link>
        <Link href="/admin/orders" className="card card-pad group flex flex-col justify-between transition-shadow hover:shadow-lift">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-honey-soft text-honey-deep">
            <ShoppingCart className="h-5 w-5" />
          </span>
          <div className="mt-4">
            <p className="font-display text-3xl font-extrabold">{m.toProcess}</p>
            <p className="text-sm text-ink-muted">orders in progress</p>
          </div>
          <span className="mt-3 flex items-center gap-1 text-sm font-semibold">
            Manage orders <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </span>
        </Link>
      </div>

      {/* Stats */}
      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Revenue (paid)', value: `₹${m.revenue.toLocaleString('en-IN')}`, icon: IndianRupee },
          { label: 'Total orders', value: orders.length, icon: ShoppingCart },
          { label: 'Live products', value: m.live, icon: Package },
          { label: 'Delivered', value: orders.filter((o) => o.status === 'delivered').length, icon: Printer },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="card card-pad">
            <div className="flex items-center justify-between text-ink-muted">
              <span className="text-xs font-medium">{label}</span>
              <Icon className="h-4 w-4" />
            </div>
            <p className="mt-2 font-display text-2xl font-extrabold">{value}</p>
          </div>
        ))}
      </div>

      {/* To-dos */}
      {(m.noBack.length > 0 || m.noSku.length > 0 || (!statusLoading && !allLive)) && (
        <section className="card card-pad mt-4">
          <h2 className="font-display text-lg font-bold">Needs your attention</h2>
          <ul className="mt-3 divide-y divide-line text-sm">
            {m.noBack.length > 0 && (
              <li className="flex items-center gap-3 py-3">
                <ImagePlus className="h-4 w-4 shrink-0 text-honey-deep" />
                <span className="flex-1">{m.noBack.length} product{m.noBack.length === 1 ? ' has' : 's have'} no back photo</span>
                <div className="hidden -space-x-2 sm:flex">
                  {m.noBack.slice(0, 4).map((p) => (
                    <span key={p.id} className="relative h-8 w-8 overflow-hidden rounded-full bg-sand ring-2 ring-white">
                      <Image src={p.images[0]} alt="" fill sizes="32px" unoptimized={isDataUrl(p.images[0] || '')} className="object-cover" />
                    </span>
                  ))}
                </div>
                <Link href="/admin/products" className="btn btn-outline btn-sm">Fix</Link>
              </li>
            )}
            {m.noSku.length > 0 && (
              <li className="flex items-center gap-3 py-3">
                <AlertTriangle className="h-4 w-4 shrink-0 text-ember" />
                <span className="flex-1">{m.noSku.length} product{m.noSku.length === 1 ? ' is' : 's are'} missing a Qikink SKU, so orders won’t print automatically</span>
                <Link href="/admin/products" className="btn btn-outline btn-sm">Fix</Link>
              </li>
            )}
            {!statusLoading && !allLive && (
              <li className="flex items-center gap-3 py-3">
                <AlertTriangle className="h-4 w-4 shrink-0 text-honey-deep" />
                <span className="flex-1">Some connections are in test mode or offline (Supabase, Qikink or Razorpay)</span>
                <Link href="/admin/settings" className="btn btn-outline btn-sm">Check</Link>
              </li>
            )}
          </ul>
        </section>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {/* Recent orders */}
        <section className="card lg:col-span-2">
          <div className="flex items-center justify-between p-5 pb-3">
            <h2 className="font-display text-lg font-bold">Recent orders</h2>
            <Link href="/admin/orders" className="text-sm font-semibold hover:underline">View all</Link>
          </div>
          {recent.length === 0 ? (
            <p className="px-5 pb-8 pt-4 text-center text-sm text-ink-muted">No orders yet. Share your store link to get the first one!</p>
          ) : (
            <ul className="divide-y divide-line">
              {recent.map((o) => (
                <li key={o.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="relative h-11 w-9 shrink-0 overflow-hidden rounded-lg bg-sand">
                    {o.items[0]?.productImage && (
                      <Image src={o.items[0].productImage} alt="" fill sizes="36px" unoptimized={isDataUrl(o.items[0].productImage)} className="object-cover" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{o.customerName}</span>
                    <span className="text-xs text-ink-muted">#{o.id} · {o.items.length} item{o.items.length === 1 ? '' : 's'}</span>
                  </span>
                  <StatusBadge status={o.status} />
                  <span className="w-20 text-right text-sm font-semibold">₹{o.totalAmount.toLocaleString('en-IN')}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Qikink */}
        <section className="card card-pad">
          <h2 className="font-display text-lg font-bold">Printing (Qikink)</h2>
          <p className="mt-2 text-sm text-ink-muted">{status.qikink.message}</p>
          <p className="mt-2 text-sm text-ink-muted">Keep ₹2,000+ in your Qikink wallet so orders print without delay.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={runSync} disabled={syncing} className="btn btn-primary btn-sm">
              {syncing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              {syncing ? 'Syncing…' : 'Sync order statuses'}
            </button>
            <a href="https://board.qikink.com" target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
              Qikink <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
          {syncMessage && <div className="mt-3"><Notice tone="info">{syncMessage}</Notice></div>}
          <p className="mt-4 text-xs text-ink-muted">Statuses: {Object.values(ORDER_STATUS_LABEL).join(' → ')}</p>
        </section>
      </div>
    </AdminShell>
  );
}
