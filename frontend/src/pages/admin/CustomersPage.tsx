import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { customersApi } from '../../api/store';
import Pagination from '../../components/ui/Pagination';
import ErrorState from '../../components/ui/ErrorState';
import DataTable, { Column } from '../../components/ui/DataTable';
import Badge from '../../components/ui/Badge';
import type { User } from '../../types';

const CustomersPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const limit = 20;
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-customers', search, page],
    queryFn: () => customersApi.list({ search: search || undefined, skip: page * limit, limit }),
  });

  const columns: Column<User>[] = [
    {
      key: 'full_name',
      header: 'Customer',
      render: (u) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-navy/10 text-navy font-bold text-xs flex items-center justify-center shrink-0">
            {u.full_name?.charAt(0) || 'U'}
          </div>
          <div>
            <span className="font-semibold text-text-primary block">{u.full_name}</span>
            <span className="text-[11px] text-text-secondary">{u.email}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (u) => (
        <Badge variant={u.role === 'admin' ? 'purple' : 'neutral'} dot>
          {u.role}
        </Badge>
      ),
    },
    {
      key: 'is_active',
      header: 'Account Status',
      render: (u) => (
        <Badge variant={u.is_active ? 'success' : 'error'}>
          {u.is_active ? 'Active' : 'Disabled'}
        </Badge>
      ),
    },
    {
      key: 'created_at',
      header: 'Registered On',
      render: (u) => (
        <span className="text-xs text-text-secondary">
          {new Date(u.created_at).toLocaleDateString()}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-primary">
          Customer Directory
        </h1>
        <p className="text-xs text-text-secondary mt-1">
          Registered customer accounts
        </p>
      </div>

      <input
        type="search"
        aria-label="Search customers"
        placeholder="Search by name or email..."
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(0);
        }}
        className="w-full max-w-sm text-xs px-3 py-2 bg-white rounded-lg border border-border"
      />
      {error ? (
        <ErrorState message={(error as Error).message} />
      ) : (
        <DataTable columns={columns} data={data?.items ?? []} isLoading={isLoading} />
      )}
      <Pagination page={page} limit={limit} total={data?.total ?? 0} onChange={setPage} />
    </div>
  );
};

export default CustomersPage;
