import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';

interface CheckoutLineItemInput {
  objectID?: string;
  name: string;
  price: number;
  image?: string;
  quantity: number;
}

export async function POST(req: NextRequest) {
  try {
    const secretKey = process.env.STRIPE_SECRET_KEY || '';
    if (!secretKey) {
      return NextResponse.json(
        {
          error:
            'STRIPE_SECRET_KEY is not configured in environment variables.',
        },
        { status: 500 }
      );
    }

    const stripe = new Stripe(secretKey);
    const body = await req.json();
    const items: CheckoutLineItemInput[] = Array.isArray(body.items)
      ? body.items
      : [];

    if (items.length === 0) {
      return NextResponse.json(
        { error: 'Cart is empty. Add at least one item before checking out.' },
        { status: 400 }
      );
    }

    const origin =
      req.headers.get('origin') ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      'http://localhost:3000';

    const subtotal = items.reduce(
      (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
      0
    );

    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = items.map(
      (item) => {
        const validImage =
          item.image && item.image.startsWith('https://')
            ? [item.image]
            : undefined;

        return {
          price_data: {
            currency: 'usd',
            product_data: {
              name: item.name || 'VoltEdge Electronics Item',
              images: validImage,
            },
            unit_amount: Math.max(50, Math.round(Number(item.price || 0) * 100)),
          },
          quantity: Math.max(1, Number(item.quantity || 1)),
        };
      }
    );

    // Add $9.99 Express Shipping if subtotal < $99 (Free Express Shipping over $99)
    if (subtotal < 99) {
      lineItems.push({
        price_data: {
          currency: 'usd',
          product_data: {
            name: 'Express Tracked Shipping (Free on orders over $99)',
          },
          unit_amount: 999,
        },
        quantity: 1,
      });
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: lineItems,
      shipping_address_collection: {
        allowed_countries: ['US', 'CA', 'GB', 'IN', 'AU'],
      },
      success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/cart?canceled=true`,
    });

    return NextResponse.json({ url: session.url, sessionId: session.id });
  } catch (error) {
    console.error('Stripe checkout session error:', error);
    return NextResponse.json(
      { error: 'Unable to initialize Stripe checkout session.' },
      { status: 500 }
    );
  }
}