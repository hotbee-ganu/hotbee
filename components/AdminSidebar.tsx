'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, Package, ShoppingCart, Tag, Settings, LogOut, Store, Images, Plus } from 'lucide-react';
import { useStore } from '@/lib/store';
import { Logo } from './Logo';

export const ADMIN_NAV = [
  { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Products', href: '/admin/products', icon: Package },
  { label: 'Orders', href: '/admin/orders', icon: ShoppingCart },
  { label: 'Design library', href: '/admin/designs', icon: Images },
  { label: 'Coupons', href: '/admin/coupons', icon: Tag },
  { label: 'Settings', href: '/admin/settings', icon: Settings },
];

const isActive = (pathname: string | null, href: string) =>
  pathname === href || (href === '/admin/products' && pathname?.startsWith('/admin/products/') && pathname !== '/admin/products/new');

export const AdminSidebar: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { logoutAdmin } = useStore();

  const logout = async () => {
    await logoutAdmin();
    router.replace('/admin/login');
  };

  return (
    <>
      {/* Mobile: top bar + scrollable tabs */}
      <div className="sticky top-0 z-30 border-b border-line bg-white md:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Logo href="/admin/dashboard" size="sm" />
          <Link href="/admin/products/new" className="btn btn-honey btn-sm">
            <Plus className="h-4 w-4" /> Add product
          </Link>
        </div>
        <nav aria-label="Admin sections" className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-2">
          {ADMIN_NAV.map(({ label, href, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold ${
                  active ? 'bg-ink text-white' : 'text-ink-muted hover:bg-sand'
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </Link>
            );
          })}
          <button onClick={logout} className="flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-ember">
            <LogOut className="h-3.5 w-3.5" /> Log out
          </button>
        </nav>
      </div>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-white md:flex">
        <div className="flex h-16 items-center border-b border-line px-5">
          <Logo href="/admin/dashboard" subtitle="Admin" />
        </div>

        <div className="p-4">
          <Link href="/admin/products/new" className="btn btn-honey w-full">
            <Plus className="h-4 w-4" /> Add product
          </Link>
        </div>

        <nav aria-label="Admin navigation" className="flex-1 space-y-0.5 px-3">
          {ADMIN_NAV.map(({ label, href, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  active ? 'bg-ink text-white' : 'text-ink-muted hover:bg-sand hover:text-ink'
                }`}
              >
                <Icon className={`h-[18px] w-[18px] ${active ? 'text-honey' : ''}`} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-0.5 border-t border-line p-3">
          <Link href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-muted hover:bg-sand hover:text-ink">
            <Store className="h-[18px] w-[18px]" /> View store
          </Link>
          <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ember hover:bg-ember-soft">
            <LogOut className="h-[18px] w-[18px]" /> Log out
          </button>
        </div>
      </aside>
    </>
  );
};
