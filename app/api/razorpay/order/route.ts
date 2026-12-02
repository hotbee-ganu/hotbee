import { NextResponse } from 'next/server';
import { createRazorpayOrder, isRazorpayServerConfigured } from '@/lib/razorpay-server';
import { QuoteError, quoteCart } from '@/lib/pricing-server';

export const dynamic = 'force-dynamic';

/**
 * Start an online payment. The amount comes from quoteCart (database prices),
 * never from the browser.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);

  if (!isRazorpayServerConfigured()) {
    return NextResponse.json(
      { error: 'Online payment is not available right now. Please choose Cash on delivery.' },
      { status: 503 }
    );
  }

  try {
    const quote = await quoteCart(body?.items, body?.couponCode);
    const receipt = `hb-${Date.now()}`;
    const order = await createRazorpayOrder(quote.total, receipt);
    return NextResponse.json({
      configured: true,
      keyId: process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      order,
      total: quote.total,
    });
  } catch (err) {
    if (err instanceof QuoteError) return NextResponse.json({ error: err.message }, { status: 400 });
    return NextResponse.json(
      { error: 'Could not start the payment. Please try again or choose Cash on delivery.' },
      { status: 502 }
    );
  }
}
