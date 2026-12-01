'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';
import { AdminSidebar } from '@/components/AdminSidebar';
import { useAdminGuard } from '@/lib/useAdminGuard';

interface AdminShellProps {
  title: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  /** Narrower content column for form-style pages. */
  narrow?: boolean;
}

/** Shared admin chrome: session guard, sidebar and a consistent page header. */
export function AdminShell({ title, subtitle, actions, children, narrow = false }: AdminShellProps) {
  const { ready, checking } = useAdminGuard();

  if (checking || !ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper">
        <Loader2 className="h-6 w-6 animate-spin text-ink-muted" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-paper md:flex-row">
      <AdminSidebar />
      <div className="min-w-0 flex-1">
        <div className={`mx-auto w-full px-4 py-6 sm:px-6 lg:px-10 lg:py-8 ${narrow ? 'max-w-5xl' : 'max-w-7xl'}`}>
          <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between lg:mb-8">
            <div>
              <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
              {subtitle && <div className="mt-1 text-sm text-ink-muted">{subtitle}</div>}
            </div>
            {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
          </header>
          {children}
        </div>
      </div>
    </div>
  );
}

/** Small status message used across admin pages. */
export function Notice({
  tone = 'info',
  children,
  onClose,
}: {
  tone?: 'info' | 'success' | 'warn' | 'error';
  children: React.ReactNode;
  onClose?: () => void;
}) {
  const styles = {
    info: 'bg-white text-ink ring-line',
    success: 'bg-leaf-soft text-leaf ring-leaf/20',
    warn: 'bg-honey-soft text-honey-deep ring-honey/30',
    error: 'bg-ember-soft text-ember ring-ember/20',
  }[tone];
  return (
    <div role="status" className={`flex items-start gap-3 rounded-2xl p-4 text-sm ring-1 ${styles}`}>
      <div className="flex-1 leading-relaxed">{children}</div>
      {onClose && (
        <button onClick={onClose} className="text-xs font-semibold opacity-70 hover:opacity-100" aria-label="Dismiss">
          ✕
        </button>
      )}
    </div>
  );
}
