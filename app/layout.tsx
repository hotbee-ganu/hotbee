import type { Metadata, Viewport } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import { Suspense } from 'react';
import './globals.css';
import { StoreProvider } from '@/lib/store';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { CartDrawer } from '@/components/CartDrawer';
import { SmoothScroll } from '@/components/SmoothScroll';

/** Self-hosted at build time by next/font - no runtime request to Google. */
const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  display: 'swap',
  weight: ['600', '700', '800'],
  variable: '--font-jakarta',
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://hotbee.netlify.app';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'HOTBEE | Heavyweight Streetwear, Printed for You',
    template: '%s | HOTBEE',
  },
  description:
    'Heavyweight 240 GSM oversized tees, fleece hoodies and accessories. Printed the moment you order and shipped across India.',
  keywords: ['HOTBEE', 'Streetwear India', 'Oversized Tees', 'Premium Hoodies', 'Print on Demand'],
  openGraph: {
    title: 'HOTBEE | Be as Bee',
    description: 'Heavyweight streetwear, printed the moment you order. Shipped across India.',
    images: ['/logo-og.jpg'],
    type: 'website',
  },
  formatDetection: { telephone: true },
};

export const viewport: Viewport = {
  themeColor: '#15130f',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable}`}>
      <head>
        <link rel="preconnect" href="https://ughdrvnjkccdtwdoxtrz.supabase.co" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://checkout.razorpay.com" />
      </head>
      <body className="flex min-h-screen flex-col bg-paper font-sans text-ink">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[100] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
        >
          Skip to content
        </a>
        <StoreProvider>
          <SmoothScroll />
          <Suspense fallback={null}>
            <Navbar />
          </Suspense>
          <CartDrawer />
          <main id="main-content" className="flex-grow">
            {children}
          </main>
          <Footer />
        </StoreProvider>
      </body>
    </html>
  );
}
