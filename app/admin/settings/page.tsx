'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Database, Printer, CreditCard, Mail, RefreshCw, Loader2, Send, ExternalLink, Check } from 'lucide-react';
import { useAdminGuard } from '@/lib/useAdminGuard';
import { ServiceStatus, useIntegrationStatus } from '@/lib/useIntegrationStatus';
import { AdminShell, Notice } from '@/components/admin/AdminShell';

function ServiceCard({ name, hint, icon: Icon, service, loading }: {
  name: string; hint: string; icon: React.ElementType; service: ServiceStatus; loading: boolean;
}) {
  const test = service.mode === 'sandbox' || service.mode === 'test';
  const tone = loading ? 'bg-sand text-ink-muted' : !service.connected ? 'bg-ember-soft text-ember' : test ? 'bg-honey-soft text-honey-deep' : 'bg-leaf-soft text-leaf';
  const label = loading ? 'Checking…' : !service.connected ? 'Not connected' : test ? `${service.mode} mode` : 'Live';
  return (
    <div className="card card-pad">
      <div className="flex items-center justify-between">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-sand"><Icon className="h-[18px] w-[18px]" /></span>
        <span className={`chip capitalize ${tone}`}>{loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />} {label}</span>
      </div>
      <p className="mt-4 font-semibold">{name}</p>
      <p className="text-xs text-ink-muted">{hint}</p>
      {!loading && <p className="mt-3 border-t border-line pt-3 text-xs leading-relaxed text-ink-muted">{service.message}</p>}
    </div>
  );
}

const ENV_VARS: [string, string, 'secret' | 'public' | 'config'][] = [
  ['ADMIN_PIN', 'PIN for this admin panel', 'secret'],
  ['ADMIN_SESSION_SECRET', 'Signs admin login sessions', 'secret'],
  ['NEXT_PUBLIC_SUPABASE_URL', 'Supabase project URL', 'public'],
  ['NEXT_PUBLIC_SUPABASE_ANON_KEY', 'Supabase public key', 'public'],
  ['SUPABASE_SERVICE_ROLE_KEY', 'Server key for products, photos & orders', 'secret'],
  ['QIKINK_API_KEY', 'Qikink client ID', 'secret'],
  ['QIKINK_API_SECRET', 'Qikink client secret', 'secret'],
  ['QIKINK_BASE_URL', 'https://api.qikink.com/api for live', 'config'],
  ['RAZORPAY_KEY_ID', 'rzp_live_… or rzp_test_…', 'public'],
  ['RAZORPAY_SECRET', 'Verifies payments', 'secret'],
  ['RESEND_API_KEY', 'Order confirmation emails', 'secret'],
];

