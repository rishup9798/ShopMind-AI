import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { inventoryApi } from '../../api/store';
import * as intelligenceApi from '../../api/intelligence';
import DataTable, { type Column } from '../../components/ui/DataTable';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Notice from '../../components/ui/Notice';
import ErrorState from '../../components/ui/ErrorState';
import PageHeader from '../../components/ui/PageHeader';
import AgentRunner from '../../components/admin/AgentRunner';
import OpenApprovals from '../../components/admin/OpenApprovals';
import type { InventoryRow } from '../../types';

const StockDialog: React.FC<{ row: InventoryRow; onClose: () => void }> = ({ row, onClose }) => {
  const queryClient = useQueryClient();
  const [quantity, setQuantity] = useState(String(row.quantity));
  const [reorderPoint, setReorderPoint] = useState(String(row.reorder_point));
  const [reorderQuantity, setReorderQuantity] = useState(String(row.reorder_quantity));
  const [received, setReceived] = useState(String(row.incoming_quantity || ''));

  const done = () => {
    queryClient.invalidateQueries();
    onClose();
  };
  const save = useMutation({
    mutationFn: () =>
      inventoryApi.update(row.product_id, {
        // Only send the stock count if it was edited, so a sale made meanwhile is not overwritten
        quantity: Number(quantity) === row.quantity ? undefined : Number(quantity),
        reorder_point: Number(reorderPoint),
        reorder_quantity: Number(reorderQuantity),
      }),
    onSuccess: done,
  });
  const receive = useMutation({ mutationFn: () => inventoryApi.receive(row.product_id, Number(received)), onSuccess: done });
  const error = (save.error || receive.error) as Error | null;

  return (
    <Modal isOpen onClose={onClose} title={row.product_name}>
      <div className="space-y-5">
        {error && <Notice kind="error">{error.message}</Notice>}
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <Input label="Units on hand" type="number" min={row.reserved_quantity} step="1" required value={quantity} onChange={(e) => setQuantity(e.target.value)} hint={`${row.reserved_quantity} reserved for open orders`} />
          <Input label="Reorder point" type="number" min="0" step="1" required value={reorderPoint} onChange={(e) => setReorderPoint(e.target.value)} />
          <Input label="Standard reorder quantity" type="number" min="1" step="1" required value={reorderQuantity} onChange={(e) => setReorderQuantity(e.target.value)} />
          <Button type="submit" size="sm" loading={save.isPending}>Save stock settings</Button>
        </form>
        <form
          className="flex items-end gap-2 border-t border-border pt-4"
          onSubmit={(e) => {
            e.preventDefault();
            receive.mutate();
          }}
        >
          <Input label="Receive delivered units" type="number" min="1" step="1" required value={received} onChange={(e) => setReceived(e.target.value)} />
          <Button type="submit" size="sm" variant="success" loading={receive.isPending}>Receive</Button>
        </form>
      </div>
    </Modal>
  );
};

const InventoryPage: React.FC = () => {
  const { data: rows = [], isLoading, error } = useQuery({ queryKey: ['inventory'], queryFn: inventoryApi.list });
  const [editing, setEditing] = useState<InventoryRow | null>(null);
  const [lowOnly, setLowOnly] = useState(false);
  const lowCount = rows.filter((r) => r.is_low_stock).length;

  const columns: Column<InventoryRow>[] = [
    {
      key: 'product',
      header: 'Product',
      render: (i) => (
        <div className="min-w-40">
          <span className="font-semibold block text-xs">{i.product_name}</span>
          <span className="text-[11px] font-mono text-text-secondary">SKU: {i.sku}</span>
        </div>
      ),
    },
    { key: 'quantity', header: 'On hand' },
    { key: 'reserved_quantity', header: 'Reserved' },
    { key: 'available', header: 'Available', render: (i) => <span className={`font-bold ${i.is_low_stock ? 'text-error' : 'text-green'}`}>{i.available_quantity}</span> },
    { key: 'incoming_quantity', header: 'Incoming' },
    { key: 'reorder_point', header: 'Reorder at' },
    { key: 'status', header: 'Status', render: (i) => <Badge variant={i.is_low_stock ? 'error' : 'success'} dot>{i.is_low_stock ? 'Low stock' : 'OK'}</Badge> },
    { key: 'actions', header: '', render: (i) => <Button size="sm" variant="secondary" onClick={() => setEditing(i)} aria-label={`Manage ${i.product_name}`}>Manage</Button> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory"
        subtitle="Stock on hand, reservations and incoming reorders"
        actions={
          <label className="flex items-center gap-2 text-xs font-medium">
            <input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} className="accent-navy" />
            Low stock only ({lowCount})
          </label>
        }
      />
      <Card className="space-y-3">
        <p className="text-xs text-text-secondary">
          The operations agent checks stock against reorder points and proposes purchase quantities for your approval.
        </p>
        <AgentRunner resultType="operations_optimization" buttonLabel="Run operations agent" run={intelligenceApi.analyzeOperations} />
      </Card>
      <OpenApprovals type="reorder" title="Reorder recommendations to review" />
      {error ? (
        <ErrorState message={(error as Error).message} />
      ) : (
        <DataTable columns={columns} data={lowOnly ? rows.filter((r) => r.is_low_stock) : rows} isLoading={isLoading} />
      )}
      {editing && <StockDialog row={editing} onClose={() => setEditing(null)} />}
    </div>
  );
};

export default InventoryPage;
