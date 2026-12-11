import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { pricingApi, auditApi } from '../../api/store';
import * as intelligenceApi from '../../api/intelligence';
import DataTable, { type Column } from '../../components/ui/DataTable';
import Badge, { statusBadge } from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import ErrorState from '../../components/ui/ErrorState';
import AgentRunner from '../../components/admin/AgentRunner';
import ProductSelect from '../../components/admin/ProductSelect';
import OpenApprovals from '../../components/admin/OpenApprovals';
import { dateTime, label, money } from '../../lib/format';
import type { PricingRecommendation } from '../../types';

const PricingPage: React.FC = () => {
  const [productId, setProductId] = useState('');
  const { data = [], isLoading, error } = useQuery({ queryKey: ['pricing'], queryFn: pricingApi.list });
  const { data: history = [] } = useQuery({
    queryKey: ['audit', 'product'],
    queryFn: () => auditApi.list({ entity_type: 'product', limit: 200 }),
  });
  const priceChanges = history.filter((h) => h.new_value && 'price' in h.new_value).slice(0, 15);

  const columns: Column<PricingRecommendation>[] = [
    { key: 'product', header: 'Product', render: (r) => <span className="text-xs font-medium">{r.product_name ?? r.product_id}</span> },
    { key: 'current', header: 'Price then', render: (r) => <span className="text-xs">{money(r.current_price)}</span> },
    { key: 'recommended', header: 'Recommended', render: (r) => <span className="text-xs font-bold text-navy">{money(r.recommended_price)}</span> },
    { key: 'margin', header: 'Est. margin', render: (r) => <span className="text-xs">{r.estimated_margin != null ? `${r.estimated_margin}%` : '—'}</span> },
    { key: 'status', header: 'Status', render: (r) => <Badge variant={statusBadge(r.status)} dot>{label(r.status)}</Badge> },
    { key: 'created', header: 'Created', render: (r) => <span className="text-xs text-text-secondary">{dateTime(r.created_at)}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Pricing" subtitle="Recommendations from recorded costs, sales and competitor prices" />
      <Card className="space-y-3 max-w-2xl">
        <ProductSelect value={productId} onChange={setProductId} />
        <AgentRunner
          resultType="pricing_recommendation"
          buttonLabel="Run pricing analysis"
          run={() => intelligenceApi.analyzePricing(productId)}
          productId={productId || undefined}
          disabled={!productId}
        />
      </Card>
      <OpenApprovals type="price_change" />
      {error ? (
        <ErrorState message={(error as Error).message} />
      ) : (
        <DataTable columns={columns} data={data} isLoading={isLoading} emptyTitle="No recommendations yet" />
      )}
      <Card className="space-y-2">
        <h2 className="text-sm font-semibold">Price change history</h2>
        {priceChanges.length === 0 ? (
          <p className="text-xs text-text-secondary">No price changes recorded yet.</p>
        ) : (
          <ul className="divide-y divide-border text-xs">
            {priceChanges.map((h) => (
              <li key={h.id} className="py-2 flex flex-wrap justify-between gap-2">
                <span>
                  {data.find((r) => r.product_id === h.entity_id)?.product_name ?? `Product ${h.entity_id?.slice(0, 8)}`}:{' '}
                  {money(h.old_value?.price as number)} → <strong>{money(h.new_value?.price as number)}</strong>
                </span>
                <span className="text-text-secondary">{label(h.action)} · {h.user_email} · {dateTime(h.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
};

export default PricingPage;
