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
import { verifyRazorpaySignature } from '@/lib/razorpay-server';
import { Order } from '@/lib/types';

export const dynamic = 'force-dynamic';

/**
 * Places an order: verifies the payment (for prepaid), stores it in Supabase,
 * then pushes the print job to Qikink. Runs server-side so the Razorpay secret
 * and Qikink credentials never reach the browser.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const order = body?.order as Order | undefined;

  if (!order?.id || !order.items?.length) {
    return NextResponse.json({ error: 'A valid order with line items is required.' }, { status: 400 });
  }

  // Prepaid orders must carry a signature we can verify before we print anything.
  if (order.paymentStatus === 'paid') {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = body || {};

    if (razorpayOrderId && razorpayPaymentId && razorpaySignature) {
      if (!verifyRazorpaySignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature })) {
        return NextResponse.json({ error: 'Payment signature verification failed.' }, { status: 400 });
      }
    } else if (process.env.RAZORPAY_SECRET && !process.env.RAZORPAY_SECRET.includes('your_razorpay')) {
      return NextResponse.json(
        { error: 'Payment could not be verified - missing Razorpay confirmation.' },
        { status: 400 }
      );
    }
  }

  const skuMap = await fetchSkuMap(order.items.map((i) => i.productId));
  const push = await submitOrderToQikink(order, skuMap);

  const finalOrder: Order = {
    ...order,
    qikinkOrderId: push.qikinkOrderId || order.qikinkOrderId,
    status: push.success ? 'qikink_submitted' : 'placed',
  };

  try {
    await persistOrder({ ...finalOrder, qikinkSyncMessage: push.message });
  } catch (err) {
    // The customer has paid - never fail the request because our DB write did.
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
