import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCartStore } from '../../store/cart';
import { useAuthStore } from '../../store/auth';
import { useMeta } from '../../hooks/useMeta';
import * as ordersApi from '../../api/orders';
import { money, newIdempotencyKey } from '../../lib/format';
import { orderTotals } from '../../lib/totals';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Card from '../../components/ui/Card';
import Notice from '../../components/ui/Notice';
import type { PaymentOutcome, ShippingAddress } from '../../types';

const FIELDS: { key: keyof ShippingAddress; label: string; type?: string; min?: number; autoComplete: string }[] = [
  { key: 'full_name', label: 'Full Name', autoComplete: 'name' },
  { key: 'email', label: 'Email Address', type: 'email', autoComplete: 'email' },
  { key: 'phone', label: 'Phone Number', type: 'tel', min: 3, autoComplete: 'tel' },
  { key: 'address', label: 'Street Address', autoComplete: 'street-address' },
  { key: 'city', label: 'City', autoComplete: 'address-level2' },
  { key: 'state', label: 'State / Region', autoComplete: 'address-level1' },
  { key: 'pincode', label: 'Postal Code', min: 2, autoComplete: 'postal-code' },
  { key: 'country', label: 'Country', autoComplete: 'country-name' },
];

const OPTIONS = [
  { value: 'success', title: 'Simulated card — payment succeeds', text: 'The order is marked paid.' },
  { value: 'failure', title: 'Simulated card — payment is declined', text: 'Tests the failure path. Your cart is kept.' },
  { value: 'cod', title: 'Cash on delivery', text: 'Payment stays pending until delivery.' },
] as const;

const CheckoutPage: React.FC = () => {
  const { items, subtotal, load } = useCartStore();
  const user = useAuthStore((s) => s.user);
  const meta = useMeta();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const attempt = useRef<{ signature: string; key: string } | null>(null);

  const saved = (user?.address ?? {}) as Partial<ShippingAddress>;
  const [address, setAddress] = useState<ShippingAddress>({
    full_name: saved.full_name ?? user?.full_name ?? '',
    email: saved.email ?? user?.email ?? '',
    phone: saved.phone ?? user?.phone ?? '',
    address: saved.address ?? '',
    city: saved.city ?? '',
    state: saved.state ?? '',
    pincode: saved.pincode ?? '',
    country: saved.country ?? '',
  });
  const [choice, setChoice] = useState<(typeof OPTIONS)[number]['value']>('success');

  const orderMutation = useMutation({
    mutationFn: (payload: ordersApi.CreateOrderPayload) => {
      // The same cart and form reuse one key, so a double submit or a retry cannot create two orders
      const signature = JSON.stringify([payload, items.map((i) => [i.product.id, i.quantity])]);
      if (attempt.current?.signature !== signature) attempt.current = { signature, key: newIdempotencyKey() };
      return ordersApi.create(payload, attempt.current.key);
    },
    onSuccess: async (order) => {
      attempt.current = null;
      queryClient.invalidateQueries();
      navigate(`/account/orders/${order.id}`, { state: { justPlaced: true }, replace: true });
      await load(); // the server empties the cart, except after a declined payment
    },
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (orderMutation.isPending) return;
    const outcome: PaymentOutcome = choice === 'failure' ? 'failure' : 'success';
    orderMutation.mutate({
      shipping_address: { ...address, email: address.email || undefined },
      payment_method: choice === 'cod' ? 'cod' : 'mock_card',
      simulate_outcome: outcome,
    });
  };

  if (items.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-text-primary">No items to checkout</h2>
        <Button variant="primary" size="sm" className="mt-4" onClick={() => navigate('/shop')}>
          Return to Catalog
        </Button>
      </div>
    );
  }

  const currentSubtotal = subtotal();
  const { tax, shipping, total } = orderTotals(currentSubtotal, meta);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <h1 className="text-2xl font-bold tracking-tight text-text-primary">Checkout</h1>
      <Notice>Payment simulation: no card details are collected and no money is charged.</Notice>

      <form onSubmit={submit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Card className="space-y-4">
            <h2 className="text-base font-semibold text-text-primary border-b border-border pb-3">Shipping Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {FIELDS.map((f) => (
                <Input
                  key={f.key}
                  label={f.label}
                  type={f.type ?? 'text'}
                  required={f.key !== 'country' && f.key !== 'email'}
                  minLength={f.min}
                  autoComplete={f.autoComplete}
                  value={address[f.key] ?? ''}
                  onChange={(e) => setAddress({ ...address, [f.key]: e.target.value })}
                />
              ))}
            </div>
          </Card>

          <Card className="space-y-3">
            <h2 className="text-base font-semibold text-text-primary border-b border-border pb-3">
              Payment (simulated)
            </h2>
            {OPTIONS.map((o) => (
              <label
                key={o.value}
                className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer ${
                  choice === o.value ? 'border-navy bg-navy/5' : 'border-border hover:bg-background'
                }`}
              >
                <input type="radio" name="payment" checked={choice === o.value} onChange={() => setChoice(o.value)} className="accent-navy mt-1" />
                <span>
                  <span className="text-sm font-semibold text-text-primary block">{o.title}</span>
                  <span className="text-xs text-text-secondary">{o.text}</span>
                </span>
              </label>
            ))}
          </Card>
        </div>

        <div>
          <Card className="space-y-4 lg:sticky lg:top-24">
            <h2 className="font-semibold text-base border-b border-border pb-3">Order Review ({items.length} {items.length === 1 ? 'item' : 'items'})</h2>
            <ul className="max-h-48 overflow-y-auto space-y-2">
              {items.map(({ product, quantity }) => (
                <li key={product.id} className="flex justify-between gap-2 text-xs">
                  <span className="truncate">{quantity} × {product.name}</span>
                  <span className="font-semibold shrink-0">{money(product.price * quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-2 text-xs border-t border-border pt-3">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(currentSubtotal)}</dd></div>
              <div className="flex justify-between"><dt>Estimated tax</dt><dd>{money(tax)}</dd></div>
              <div className="flex justify-between"><dt>Shipping</dt><dd>{shipping === 0 ? 'FREE' : money(shipping)}</dd></div>
              <div className="flex justify-between items-baseline border-t border-border pt-3">
                <dt className="text-sm font-semibold">Total</dt>
                <dd className="text-2xl font-extrabold text-navy">{money(total)}</dd>
              </div>
            </dl>
            {orderMutation.error && <Notice kind="error">{(orderMutation.error as Error).message}</Notice>}
            <Button type="submit" size="lg" className="w-full" loading={orderMutation.isPending}>
              Place Order
            </Button>
          </Card>
        </div>
      </form>
    </div>
  );
};

export default CheckoutPage;
