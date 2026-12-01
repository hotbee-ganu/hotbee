'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Loader2, Lock } from 'lucide-react';
import { useStore } from '@/lib/store';

export default function AdminLoginPage() {
  const router = useRouter();
  const { loginAdmin, isAdminLoggedIn, adminChecked } = useStore();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isAdminLoggedIn) router.replace('/admin/dashboard');
  }, [isAdminLoggedIn, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const result = await loginAdmin(pin);
    if (result.success) {
      router.replace('/admin/dashboard');
    } else {
      setError(result.message || 'That PIN didn’t work. Please try again.');
      setPin('');
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-ink lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="honeycomb absolute inset-0" aria-hidden />
        <Link href="/" className="relative font-display text-xl font-extrabold text-white">
          HOT<span className="text-honey">BEE</span>
        </Link>
        <div className="relative">
          <Image src="/logo.jpeg" alt="" width={300} height={300} className="rounded-3xl" priority />
          <h2 className="mt-8 font-display text-4xl font-extrabold leading-tight text-white">
            Run the hive.
          </h2>
          <p className="mt-3 max-w-sm text-white/60">Add products, follow orders and keep the store fresh, all from one place.</p>
        </div>
        <p className="relative text-xs text-white/40">HOTBEE admin</p>
      </div>

      <div className="flex items-center justify-center bg-paper px-6 py-16">
        <div className="w-full max-w-sm">
          <Image src="/logo-256.jpg" alt="HOTBEE" width={56} height={56} className="rounded-full lg:hidden" />
          <h1 className="mt-6 font-display text-3xl font-extrabold tracking-tight lg:mt-0">Welcome back</h1>
          <p className="mt-2 text-sm text-ink-muted">Enter your admin PIN to continue.</p>

          <form onSubmit={handleLogin} className="mt-8 space-y-4">
            <div>
              <label htmlFor="pin" className="label">Admin PIN</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
                <input
                  id="pin"
                  type="password"
                  inputMode="numeric"
                  autoComplete="current-password"
                  required
                  autoFocus
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  className="input h-12 pl-11 font-mono text-lg tracking-[0.3em]"
                />
              </div>
            </div>
            {error && <p role="alert" className="rounded-xl bg-ember-soft p-3 text-sm text-ember">{error}</p>}
            <button type="submit" disabled={busy || !adminChecked || !pin} className="btn btn-primary btn-lg w-full">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Log in <ArrowRight className="h-4 w-4" /></>}
            </button>
          </form>

          <Link href="/" className="mt-8 inline-block text-sm text-ink-muted hover:text-ink">← Back to store</Link>
        </div>
      </div>
    </div>
  );
}
