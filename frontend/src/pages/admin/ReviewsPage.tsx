import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import * as reviewsApi from '../../api/reviews';
import * as intelligenceApi from '../../api/intelligence';
import DataTable, { type Column } from '../../components/ui/DataTable';
import StarRating from '../../components/ui/StarRating';
import Card from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import Pagination from '../../components/ui/Pagination';
import ErrorState from '../../components/ui/ErrorState';
import AgentRunner from '../../components/admin/AgentRunner';
import ProductSelect from '../../components/admin/ProductSelect';
import type { Review } from '../../types';

const LIMIT = 20;

const ReviewsPage: React.FC = () => {
  const [productId, setProductId] = useState('');
  const [page, setPage] = useState(0);
  const { data, isLoading, error } = useQuery({
    queryKey: ['reviews', 'admin', productId, page],
    queryFn: () => reviewsApi.list({ product_id: productId || undefined, skip: page * LIMIT, limit: LIMIT }),
  });

  const columns: Column<Review>[] = [
    { key: 'product', header: 'Product', render: (r) => <span className="text-xs font-medium">{r.product_name}</span> },
    { key: 'rating', header: 'Rating', render: (r) => <StarRating rating={r.rating} size="sm" /> },
    {
      key: 'body',
      header: 'Review',
      render: (r) => (
        <div className="max-w-md min-w-48">
          {r.title && <span className="font-semibold block text-xs">{r.title}</span>}
          <p className="text-text-secondary text-xs">{r.body}</p>
        </div>
      ),
    },
    { key: 'verified', header: 'Purchase', render: (r) => <span className="text-xs">{r.is_verified_purchase ? 'Verified' : 'Not verified'}</span> },
    { key: 'date', header: 'Date', render: (r) => <span className="text-xs text-text-secondary">{new Date(r.created_at).toLocaleDateString()}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Customer Sentiment & Reviews" subtitle="Choose a product to analyze its reviews" />
      <Card className="space-y-3 max-w-2xl">
        <ProductSelect
          optional
          value={productId}
          onChange={(id) => {
            setProductId(id);
            setPage(0);
          }}
        />
        {productId ? (
          <AgentRunner
            resultType="customer_sentiment"
            buttonLabel="Analyze sentiment"
            run={() => intelligenceApi.analyzeReviews(productId)}
            productId={productId}
          />
        ) : (
          <p className="text-xs text-text-secondary">Select a product above to run the sentiment agent.</p>
        )}
      </Card>
      {error ? (
        <ErrorState message={(error as Error).message} />
      ) : (
        <DataTable columns={columns} data={data?.items ?? []} isLoading={isLoading} emptyTitle="No reviews" />
      )}
      <Pagination page={page} limit={LIMIT} total={data?.total ?? 0} onChange={setPage} />
    </div>
  );
};

export default ReviewsPage;
