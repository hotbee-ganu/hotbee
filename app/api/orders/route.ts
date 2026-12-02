import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import {
  SetupRequiredError,
  SupabaseUnreachableError,
  fetchOrders,
  fetchSkuMap,
  findOrderForTracking,
  persistOrder,
  updateOrderInDb,
} from '@/lib/catalog-server';
import { submitOrderToQikink } from '@/lib/qikink-server';
import { fetchRazorpayOrder, isRazorpayServerConfigured, verifyRazorpaySignature } from '@/lib/razorpay-server';
import { QuoteError, isTestOrderName, newOrderId, quoteCart } from '@/lib/pricing-server';
import { Address, Order } from '@/lib/types';

export const dynamic = 'force-dynamic';

const clean = (v: unknown, max = 200) => String(v ?? '').trim().slice(0, max);

/**
 * Places an order.
 * - Prices, discount and shipping are recalculated from the database.
 * - Online payments must carry a valid Razorpay signature, and the amount
 *   Razorpay actually collected must match what the order costs.
 * - The order id is created here, so one order can never overwrite another.
 * - Orders whose customer name starts with "TEST" are saved but never printed.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const draft = body?.order as Partial<Order> | undefined;

  if (!draft?.items?.length) {
    return NextResponse.json({ error: 'Your bag is empty.' }, { status: 400 });
  }

  const a = (draft.shippingAddress || {}) as Partial<Address>;
  const shippingAddress: Address = {
    fullName: clean(a.fullName || draft.customerName, 120),
    phone: clean(a.phone || draft.customerPhone, 20),
    email: clean(a.email || draft.customerEmail, 160),
    street: clean(a.street, 300),
    city: clean(a.city, 80),
    state: clean(a.state, 80),
    pincode: clean(a.pincode, 6),
    landmark: clean(a.landmark, 160),
  };
  const phoneDigits = shippingAddress.phone.replace(/\D/g, '').slice(-10);
  if (!shippingAddress.fullName || !shippingAddress.street || !shippingAddress.city || !shippingAddress.state) {
    return NextResponse.json({ error: 'Please fill in your full delivery address.' }, { status: 400 });
  }
  if (phoneDigits.length !== 10) return NextResponse.json({ error: 'Please enter a valid 10-digit mobile number.' }, { status: 400 });
  if (!/^\d{6}$/.test(shippingAddress.pincode)) return NextResponse.json({ error: 'Please enter a valid 6-digit pincode.' }, { status: 400 });

  let quote;
  try {
    quote = await quoteCart(
      draft.items.map((i) => ({ productId: i.productId, quantity: i.quantity, selectedSize: i.selectedSize, selectedColor: i.selectedColor })),
      body?.couponCode
    );
  } catch (err) {
    const message = err instanceof QuoteError ? err.message : 'We could not place your order. Please try again.';
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const wantsOnline = draft.paymentStatus === 'paid' || Boolean(body?.razorpayPaymentId);
  let paymentStatus: Order['paymentStatus'] = 'pending';
  let paymentMethod = 'Cash on Delivery';
  let holdReason = '';

  if (wantsOnline) {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = body || {};
    if (!isRazorpayServerConfigured() || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return NextResponse.json({ error: 'Payment could not be verified. You have not been charged for this order.' }, { status: 400 });
    }
    if (!verifyRazorpaySignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature })) {
      return NextResponse.json({ error: 'Payment verification failed. If money was deducted, it will be refunded automatically.' }, { status: 400 });
    }
    paymentStatus = 'paid';
    paymentMethod = `Online (Razorpay ${clean(razorpayPaymentId, 40)})`;

    // The signature proves a payment happened; make sure it paid for THIS cart.
    try {
      const rp = await fetchRazorpayOrder(razorpayOrderId);
      const paid = rp.amountPaid || rp.amount;
      if (Math.round(paid) !== Math.round(quote.total * 100)) {
        holdReason = `Paid ₹${(paid / 100).toFixed(2)} but the order totals ₹${quote.total}. Check before printing.`;
      }
    } catch {
      holdReason = 'Could not double-check the paid amount with Razorpay. Confirm in the Razorpay dashboard before printing.';
    }
  }

  const customerName = shippingAddress.fullName;
  const isTest = isTestOrderName(customerName);

  const order: Order = {
    id: newOrderId(),
    trackingNumber: '',
    createdAt: new Date().toISOString(),
    customerName,
    customerEmail: shippingAddress.email,
    customerPhone: shippingAddress.phone,
    shippingAddress,
    items: quote.items,
    subtotal: quote.subtotal,
    discount: quote.discount,
    shippingFee: quote.shippingFee,
    totalAmount: quote.total,
    paymentMethod: holdReason ? `${paymentMethod} - ON HOLD: ${holdReason}` : paymentMethod,
    paymentStatus,
    razorpayPaymentId: paymentStatus === 'paid' ? clean(body?.razorpayPaymentId, 60) : undefined,
    status: 'placed',
    estimatedDelivery: '3 to 5 days',
  };

  let push: { success: boolean; mode: string; qikinkOrderId?: string; message: string };
  if (isTest) {
    push = { success: false, mode: 'test', message: 'Test order - not sent to Qikink.' };
  } else if (holdReason) {
    push = { success: false, mode: 'hold', message: `On hold: ${holdReason}` };
  } else {
    const skuMap = await fetchSkuMap(order.items.map((i) => i.productId));
    push = await submitOrderToQikink(order, skuMap);
  }

  const finalOrder: Order = {
    ...order,
    qikinkOrderId: push.qikinkOrderId,
    status: push.success ? 'qikink_submitted' : 'placed',
  };

  try {
    await persistOrder({ ...finalOrder, qikinkSyncMessage: push.message });
  } catch (err) {
    // The customer may have paid - never fail the request because our DB write did.
    console.error('[orders] Supabase persist failed:', err);
  }

  return NextResponse.json({
    order: finalOrder,
    qikink: { success: push.success, mode: push.mode, message: push.message },
  });
}

const STATUSES: Order['status'][] = ['placed', 'qikink_submitted', 'printing', 'shipped', 'delivered', 'cancelled'];

/**
 * GET /api/orders                       -> all orders (admin only)
 * GET /api/orders?id=HB-1&phone=98...   -> one order for the public tracking page
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get('id');
  const phone = url.searchParams.get('phone');

  if (id) {
    try {
      const order = await findOrderForTracking(id, phone || '');
      if (!order) return NextResponse.json({ error: 'No order matches that ID and phone number.' }, { status: 404 });
      // Only what the tracking page shows - no email or street address.
      return NextResponse.json({
        order: {
          ...order,
          customerEmail: '',
          shippingAddress: { ...order.shippingAddress, street: '', landmark: '', email: '' },
        },
      });
    } catch {
      return NextResponse.json({ error: 'Tracking is temporarily unavailable.' }, { status: 503 });
    }
  }

  if (!isAdminRequest()) {
    return NextResponse.json({ error: 'Not authorised.' }, { status: 401 });
  }
  try {
    const orders = await fetchOrders();
    return NextResponse.json({ orders, configured: orders !== null });
  } catch (err) {
    const status = err instanceof SupabaseUnreachableError ? 503 : err instanceof SetupRequiredError ? 409 : 500;
    return NextResponse.json({ orders: null, error: err instanceof Error ? err.message : 'Could not load orders.' }, { status });
  }
}

/** Admin: change an order's status (and optionally tracking number / courier). */
export async function PATCH(request: Request) {
  if (!isAdminRequest()) {
    return NextResponse.json({ error: 'Not authorised.' }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  if (!body?.id || !STATUSES.includes(body.status)) {
    return NextResponse.json({ error: 'Order id and a valid status are required.' }, { status: 400 });
  }
  try {
    await updateOrderInDb(String(body.id), {
      status: body.status,
      trackingNumber: typeof body.trackingNumber === 'string' ? body.trackingNumber : undefined,
      courierName: typeof body.courierName === 'string' ? body.courierName : undefined,
    });
    return NextResponse.json({ updated: body.id });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Could not update the order.' }, { status: 500 });
  }
}
