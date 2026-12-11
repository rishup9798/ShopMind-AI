import React from 'react';
import type { Order } from '../../types';
import { label, money } from '../../lib/format';
import Card from '../ui/Card';

/** Items, totals, address and the simulated payment record. Shared by customer and admin views. */
const OrderSummary: React.FC<{ order: Order }> = ({ order }) => {
  const address = (order.shipping_address ?? {}) as Record<string, string | undefined>;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <Card className="lg:col-span-2 space-y-3">
        <h2 className="text-sm font-semibold border-b border-border pb-2">Items</h2>
        <ul className="divide-y divide-border">
          {order.items?.map((item) => (
            <li key={item.id} className="py-3 flex justify-between gap-3 text-xs">
              <div className="min-w-0">
                <span className="font-semibold block">{item.product_name}</span>
                <span className="text-text-secondary font-mono">SKU: {item.product_sku}</span>
              </div>
              <div className="text-right shrink-0">
                <span className="text-text-secondary">{item.quantity} × {money(item.unit_price)}</span>
                <span className="font-semibold block">{money(item.total_price)}</span>
              </div>
            </li>
          ))}
        </ul>
        <dl className="border-t border-border pt-3 space-y-1.5 text-xs">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(order.subtotal)}</dd></div>
          <div className="flex justify-between"><dt>Tax</dt><dd>{money(order.tax_amount)}</dd></div>
          <div className="flex justify-between"><dt>Shipping</dt><dd>{money(order.shipping_amount)}</dd></div>
          <div className="flex justify-between font-bold text-navy text-sm pt-2 border-t border-border">
            <dt>Order total</dt><dd>{money(order.total)}</dd>
          </div>
        </dl>
      </Card>

      <div className="space-y-6">
        <Card className="text-xs space-y-1">
          <h2 className="text-sm font-semibold border-b border-border pb-2 mb-2">Shipping Address</h2>
          <p className="font-medium">{address.full_name}</p>
          <p className="text-text-secondary">{address.address}</p>
          <p className="text-text-secondary">{[address.city, address.state, address.pincode].filter(Boolean).join(', ')}</p>
          <p className="text-text-secondary">{address.country}</p>
          <p className="text-text-secondary">{address.phone}</p>
        </Card>

        <Card className="text-xs space-y-1">
          <h2 className="text-sm font-semibold border-b border-border pb-2 mb-2">Payment (simulated)</h2>
          <p>Method: {order.payment_method === 'cod' ? 'Cash on delivery' : 'Simulated card'}</p>
          <p className="capitalize">Status: {label(order.payment_status)}</p>
          {order.payment?.transaction_id && <p className="font-mono break-all">Reference: {order.payment.transaction_id}</p>}
          {order.payment?.gateway_response && <p className="text-text-secondary">{order.payment.gateway_response}</p>}
        </Card>
      </div>
    </div>
  );
};

export default OrderSummary;
