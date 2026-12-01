'use client';

import React from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { useStore } from '@/lib/store';
import { AdminShell } from '@/components/admin/AdminShell';
import { ProductStudio } from '@/components/admin/ProductStudio';

export default function EditProductPage({ params }: { params: { id: string } }) {
  const { products, productsLoading } = useStore();
  const product = products.find((p) => p.id === decodeURIComponent(params.id));

  return (
    <AdminShell
      title={product ? 'Edit product' : 'Product'}
      subtitle={product ? product.title : undefined}
      actions={
        <Link href="/admin/products" className="btn btn-outline btn-sm">
          All products
        </Link>
      }
    >
      {product ? (
        <ProductStudio key={product.id} initial={product} />
      ) : productsLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-ink-muted" />
        </div>
      ) : (
        <div className="card card-pad text-center">
          <p className="font-semibold">This product could not be found.</p>
          <Link href="/admin/products" className="btn btn-primary btn-sm mt-4">
            Back to products
          </Link>
        </div>
      )}
    </AdminShell>
  );
}
