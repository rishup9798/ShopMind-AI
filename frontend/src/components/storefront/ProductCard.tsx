import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import type { Product } from '../../types';
import StarRating from '../ui/StarRating';
import { useCartStore, stockOf } from '../../store/cart';
import ProductImage, { primaryImage } from '../ui/ProductImage';

interface ProductCardProps {
  product: Product;
}

const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const addItem = useCartStore((s) => s.addItem);
  const [feedback, setFeedback] = React.useState<{ ok: boolean; text: string } | null>(null);
  const soldOut = stockOf(product) <= 0;

  const add = async () => {
    try {
      await addItem(product, 1);
      setFeedback({ ok: true, text: 'Added to cart' });
    } catch (err) {
      setFeedback({ ok: false, text: (err as Error).message });
    }
    setTimeout(() => setFeedback(null), 3000);
  };

  const hasDiscount = product.original_price && product.original_price > product.price;

  return (
    <div className="group bg-white rounded-xl border border-border hover:border-navy/30 transition-all duration-200 overflow-hidden flex flex-col shadow-xs hover:shadow-md">
      <Link to={`/product/${product.id}`} className="relative block aspect-square bg-background/50 overflow-hidden">
        <ProductImage
          src={primaryImage(product)}
          alt={product.name}
          className="w-full h-full object-center group-hover:scale-105 transition-transform duration-300"
        />
        {hasDiscount && (
          <span className="absolute top-2.5 left-2.5 bg-error text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-xs">
            Sale
          </span>
        )}
        {product.is_featured && (
          <span className="absolute top-2.5 right-2.5 bg-navy text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-xs">
            Featured
          </span>
        )}
      </Link>

      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          {product.brand && (
            <p className="text-[11px] font-medium uppercase tracking-wider text-text-secondary mb-1">
              {product.brand}
            </p>
          )}
          <Link
            to={`/product/${product.id}`}
            className="font-semibold text-sm text-text-primary hover:text-navy line-clamp-2 transition-colors mb-1.5"
            title={product.name}
          >
            {product.name}
          </Link>
          <div className="mb-3">
            <StarRating rating={product.rating || 0} size="sm" showCount count={product.review_count || 0} />
          </div>
        </div>

        {feedback && (
          <p role="status" className={`text-[11px] mb-2 ${feedback.ok ? 'text-green' : 'text-error'}`}>{feedback.text}</p>
        )}
        {soldOut && <p className="text-[11px] mb-2 text-error font-medium">Out of stock</p>}
        <div className="flex items-center justify-between pt-2 border-t border-border">
          <div>
            <div className="flex flex-wrap items-baseline gap-1.5">
              <span className="text-base font-bold text-navy">
                ${product.price.toFixed(2)}
              </span>
              {hasDiscount && (
                <span className="text-xs text-text-secondary line-through">
                  ${product.original_price!.toFixed(2)}
                </span>
              )}
            </div>
          </div>

          <button
            onClick={add}
            disabled={soldOut}
            className="p-2 rounded-lg bg-navy/5 text-navy hover:bg-navy hover:text-white transition-colors shrink-0 disabled:opacity-40 disabled:pointer-events-none"
            title="Add to Cart"
            aria-label={`Add ${product.name} to cart`}
          >
            <ShoppingBag className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
