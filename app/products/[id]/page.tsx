import React from 'react';
import type { Metadata } from 'next';
import { INITIAL_PRODUCTS } from '@/lib/mockData';
import { fetchProducts } from '@/lib/catalog-server';
import ProductDetailClient from './ProductDetailClient';

/** Product pages refresh their share preview every few minutes. */
export const revalidate = 300;
export const dynamicParams = true;

export function generateStaticParams() {
  return [] as { id: string }[];
}

const findProduct = async (id: string) => {
  try {
    const live = await fetchProducts();
    return (live ?? INITIAL_PRODUCTS).find((p) => p.id === id);
  } catch {
    return undefined;
  }
};

/** Title, description and photo used when a product link is shared (WhatsApp, Instagram, Google). */
export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const product = await findProduct(decodeURIComponent(params.id));
  if (!product) return { title: 'Product' };

  const image = product.images.find((img) => img.startsWith('http'));
  const description = `₹${product.price.toLocaleString('en-IN')} · ${product.description}`.slice(0, 200);
  return {
    title: product.title,
    description,
    openGraph: {
      title: `${product.title} | HOTBEE`,
      description,
      images: image ? [{ url: image, width: 1200, height: 1500, alt: product.title }] : ['/logo-og.jpg'],
      type: 'website',
    },
    twitter: { card: 'summary_large_image', title: product.title, description, images: image ? [image] : undefined },
  };
}

export default function ProductDetailPage({ params }: { params: { id: string } }) {
  return <ProductDetailClient productId={decodeURIComponent(params.id)} />;
}
