import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Heart } from 'lucide-react';
import { wishlistApi } from '../../api/store';
import { useCartStore, stockOf } from '../../store/cart';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import Spinner from '../../components/ui/Spinner';
import Button from '../../components/ui/Button';
import Notice from '../../components/ui/Notice';
import ProductImage, { primaryImage } from '../../components/ui/ProductImage';
import { money } from '../../lib/format';
import type { Product } from '../../types';

const WishlistPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const addItem = useCartStore((s) => s.addItem);
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['wishlist'], queryFn: wishlistApi.get });
  const remove = useMutation({
    mutationFn: wishlistApi.remove,
    onSuccess: (list) => queryClient.setQueryData(['wishlist'], list),
  });
  const toCart = useMutation({ mutationFn: (product: Product) => addItem(product, 1) });

  if (isLoading) return <div className="flex h-64 items-center justify-center"><Spinner /></div>;
  if (error) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;

  if (!data?.items.length) {
    return (
      <EmptyState
        icon={<Heart className="w-10 h-10" />}
        title="Your Wishlist is empty"
        description="Save products from their product page."
        actionLabel="Explore Catalog"
        onAction={() => navigate('/shop')}
      />
    );
  }

  return (
    <div className="space-y-3">
      {toCart.error && <Notice kind="error">{(toCart.error as Error).message}</Notice>}
      {toCart.isSuccess && <Notice kind="success">Added to your cart.</Notice>}
      <ul className="bg-white rounded-xl border border-border divide-y divide-border">
        {data.items.map(({ id, product_id, product }) => (
          <li key={id} className="p-4 flex flex-wrap items-center gap-4">
            <ProductImage src={primaryImage(product)} alt={product?.name ?? ''} className="w-16 h-16 rounded-lg border border-border" />
            <div className="flex-1 min-w-40">
              <Link to={`/product/${product_id}`} className="text-sm font-semibold hover:text-navy block">{product?.name}</Link>
              <span className="text-xs text-text-secondary">{money(product?.price)}</span>
            </div>
            <Button size="sm" disabled={!product || stockOf(product) <= 0} onClick={() => product && toCart.mutate(product)}>
              {product && stockOf(product) > 0 ? 'Add to cart' : 'Out of stock'}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => remove.mutate(product_id)}>Remove</Button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default WishlistPage;
