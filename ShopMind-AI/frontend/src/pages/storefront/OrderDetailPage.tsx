import React from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import * as ordersApi from '../../api/orders';
import { useCartStore } from '../../store/cart';
import Badge, { statusBadge } from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import Button from '../../components/ui/Button';
import Notice from '../../components/ui/Notice';
import OrderSummary from '../../components/orders/OrderSummary';
import { dateTime, label } from '../../lib/format';

const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const justPlaced = (useLocation().state as { justPlaced?: boolean } | null)?.justPlaced;
  const queryClient = useQueryClient();
  const loadCart = useCartStore((s) => s.load);

  const { data: order, isLoading, error } = useQuery({
    queryKey: ['order', id],
    queryFn: () => ordersApi.get(id!),
    enabled: !!id,
  });

  const action = useMutation({
    mutationFn: (kind: 'retry' | 'cancel') => (kind === 'retry' ? ordersApi.pay(id!, 'success') : ordersApi.cancel(id!)),
    onSuccess: async () => {
      await queryClient.invalidateQueries();
      await loadCart();
    },
  });

  if (isLoading) return <div className="flex h-64 items-center justify-center"><Spinner /></div>;

  if (!order) {
    return (
      <div className="p-8 bg-white rounded-xl border border-border text-center">
        <h3 className="text-sm font-semibold">{(error as Error | null)?.message ?? 'Order not found'}</h3>
        <Link to="/account/orders" className="text-xs text-navy underline mt-2 inline-block">Return to orders</Link>
      </div>
    );
  }

  const failed = order.status === 'payment_failed';
  const canCancel = ['pending', 'processing', 'payment_failed'].includes(order.status);

  return (
    <div className="space-y-6">
      <div>
        <Link to="/account/orders" className="inline-flex items-center gap-1 text-xs text-text-secondary hover:text-navy mb-2">
          <ArrowLeft className="w-3 h-3" /> Back to Orders
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-lg font-bold font-mono">#{order.order_number}</h2>
          <Badge variant={statusBadge(order.status)}>{label(order.status)}</Badge>
          <Badge variant={statusBadge(order.payment_status)}>payment {label(order.payment_status)}</Badge>
        </div>
        <p className="text-xs text-text-secondary mt-1">Placed on {dateTime(order.created_at)}</p>
      </div>

      {failed && <Notice kind="error">The simulated payment was declined. No stock is reserved for this order.</Notice>}
      {justPlaced && !failed && <Notice kind="success">Your order has been placed.</Notice>}
      {action.error && <Notice kind="error">{(action.error as Error).message}</Notice>}

      {(failed || canCancel) && (
        <div className="flex flex-wrap gap-2">
          {failed && (
            <Button size="sm" loading={action.isPending && action.variables === 'retry'} onClick={() => action.mutate('retry')}>
              Retry simulated payment
            </Button>
          )}
          {canCancel && (
            <Button
              size="sm"
              variant="secondary"
              loading={action.isPending && action.variables === 'cancel'}
              onClick={() => window.confirm('Cancel this order?') && action.mutate('cancel')}
            >
              Cancel order
            </Button>
          )}
        </div>
      )}

      <OrderSummary order={order} />
    </div>
  );
};

export default OrderDetailPage;