export default function AdminSettingsPage() {
  const { ready } = useAdminGuard();
  const { status, loading, error, refresh } = useIntegrationStatus(ready);

  const [qikink, setQikink] = useState<{ count: number; orders: any[] } | null>(null);
  const [qkLoading, setQkLoading] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [qkMsg, setQkMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const loadQikink = useCallback(async () => {
    setQkLoading(true);
    try {
      const res = await fetch('/api/admin/qikink-test');
      if (res.ok) setQikink(await res.json());
    } catch {} finally {
      setQkLoading(false);
    }
  }, []);

  useEffect(() => {
    if (ready) void loadQikink();
  }, [ready, loadQikink]);

  const placeTest = async () => {
    setPlacing(true);
    setQkMsg(null);
    try {
      const res = await fetch('/api/admin/qikink-test', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.success) {
        setQkMsg({ ok: true, text: `Test order placed (ID: ${data.orderId}).` });
        void loadQikink();
      } else setQkMsg({ ok: false, text: data.error || 'Failed to place test order.' });
    } catch (err: any) {
      setQkMsg({ ok: false, text: err?.message || 'Error placing test order.' });
    } finally {
      setPlacing(false);
    }
  };

  const testCount = Math.min(qikink?.count || 0, 3);

  return (
    <AdminShell
      title="Settings"
      subtitle="Check that payments, printing and the database are connected."
      actions={
        <button onClick={() => { refresh(); void loadQikink(); }} disabled={loading || qkLoading} className="btn btn-outline btn-sm">
          <RefreshCw className={`h-3.5 w-3.5 ${loading || qkLoading ? 'animate-spin' : ''}`} /> Check again
        </button>
      }
    >
      {error && <div className="mb-5"><Notice tone="error">{error}</Notice></div>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ServiceCard name="Supabase" hint="Products, photos & orders" icon={Database} service={status.supabase} loading={loading} />
        <ServiceCard name="Qikink" hint="Printing & shipping" icon={Printer} service={status.qikink} loading={loading} />
        <ServiceCard name="Razorpay" hint="UPI & card payments" icon={CreditCard} service={status.razorpay} loading={loading} />
        <ServiceCard name="Resend" hint="Order emails" icon={Mail} service={status.resend} loading={loading} />
      </div>

      <section className="card card-pad mt-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold">Qikink sandbox approval</h2>
            <p className="mt-1 max-w-xl text-sm text-ink-muted">Qikink asks for 3 sandbox test orders before giving live API keys.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={placeTest} disabled={placing} className="btn btn-primary btn-sm">
              {placing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />} Place test order
            </button>
            <a href="https://board.qikink.com" target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
              Qikink <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
        <div className="mt-5">
          <div className="flex justify-between text-xs font-semibold">
            <span>{testCount} of 3 test orders</span>
            {testCount >= 3 && <span className="flex items-center gap-1 text-leaf"><Check className="h-3.5 w-3.5" /> Ready to request live keys</span>}
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-sand">
            <div className="h-full rounded-full bg-honey transition-all duration-700" style={{ width: `${(testCount / 3) * 100}%` }} />
          </div>
        </div>
        {qkMsg && <div className="mt-4"><Notice tone={qkMsg.ok ? 'success' : 'error'}>{qkMsg.text}</Notice></div>}
        {qikink?.orders?.length ? (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-ink-muted">
                <tr><th className="py-2 pr-4 font-medium">Order</th><th className="py-2 pr-4 font-medium">Qikink ID</th><th className="py-2 pr-4 font-medium">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {qikink.orders.map((o: any, i: number) => (
                  <tr key={i}>
                    <td className="py-2 pr-4 font-mono">{o.orderNumber || '–'}</td>
                    <td className="py-2 pr-4 font-mono">{o.qikinkOrderId || '–'}</td>
                    <td className="py-2 pr-4">{o.status || 'Received'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      <section className="card card-pad mt-6">
        <h2 className="font-display text-lg font-bold">Before going live</h2>
        <ol className="mt-4 grid gap-3 text-sm md:grid-cols-2">
          {[
            ['Database', 'Run supabase/setup.sql in the Supabase SQL editor (safe to run again; it also adds photo angle labels).'],
            ['Admin PIN', 'Change ADMIN_PIN from the default and set a long random ADMIN_SESSION_SECRET.'],
            ['Razorpay live keys', 'Swap rzp_test_ keys for rzp_live_ keys to take real payments.'],
            ['Qikink live keys', 'Use live keys and set QIKINK_BASE_URL to https://api.qikink.com/api.'],
          ].map(([title, text], i) => (
            <li key={title} className="flex gap-3 rounded-xl bg-paper p-4 ring-1 ring-line">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">{i + 1}</span>
              <span><b className="block">{title}</b><span className="text-ink-muted">{text}</span></span>
            </li>
          ))}
        </ol>
      </section>

      <section className="card mt-6 overflow-hidden">
        <div className="p-5 pb-3">
          <h2 className="font-display text-lg font-bold">Environment variables</h2>
          <p className="mt-1 text-sm text-ink-muted">Set these in Netlify → Site settings → Environment variables.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <tbody className="divide-y divide-line">
              {ENV_VARS.map(([key, text, tier]) => (
                <tr key={key}>
                  <td className="whitespace-nowrap px-5 py-2.5 font-mono text-xs font-semibold">{key}</td>
                  <td className="px-5 py-2.5 text-ink-muted">{text}</td>
                  <td className="px-5 py-2.5">
                    <span className={`chip ${tier === 'secret' ? 'bg-ember-soft text-ember' : tier === 'public' ? 'bg-leaf-soft text-leaf' : 'bg-sand text-ink-muted'}`}>
                      {tier === 'secret' ? 'Keep secret' : tier === 'public' ? 'Public' : 'Config'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AdminShell>
  );
}
