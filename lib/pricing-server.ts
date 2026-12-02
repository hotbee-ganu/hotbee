import { Coupon, Product } from './types';
import { INITIAL_COUPONS, INITIAL_PRODUCTS } from './mockData';
import { SITE } from './siteConfig';
import { fetchProducts } from './catalog-server';

/**
 * Server-side price calculation. The browser's cart is only a wish list: every
 * price, discount and shipping fee charged is worked out here from the
 * database, so a shopper cannot change what they pay.
 */

export interface CartLine {
  productId: string;
  quantity: number;
  selectedSize?: string;
  selectedColor?: string;
}

export interface PricedLine {
  productId: string;
  productTitle: string;
  productImage: string;
  selectedColor: string;
  selectedSize: string;
  quantity: number;
  price: number;
}

export interface Quote {
  items: PricedLine[];
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  coupon: Coupon | null;
}

export class QuoteError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'QuoteError';
  }
}

const loadCatalogue = async (): Promise<Product[]> => {
  try {
    const live = await fetchProducts();
    // null = Supabase not configured at all (local demo); the seed catalogue is the store.
    return live ?? INITIAL_PRODUCTS;
  } catch {
    throw new QuoteError('We could not confirm prices right now. Please try again in a minute.');
  }
};

export const findCoupon = (code?: string | null): Coupon | null => {
  const clean = (code || '').trim().toUpperCase();
  if (!clean) return null;
  return INITIAL_COUPONS.find((c) => c.code === clean && c.active) || null;
};

export const quoteCart = async (lines: CartLine[], couponCode?: string | null): Promise<Quote> => {
  if (!Array.isArray(lines) || lines.length === 0) throw new QuoteError('Your bag is empty.');
  if (lines.length > 30) throw new QuoteError('Too many different items in one order.');

  const catalogue = await loadCatalogue();
  const byId = new Map(catalogue.map((p) => [p.id, p]));

  const items: PricedLine[] = lines.map((line) => {
    const product = byId.get(String(line.productId));
    if (!product || !product.inStock) {
      throw new QuoteError(`One of the items in your bag is no longer available. Please remove it and try again.`);
    }
    const quantity = Math.floor(Number(line.quantity));
    if (!Number.isFinite(quantity) || quantity < 1 || quantity > 20) {
      throw new QuoteError('Please choose a quantity between 1 and 20.');
    }
    const size = String(line.selectedSize || '');
    const selectedSize = product.sizes.includes(size) ? size : product.sizes[0] || 'Standard';
    const color = String(line.selectedColor || '');
    const selectedColor = product.colors.some((c) => c.name === color) ? color : product.colors[0]?.name || 'Standard';

    return {
      productId: product.id,
      productTitle: product.title,
      productImage: product.images.find((img) => !img.startsWith('data:')) || '/logo-256.jpg',
      selectedColor,
      selectedSize,
      quantity,
      price: product.price,
    };
  });

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  let coupon = findCoupon(couponCode);
  if (coupon && subtotal < coupon.minOrderValue) coupon = null;
  const rawDiscount = coupon
    ? coupon.discountType === 'percentage'
      ? Math.round((subtotal * coupon.discountValue) / 100)
      : coupon.discountValue
    : 0;
  const discount = Math.min(rawDiscount, subtotal);

  const shippingFee = subtotal >= SITE.freeShippingThreshold ? 0 : SITE.shippingFee;
  const total = Math.max(1, subtotal - discount + shippingFee);

  return { items, subtotal, discount, shippingFee, total, coupon };
};

/** Short, readable, hard-to-guess order id like HB-7KQ2M9. */
export const newOrderId = () => {
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let out = '';
  const bytes = new Uint8Array(6);
  globalThis.crypto.getRandomValues(bytes);
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return `HB-${out}`;
};

export { isTestOrderName } from './orderUtils';
