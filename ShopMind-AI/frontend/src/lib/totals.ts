import type { AppMeta } from '../types';

/** Preview only: the server computes the charged amounts with the same rules. */
export const orderTotals = (subtotal: number, meta?: AppMeta) => {
  const round = (n: number) => Math.round(n * 100) / 100;
  const tax = round(subtotal * (meta?.tax_rate ?? 0));
  const shipping = !meta || subtotal === 0 || subtotal > meta.free_shipping_over ? 0 : meta.shipping_fee;
  return { tax, shipping, total: round(subtotal + tax + shipping) };
};
