import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import * as ordersApi from '../../api/orders';
import DataTable, { type Column } from '../../components/ui/DataTable';
import Badge, { statusBadge } from '../../components/ui/Badge';
import Pagination from '../../components/ui/Pagination';
import PageHeader from '../../components/ui/PageHeader';
import ErrorState from '../../components/ui/ErrorState';
import { label, money } from '../../lib/format';
import type { Order } from '../../types';

const LIMIT = 20;
const TABS = ['all', 'pending', 'processing', 'shipped', 'delivered', 'cancelled', 'payment_failed'];

const AdminOrdersPage: React.FC = () => {
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(0);
  const navigate = useNavigate();
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-orders', status, page],
    queryFn: () => ordersApi.list({ skip: page * LIMIT, limit: LIMIT, status_filter: status === 'all' ? undefined : status }),
  });

  const columns: Column<Order>[] = [
    { key: 'order_number', header: 'Order #', render: (o) => <span className="font-mono text-xs font-bold text-navy whitespace-nowrap">#{o.order_number}</span> },
    { key: 'customer', header: 'Customer', render: (o) => <span className="text-xs">{o.customer_name ?? o.customer_email}</span> },
    { key: 'created_at', header: 'Date', render: (o) => <span className="text-xs text-text-secondary">{new Date(o.created_at).toLocaleDateString()}</span> },
    { key: 'items', header: 'Items', render: (o) => <span className="text-xs">{o.items?.length ?? 0}</span> },
    { key: 'total', header: 'Total', render: (o) => <span className="font-bold text-navy">{money(o.total)}</span> },
    { key: 'status', header: 'Status', render: (o) => <Badge variant={statusBadge(o.status)} dot>{label(o.status)}</Badge> },
    { key: 'payment', header: 'Payment', render: (o) => <Badge variant={statusBadge(o.payment_status)}>{label(o.payment_status)}</Badge> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Customer Orders" subtitle="Payments shown here are simulated" />
      <div className="flex flex-wrap gap-1 bg-white p-1 rounded-lg border border-border w-fit">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => {
              setStatus(tab);
              setPage(0);
            }}
            aria-pressed={status === tab}
            className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize ${status === tab ? 'bg-navy text-white' : 'text-text-secondary hover:text-text-primary'}`}
          >
            {label(tab)}
          </button>
        ))}
      </div>
      {error ? (
        <ErrorState message={(error as Error).message} />
      ) : (
        <DataTable columns={columns} data={data?.items ?? []} isLoading={isLoading} onRowClick={(o) => navigate(`/admin/orders/${o.id}`)} />
      )}
      <Pagination page={page} limit={LIMIT} total={data?.total ?? 0} onChange={setPage} />
    </div>
  );
};

export default AdminOrdersPage;
