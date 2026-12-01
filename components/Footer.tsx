'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Instagram, Mail, Phone, MessageCircle, MapPin } from 'lucide-react';
import { SITE, mailHref, telHref } from '@/lib/siteConfig';
import { Logo } from './Logo';

const COLUMNS: { title: string; links: [string, string][] }[] = [
  {
    title: 'Shop',
    links: [
      ['/products', 'All products'],
      ['/products?category=Oversized+Tees', 'Oversized tees'],
      ['/products?category=Premium+Hoodies', 'Hoodies'],
      ['/products?category=Acid+Wash+Drop', 'Acid wash'],
      ['/products?category=Accessories+%26+Mugs', 'Accessories'],
    ],
  },
  {
    title: 'Help',
    links: [
      ['/track-order', 'Track your order'],
      ['/contact', 'Contact us'],
      ['/policies#shipping', 'Shipping'],
      ['/policies#refund', 'Returns & replacements'],
    ],
  },
  {
    title: 'HOTBEE',
    links: [
      ['/about', 'Our story'],
      ['/policies#privacy', 'Privacy policy'],
      ['/policies#terms', 'Terms of service'],
    ],
  },
];

export const Footer: React.FC = () => {
  const pathname = usePathname();
  if (pathname?.startsWith('/admin')) return null;

  return (
    <footer className="no-print relative mt-24 overflow-hidden bg-ink text-white/70" aria-label="Site footer">
      <div className="honeycomb absolute inset-0 opacity-60" aria-hidden />
      <div className="container-x relative">
        {/* Oversized brand line */}
        <div className="flex flex-col gap-6 border-b border-white/10 py-14 lg:flex-row lg:items-end lg:justify-between">
          <h2 className="font-display text-5xl font-extrabold leading-[0.9] tracking-tight text-white sm:text-7xl lg:text-8xl">
            Be as <span className="text-honey">Bee.</span>
          </h2>
          <div className="max-w-sm space-y-4">
            <p className="text-sm leading-relaxed text-white/60">
              Heavyweight streetwear, printed the moment you order and shipped across India. Questions? We reply fast on
              WhatsApp.
            </p>
            <a href={SITE.whatsappUrl} target="_blank" rel="noreferrer" className="btn btn-honey">
              <MessageCircle className="h-4 w-4" /> Chat with us
            </a>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-10 py-12 md:grid-cols-5">
          <div className="col-span-2 space-y-5">
            <Logo tone="light" subtitle="Be as bee" />
            <ul className="space-y-3 text-sm">
              <li>
                <a href={mailHref} className="flex items-center gap-2.5 hover:text-white">
                  <Mail className="h-4 w-4 text-honey" /> {SITE.supportEmail}
                </a>
              </li>
              <li>
                <a href={telHref} className="flex items-center gap-2.5 hover:text-white">
                  <Phone className="h-4 w-4 text-honey" /> {SITE.supportPhoneDisplay}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-honey" /> {SITE.addressLines[1]}
              </li>
            </ul>
            <div className="flex gap-2">
              <a
                href={SITE.instagramUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="HOTBEE on Instagram"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 transition-colors hover:border-honey hover:text-honey"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <a
                href={SITE.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="HOTBEE on WhatsApp"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 transition-colors hover:border-honey hover:text-honey"
              >
                <MessageCircle className="h-4 w-4" />
              </a>
            </div>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-white">{col.title}</h3>
              <ul className="space-y-2.5 text-sm">
                {col.links.map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} className="transition-colors hover:text-honey">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-white/10 py-6 text-xs text-white/40 sm:flex-row">
          <p>© {new Date().getFullYear()} HOTBEE. All rights reserved.</p>
          <p>Secure payments by Razorpay · UPI · Cards · COD</p>
        </div>
      </div>
    </footer>
  );
};
