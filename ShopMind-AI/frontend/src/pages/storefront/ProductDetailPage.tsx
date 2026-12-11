import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ShoppingBag, Heart, Truck, Check } from 'lucide-react';
import * as productsApi from '../../api/products';
import * as reviewsApi from '../../api/reviews';
import { useCartStore, stockOf } from '../../store/cart';
import { useMeta } from '../../hooks/useMeta';
import { wishlistApi } from '../../api/store';
import ProductImage from '../../components/ui/ProductImage';
import Notice from '../../components/ui/Notice';
import { useAuthStore } from '../../store/auth';
import StarRating, { StarRatingInput } from '../../components/ui/StarRating';
import ReviewCard from '../../components/storefront/ReviewCard';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';

const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewBody, setReviewBody] = useState('');
  const [addedNotice, setAddedNotice] = useState(false);
  const [cartError, setCartError] = useState('');

  const queryClient = useQueryClient();

  useEffect(() => {
    setQuantity(1);
    setSelectedImageIndex(0);
    setCartError('');
  }, [id]);
  const addItem = useCartStore((s) => s.addItem);
  const { isAuthenticated } = useAuthStore();
  const meta = useMeta();

  const { data: wishlist } = useQuery({ queryKey: ['wishlist'], queryFn: wishlistApi.get, enabled: isAuthenticated });
  const saved = !!wishlist?.items.some((i) => i.product_id === id);
  const toggleWishlist = useMutation({
    mutationFn: () => (saved ? wishlistApi.remove(id!) : wishlistApi.add(id!)),
    onSuccess: (list) => queryClient.setQueryData(['wishlist'], list),
  });

  const { data: product, isLoading } = useQuery({
    queryKey: ['product', id],
    queryFn: () => productsApi.get(id!),
    enabled: !!id,
  });

  const { data: reviewPage } = useQuery({
    queryKey: ['reviews', id],
    queryFn: () => reviewsApi.list({ product_id: id!, limit: 50 }),
    enabled: !!id,
  });

  const reviewMutation = useMutation({
    mutationFn: (data: { rating: number; title: string; body: string }) =>
      reviewsApi.submit({
        product_id: id!,
        rating: data.rating,
        title: data.title,
        body: data.body,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews', id] });
      queryClient.invalidateQueries({ queryKey: ['product', id] });
      setReviewTitle('');
      setReviewBody('');
      setReviewRating(5);
    },
  });

  const reviews = reviewPage?.items ?? [];

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-text-primary">Product not found</h2>
        <Link to="/shop" className="text-navy text-sm font-semibold hover:underline mt-2 inline-block">
          Return to Catalog
        </Link>
      </div>
    );
  }

  const images = product.images?.length ? product.images : [{ url: undefined }];
  const stock = stockOf(product);

  const handleAddToCart = async () => {
    setCartError('');
    try {
      await addItem(product, quantity);
      setAddedNotice(true);
      setTimeout(() => setAddedNotice(false), 2500);
    } catch (err) {
      setCartError((err as Error).message);
    }
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewBody.trim()) return;
    reviewMutation.mutate({
      rating: reviewRating,
      title: reviewTitle.trim(),
      body: reviewBody.trim(),
    });
  };

  const hasDiscount = product.original_price && product.original_price > product.price;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-16">
      {/* Breadcrumb */}
      <nav className="text-xs text-text-secondary flex items-center gap-2">
        <Link to="/" className="hover:text-navy">Home</Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-navy">Shop</Link>
        {product.category && (
          <>
            <span>/</span>
            <Link to={`/shop?category=${product.category.id}`} className="hover:text-navy">
              {product.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-text-primary font-medium truncate max-w-xs">{product.name}</span>
      </nav>

      {/* Main Product Info */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Gallery */}
        <div className="space-y-4">
          <div className="aspect-square rounded-2xl overflow-hidden bg-background border border-border shadow-xs">
            <ProductImage
              src={images[selectedImageIndex]?.url ?? images[0].url}
              alt={product.name}
              className="w-full h-full"
            />
          </div>

          {images.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-2">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`w-20 h-20 rounded-lg overflow-hidden border-2 transition-all shrink-0 ${
                    selectedImageIndex === idx ? 'border-navy shadow-xs' : 'border-border opacity-70 hover:opacity-100'
                  }`}
                >
                  <ProductImage src={img.url} alt={`View ${idx + 1}`} className="w-full h-full" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & Action */}
        <div className="space-y-6">
          <div>
            {product.brand && (
              <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1">
                {product.brand}
              </p>
            )}
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary mb-2">
              {product.name}
            </h1>
            <div className="flex items-center gap-3">
              <StarRating rating={product.rating || 0} size="md" showCount count={product.review_count || 0} />
              <span className="text-xs text-text-secondary">|</span>
              <span className="text-xs font-mono text-text-secondary">SKU: {product.sku}</span>
            </div>
          </div>

          {/* Pricing */}
          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-navy">
              ${product.price.toFixed(2)}
            </span>
            {hasDiscount && (
              <>
                <span className="text-base text-text-secondary line-through">
                  ${product.original_price!.toFixed(2)}
                </span>
                <span className="text-xs font-semibold text-error bg-error/10 px-2 py-0.5 rounded">
                  Save ${(product.original_price! - product.price).toFixed(2)}
                </span>
              </>
            )}
          </div>

          {/* Stock / Availability */}
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${product.inventory && product.inventory.available_quantity > 0 ? 'bg-green' : 'bg-error'}`} />
            <span className="text-xs font-medium text-text-primary">
              {product.inventory && product.inventory.available_quantity > 0
                ? `In Stock (${product.inventory.available_quantity} available)`
                : 'Out of Stock'}
            </span>
          </div>

          {/* Short description */}
          <p className="text-sm text-text-secondary leading-relaxed">
            {product.short_description || product.description}
          </p>

          {/* Quantity & CTA */}
          <div className="pt-4 border-t border-border space-y-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center border border-border rounded-lg bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="px-3 py-2 text-text-secondary hover:text-navy"
                >
                  -
                </button>
                <span className="px-4 py-2 text-sm font-semibold text-text-primary">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(stock, 1), q + 1))}
                  aria-label="Increase quantity"
                  className="px-3 py-2 text-text-secondary hover:text-navy"
                >
                  +
                </button>
              </div>

              <Button
                variant="primary"
                size="lg"
                className="flex-1"
                leftIcon={addedNotice ? <Check className="w-4 h-4 text-green" /> : <ShoppingBag className="w-4 h-4" />}
                onClick={handleAddToCart}
                disabled={stock <= 0}
              >
                {stock <= 0 ? 'Out of Stock' : addedNotice ? 'Added to Cart!' : 'Add to Cart'}
              </Button>

              {isAuthenticated && (
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => toggleWishlist.mutate()}
                  loading={toggleWishlist.isPending}
                  aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                  aria-pressed={saved}
                  leftIcon={<Heart className={`w-4 h-4 ${saved ? 'fill-error text-error' : ''}`} />}
                />
              )}
            </div>
            {cartError && <Notice kind="error">{cartError}</Notice>}
            {toggleWishlist.error && <Notice kind="error">{(toggleWishlist.error as Error).message}</Notice>}
          </div>

          {meta && (
            <div className="flex items-center gap-2 pt-4 border-t border-border text-xs text-text-secondary">
              <Truck className="w-4 h-4 text-navy shrink-0" />
              <span>Free shipping on orders over ${meta.free_shipping_over}. Payments are simulated.</span>
            </div>
          )}

          {/* Specifications */}
          {product.specifications && Object.keys(product.specifications).length > 0 && (
            <div className="pt-4 border-t border-border">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-3">
                Technical Specifications
              </h3>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                {Object.entries(product.specifications).map(([key, val]) => (
                  <div key={key} className="flex justify-between py-1 border-b border-border/50">
                    <dt className="text-text-secondary capitalize">{key}:</dt>
                    <dd className="font-medium text-text-primary text-right">{val}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section className="pt-10 border-t border-border space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-text-primary">
              Customer Reviews
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              What customers say about this product
            </p>
          </div>
        </div>

        {/* Submit Review Form */}
        <div className="bg-white p-6 rounded-xl border border-border shadow-xs max-w-2xl">
          <h3 className="text-sm font-semibold text-text-primary mb-3">
            Write a Review
          </h3>
          {isAuthenticated ? (
            <form onSubmit={handleSubmitReview} className="space-y-4">
              {reviewMutation.error && <Notice kind="error">{(reviewMutation.error as Error).message}</Notice>}
              {reviewMutation.isSuccess && <Notice kind="success">Thanks, your review was posted.</Notice>}
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                  Rating
                </label>
                <StarRatingInput value={reviewRating} onChange={setReviewRating} />
              </div>

              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                  Title (Optional)
                </label>
                <input
                  type="text"
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  aria-label="Review title"
                  placeholder="Summarize your experience..."
                  className="w-full text-xs p-2 rounded-lg border border-border focus:outline-none focus:ring-1 focus:ring-navy"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                  Review
                </label>
                <textarea
                  aria-label="Review"
                  required
                  rows={3}
                  value={reviewBody}
                  onChange={(e) => setReviewBody(e.target.value)}
                  placeholder="What did you like or dislike about this product?"
                  className="w-full text-xs p-2 rounded-lg border border-border focus:outline-none focus:ring-1 focus:ring-navy"
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="sm"
                loading={reviewMutation.isPending}
              >
                Submit Review
              </Button>
            </form>
          ) : (
            <p className="text-xs text-text-secondary">
              Please{' '}
              <Link to="/login" className="text-navy font-semibold underline">
                sign in
              </Link>{' '}
              to submit a product review.
            </p>
          )}
        </div>

        {/* Reviews List */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.length === 0 ? (
            <p className="text-xs text-text-secondary italic col-span-2">
              No reviews yet. Be the first to share your thoughts!
            </p>
          ) : (
            reviews.map((r) => <ReviewCard key={r.id} review={r} />)
          )}
        </div>
      </section>
    </div>
  );
};

export default ProductDetailPage;
