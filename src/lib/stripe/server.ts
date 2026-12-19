import Stripe from 'stripe';

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

if (!stripeSecretKey) {
  throw new Error('Stripe: задайте STRIPE_SECRET_KEY в .env.local');
}

/** Серверный клиент Stripe. Только для серверных роутов — секрет не попадает в бандл. */
export const stripe = new Stripe(stripeSecretKey, {
  appInfo: { name: 'cat-program-sity' },
});
