import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import * as ordersApi from '../../api/orders';
import Badge, { statusBadge } from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import Button from '../../components/ui/Button';
import Notice from '../../components/ui/Notice';
import OrderSummary from '../../components/orders/OrderSummary';
import { dateTime, label } from '../../lib/format';

const NEXT = { pending: 'processing', processing: 'shipped', shipped: 'delivered' } as const;

const AdminOrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { data: order, isLoading, error } = useQuery({ queryKey: ['admin-order', id], queryFn: () => ordersApi.get(id!), enabled: !!id });
  const next = order ? NEXT[order.status as keyof typeof NEXT] : undefined;
  const action = useMutation({
    mutationFn: (kind: 'advance' | 'cancel') => (kind === 'cancel' ? ordersApi.cancel(id!) : ordersApi.updateStatus(id!, next!)),
    onSettled: () => queryClient.invalidateQueries(),
  });

  if (isLoading) return <div className="flex h-64 items-center justify-center"><Spinner /></div>;
  if (!order) {
    return (
      <div className="p-8 bg-white rounded-xl border border-border text-center">
        <h3 className="text-sm font-semibold">{(error as Error | null)?.message ?? 'Order not found'}</h3>
        <Link to="/admin/orders" className="text-xs text-navy underline mt-2 inline-block">Return to orders</Link>
      </div>
    );
  }

  const canCancel = ['pending', 'processing', 'payment_failed'].includes(order.status);

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-start gap-3">
        <Link to="/admin/orders" aria-label="Back to orders" className="p-1.5 rounded-lg border border-border bg-white text-text-secondary hover:text-navy">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-xl font-bold tracking-tight font-mono">Order #{order.order_number}</h1>
            <Badge variant={statusBadge(order.status)}>{label(order.status)}</Badge>
            <Badge variant={statusBadge(order.payment_status)}>payment {label(order.payment_status)}</Badge>
          </div>
          <p className="text-xs text-text-secondary mt-1">
            {order.customer_name} ({order.customer_email}) · placed {dateTime(order.created_at)}
          </p>
        </div>
      </div>

      {action.error && <Notice kind="error">{(action.error as Error).message}</Notice>}
      <div className="flex flex-wrap gap-2">
        {next && (
          <Button size="sm" loading={action.isPending && action.variables === 'advance'} onClick={() => action.mutate('advance')}>
            Mark as {next}
          </Button>
        )}
        {canCancel && (
          <Button size="sm" variant="secondary" onClick={() => window.confirm('Cancel this order?') && action.mutate('cancel')}>
            Cancel order
          </Button>
        )}
      </div>

      <OrderSummary order={order} />
    </div>
  );
};

export default AdminOrderDetailPage;
