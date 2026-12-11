import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit, Trash2, Search } from 'lucide-react';
import * as productsApi from '../../api/products';
import DataTable, { Column } from '../../components/ui/DataTable';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import type { Product } from '../../types';
import ProductImage, { primaryImage } from '../../components/ui/ProductImage';
import Pagination from '../../components/ui/Pagination';
import Notice from '../../components/ui/Notice';

const ProductsPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const limit = 15;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-products', search, page],
    queryFn: () =>
      productsApi.list({
        search: search || undefined,
        skip: page * limit,
        limit,
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => productsApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    },
  });

  const columns: Column<Product>[] = [
    {
      key: 'name',
      header: 'Product',
      render: (p) => (
        <div className="flex items-center gap-3">
          <ProductImage src={primaryImage(p)} alt="" className="w-9 h-9 rounded-lg border border-border shrink-0" />
          <div>
            <span className="font-semibold text-text-primary block truncate max-w-xs">
              {p.name}
            </span>
            <span className="text-text-secondary text-[11px] font-mono">SKU: {p.sku}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (p) => (
        <span className="text-xs text-text-secondary">
          {p.category?.name || 'Uncategorized'}
        </span>
      ),
    },
    {
      key: 'price',
      header: 'Price',
      render: (p) => (
        <span className="font-semibold text-navy">${p.price.toFixed(2)}</span>
      ),
    },
    {
      key: 'inventory',
      header: 'Stock',
      render: (p) => {
        const qty = p.inventory?.available_quantity || 0;
        return (
          <Badge variant={qty <= 5 ? 'error' : qty <= 15 ? 'warning' : 'success'} dot>
            {qty} units
          </Badge>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (p) => (
        <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => navigate(`/admin/products/${p.id}`)}
            className="p-1.5 text-text-secondary hover:text-navy rounded hover:bg-background"
            title="Edit Product"
            aria-label={`Edit ${p.name}`}
          >
            <Edit className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              if (confirm(`Remove ${p.name} from the store? Past orders keep their records.`)) deleteMutation.mutate(p.id);
            }}
            className="p-1.5 text-text-secondary hover:text-error rounded hover:bg-background"
            title="Delete Product"
            aria-label={`Delete ${p.name}`}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">
            Product Catalog
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            Manage store merchandise, inventory allocations, and pricing
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => navigate('/admin/products/new')}
        >
          Add Product
        </Button>
      </div>

      {/* Search Input */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input
            type="search"
            aria-label="Search products"
            placeholder="Search products by title or SKU..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            className="w-full text-xs pl-9 pr-4 py-2 bg-white rounded-lg border border-border focus:outline-none focus:ring-1 focus:ring-navy"
          />
        </div>
      </div>

      {(error || deleteMutation.error) && <Notice kind="error">{((error || deleteMutation.error) as Error).message}</Notice>}

      {/* Table */}
      <DataTable
        columns={columns}
        data={data?.items || []}
        isLoading={isLoading}
        onRowClick={(p) => navigate(`/admin/products/${p.id}`)}
      />
      <Pagination page={page} limit={limit} total={data?.total ?? 0} onChange={setPage} />
    </div>
  );
};

export default ProductsPage;
