import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Package, ArrowRight } from 'lucide-react';
import * as ordersApi from '../../api/orders';
import Badge, { statusBadge } from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import Pagination from '../../components/ui/Pagination';
import { label, money } from '../../lib/format';

const LIMIT = 10;

const OrdersPage: React.FC = () => {
  const navigate = useNavigate();
  const [page, setPage] = useState(0);
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['my-orders', page],
    queryFn: () => ordersApi.list({ skip: page * LIMIT, limit: LIMIT }),
  });

  if (isLoading) return <div className="flex h-64 items-center justify-center"><Spinner /></div>;
  if (error) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;

  if (!data?.items.length) {
    return (
      <EmptyState
        icon={<Package className="w-10 h-10" />}
        title="No orders found"
        description="You have not placed any orders yet."
        actionLabel="Start Shopping"
        onAction={() => navigate('/shop')}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-border divide-y divide-border shadow-xs">
        {data.items.map((order) => (
          <div key={order.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="font-mono text-xs font-bold text-navy">#{order.order_number}</span>
                <Badge variant={statusBadge(order.status)}>{label(order.status)}</Badge>
              </div>
              <p className="text-xs text-text-secondary">
                Placed on {new Date(order.created_at).toLocaleDateString()} • {order.items?.length || 0} items
              </p>
            </div>
            <div className="flex items-center gap-4 justify-between sm:justify-end">
              <span className="text-base font-bold text-text-primary">{money(order.total)}</span>
              <Link to={`/account/orders/${order.id}`} className="inline-flex items-center gap-1 text-xs font-semibold text-navy hover:underline">
                View Details <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>
      <Pagination page={page} limit={LIMIT} total={data.total} onChange={setPage} />
    </div>
  );
};

export default OrdersPage;
