'use client';

import React, { useState } from 'react';
import { Plus, Copy, Check, X } from 'lucide-react';
import { INITIAL_COUPONS } from '@/lib/mockData';
import { Coupon } from '@/lib/types';
import { AdminShell, Notice } from '@/components/admin/AdminShell';

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>(INITIAL_COUPONS);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [draft, setDraft] = useState({ code: '', discountType: 'percentage' as Coupon['discountType'], discountValue: 10, minOrderValue: 999, description: '' });

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.code.trim()) return;
    setCoupons([
      {
        code: draft.code.trim().toUpperCase(),
        discountType: draft.discountType,
        discountValue: Number(draft.discountValue),
        minOrderValue: Number(draft.minOrderValue),
        active: true,
        description: draft.description || `${draft.discountType === 'percentage' ? `${draft.discountValue}%` : `₹${draft.discountValue}`} off`,
      },
      ...coupons,
    ]);
    setDraft({ code: '', discountType: 'percentage', discountValue: 10, minOrderValue: 999, description: '' });
    setOpen(false);
  };

  const copy = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopied(code);
    window.setTimeout(() => setCopied(null), 1600);
  };

  return (
    <AdminShell
      title="Coupons"
      subtitle="Discount codes customers can enter in their bag."
      actions={<button onClick={() => setOpen(true)} className="btn btn-primary btn-sm"><Plus className="h-4 w-4" /> New coupon</button>}
    >
      <div className="mb-5">
        <Notice tone="warn">
          The built-in codes ({INITIAL_COUPONS.map((c) => c.code).join(', ')}) work at checkout. New codes and on/off switches here are
          only a draft for this session. Send them to your developer to switch them on for customers.
        </Notice>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {coupons.map((c) => (
          <article key={c.code} className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-dashed border-line-strong p-5">
              <div>
                <p className="font-mono text-lg font-bold tracking-wider">{c.code}</p>
                <p className="text-sm font-semibold text-honey-deep">
                  {c.discountType === 'percentage' ? `${c.discountValue}% off` : `₹${c.discountValue} off`}
                </p>
              </div>
              <button
                onClick={() => setCoupons((list) => list.map((x) => (x.code === c.code ? { ...x, active: !x.active } : x)))}
                className={`chip ${c.active ? 'bg-leaf-soft text-leaf' : 'bg-sand text-ink-muted'}`}
                title="Toggle"
              >
                {c.active ? 'Active' : 'Off'}
              </button>
            </div>
            <div className="flex items-center justify-between gap-3 p-5 text-sm">
              <div>
                <p className="text-ink-muted">{c.description}</p>
                <p className="mt-1 text-xs text-ink-muted">Min. order ₹{c.minOrderValue}</p>
              </div>
              <button onClick={() => copy(c.code)} className="btn btn-outline btn-sm shrink-0">
                {copied === c.code ? <Check className="h-3.5 w-3.5 text-leaf" /> : <Copy className="h-3.5 w-3.5" />}
                {copied === c.code ? 'Copied' : 'Copy'}
              </button>
            </div>
          </article>
        ))}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label="New coupon">
          <div className="absolute inset-0 animate-fade-in bg-ink/40 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <form onSubmit={add} className="relative w-full max-w-md animate-pop-in space-y-4 rounded-t-3xl bg-paper p-6 sm:rounded-3xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold">New coupon</h2>
              <button type="button" onClick={() => setOpen(false)} className="btn-icon" aria-label="Close"><X className="h-5 w-5" /></button>
            </div>
            <div>
              <label htmlFor="cp-code" className="label">Code</label>
              <input id="cp-code" required value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value })} placeholder="DIWALI20" className="input font-mono uppercase" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="cp-type" className="label">Type</label>
                <select id="cp-type" value={draft.discountType} onChange={(e) => setDraft({ ...draft, discountType: e.target.value as Coupon['discountType'] })} className="input">
                  <option value="percentage">Percent (%)</option>
                  <option value="fixed">Flat (₹)</option>
                </select>
              </div>
              <div>
                <label htmlFor="cp-val" className="label">Value</label>
                <input id="cp-val" type="number" min={1} required value={draft.discountValue} onChange={(e) => setDraft({ ...draft, discountValue: Number(e.target.value) })} className="input" />
              </div>
            </div>
            <div>
              <label htmlFor="cp-min" className="label">Minimum order (₹)</label>
              <input id="cp-min" type="number" min={0} value={draft.minOrderValue} onChange={(e) => setDraft({ ...draft, minOrderValue: Number(e.target.value) })} className="input" />
            </div>
            <div>
              <label htmlFor="cp-desc" className="label">Description <span className="font-normal text-ink-muted">(optional)</span></label>
              <input id="cp-desc" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className="input" />
            </div>
            <button type="submit" className="btn btn-primary btn-lg w-full">Create coupon</button>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
