'use client';

import React, { useState } from 'react';
import { Mail, Phone, MapPin, MessageCircle, Send, Check, Clock } from 'lucide-react';
import { SITE, mailHref, telHref } from '@/lib/siteConfig';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });

  // There is no mail backend for this form yet, so hand the message to the
  // shopper's own email app instead of pretending it was sent.
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const body = `${form.message}\n\n— ${form.name} (${form.email})`;
    window.location.href = `${mailHref}?subject=${encodeURIComponent(form.subject || 'HOTBEE support')}&body=${encodeURIComponent(body)}`;
  };

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="container-x py-12 lg:py-16">
      <div className="max-w-2xl">
        <p className="eyebrow">Help & contact</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">We’re here to help.</h1>
        <p className="mt-3 text-ink-muted">Questions about an order, sizing or a print? The fastest way to reach us is WhatsApp.</p>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <a href={SITE.whatsappUrl} target="_blank" rel="noreferrer" className="card card-pad flex items-center gap-4 transition-shadow hover:shadow-lift">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-leaf text-white"><MessageCircle className="h-5 w-5" /></span>
            <span className="flex-1">
              <span className="block font-semibold">WhatsApp us</span>
              <span className="text-sm text-ink-muted">Usually replies within an hour</span>
            </span>
            <span className="chip bg-leaf-soft text-leaf">Fastest</span>
          </a>
          <a href={telHref} className="card card-pad flex items-center gap-4 transition-shadow hover:shadow-lift">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sand"><Phone className="h-5 w-5" /></span>
            <span>
              <span className="block font-semibold">{SITE.supportPhoneDisplay}</span>
              <span className="flex items-center gap-1 text-sm text-ink-muted"><Clock className="h-3.5 w-3.5" /> {SITE.supportHours}</span>
            </span>
          </a>
          <a href={mailHref} className="card card-pad flex items-center gap-4 transition-shadow hover:shadow-lift">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sand"><Mail className="h-5 w-5" /></span>
            <span>
              <span className="block font-semibold">{SITE.supportEmail}</span>
              <span className="text-sm text-ink-muted">For orders, returns and collaborations</span>
            </span>
          </a>
          <div className="card card-pad flex items-center gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sand"><MapPin className="h-5 w-5" /></span>
            <span className="text-sm text-ink-muted">{SITE.addressLines.join(', ')}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="card card-pad space-y-4 lg:col-span-7">
          <h2 className="font-display text-xl font-bold">Send us a message</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ct-name" className="label">Your name</label>
              <input id="ct-name" required value={form.name} onChange={set('name')} className="input" />
            </div>
            <div>
              <label htmlFor="ct-email" className="label">Email</label>
              <input id="ct-email" type="email" required value={form.email} onChange={set('email')} className="input" />
            </div>
          </div>
          <div>
            <label htmlFor="ct-subject" className="label">Subject</label>
            <input id="ct-subject" placeholder="e.g. Order HB-12345 sizing" value={form.subject} onChange={set('subject')} className="input" />
          </div>
          <div>
            <label htmlFor="ct-msg" className="label">Message</label>
            <textarea id="ct-msg" rows={5} required value={form.message} onChange={set('message')} className="input" />
          </div>
          <button type="submit" className="btn btn-primary btn-lg w-full sm:w-auto">
            <Send className="h-4 w-4" /> Send message
          </button>
          <p className="flex items-center gap-1.5 text-xs text-ink-muted"><Check className="h-3.5 w-3.5" /> Opens your email app with the message filled in.</p>
        </form>
      </div>
    </div>
  );
}
