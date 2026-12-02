/**
 * Single source of truth for the Infinite Mode price.
 * Imported by both the browser game (labels) and the Worker (Stripe Checkout amount),
 * so changing it here changes what players see AND what Stripe charges.
 */
export const INFINITE_PRODUCT_ID = 'infinite';
export const INFINITE_PRICE_CENTS = 500;
export const INFINITE_PRICE_CURRENCY = 'usd';
export const INFINITE_PRICE_LABEL = `$${(INFINITE_PRICE_CENTS / 100).toFixed(INFINITE_PRICE_CENTS % 100 === 0 ? 0 : 2)}`;
export const INFINITE_PRODUCT_NAME = 'Leonillion Infinite Mode (lifetime unlock)';
