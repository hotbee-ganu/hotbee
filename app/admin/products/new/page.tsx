'use client';

import React, { useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { ProductStudio, StudioPrefill } from '@/components/admin/ProductStudio';
import { PREFILL_KEY } from '@/lib/images';

export default function NewProductPage() {
  const [prefill, setPrefill] = useState<StudioPrefill | null | undefined>(undefined);

  // Photos chosen in the design library arrive through sessionStorage.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(PREFILL_KEY);
      sessionStorage.removeItem(PREFILL_KEY);
      setPrefill(raw ? (JSON.parse(raw) as StudioPrefill) : null);
    } catch {
      setPrefill(null);
    }
  }, []);

  return (
    <AdminShell
      title="Add product"
      subtitle="Add every photo of the product (front, back, sides) and it goes live as one product."
    >
      {prefill !== undefined && <ProductStudio prefill={prefill} />}
    </AdminShell>
  );
}
