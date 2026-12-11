import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, ArrowRight, ShoppingBag } from 'lucide-react';
import { useCartStore, stockOf } from '../../store/cart';
import { useMeta } from '../../hooks/useMeta';
import { orderTotals } from '../../lib/totals';
import ProductImage, { primaryImage } from '../../components/ui/ProductImage';
import Notice from '../../components/ui/Notice';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';

const CartPage: React.FC = () => {
  const { items, error, removeItem, updateQuantity, subtotal } = useCartStore();
  const meta = useMeta();
  const navigate = useNavigate();

  const currentSubtotal = subtotal();
  const { tax, shipping, total } = orderTotals(currentSubtotal, meta);

  if (items.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <EmptyState
          icon={<ShoppingBag className="w-12 h-12" />}
          title="Your Shopping Bag is empty"
          description="You have not added anything to your cart yet."
          actionLabel="Start Shopping"
          onAction={() => navigate('/shop')}
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-primary">
          Shopping Bag
        </h1>
        <p className="text-xs text-text-secondary mt-1">
          Review your items before checkout
        </p>
      </div>

      {error && <Notice kind="error">{error}</Notice>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Items List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-xl border border-border divide-y divide-border shadow-xs">
            {items.map(({ product, quantity }) => (
              <div key={product.id} className="p-4 sm:p-6 flex items-center gap-4">
                <ProductImage
                  src={primaryImage(product)}
                  alt={product.name}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg border border-border shrink-0"
                />

                <div className="flex-1 min-w-0">
                  <Link
                    to={`/product/${product.id}`}
                    className="text-sm font-semibold text-text-primary hover:text-navy truncate block"
                  >
                    {product.name}
                  </Link>
                  <p className="text-xs text-text-secondary mt-0.5">
                    ${product.price.toFixed(2)} each
                  </p>

                  <div className="flex items-center gap-4 mt-3">
                    <div className="flex items-center border border-border rounded-md bg-white">
                      <button
                        onClick={() => updateQuantity(product.id, quantity - 1).catch(() => undefined)}
                        aria-label={`Decrease quantity of ${product.name}`}
                        className="px-2.5 py-1 text-xs text-text-secondary hover:text-navy"
                      >
                        -
                      </button>
                      <span className="px-3 py-1 text-xs font-semibold text-text-primary">
                        {quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(product.id, quantity + 1).catch(() => undefined)}
                        aria-label={`Increase quantity of ${product.name}`}
                        disabled={quantity >= stockOf(product)}
                        className="px-2.5 py-1 text-xs text-text-secondary hover:text-navy disabled:opacity-30"
                      >
                        +
                      </button>
                    </div>

                    <button
                      onClick={() => removeItem(product.id).catch(() => undefined)}
                      className="text-xs text-error hover:underline flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-base font-bold text-navy">
                    ${(product.price * quantity).toFixed(2)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Order Summary Sidebar */}
        <div>
          <div className="bg-white rounded-xl border border-border p-6 space-y-4 shadow-xs sticky top-24">
            <h3 className="font-semibold text-base text-text-primary border-b border-border pb-3">
              Order Summary
            </h3>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-text-secondary">
                <span>Subtotal:</span>
                <span className="font-medium text-text-primary">${currentSubtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-text-secondary">
                <span>Estimated Tax ({Math.round((meta?.tax_rate ?? 0) * 100)}%):</span>
                <span className="font-medium text-text-primary">${tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-text-secondary">
                <span>Shipping:</span>
                <span className="font-medium text-text-primary">
                  {shipping === 0 ? 'FREE' : `$${shipping.toFixed(2)}`}
                </span>
              </div>
              {shipping === 0 && (
                <p className="text-[11px] text-green font-medium">
                  ✓ Free shipping unlocked!
                </p>
              )}
            </div>

            <div className="border-t border-border pt-3 flex justify-between items-baseline">
              <span className="text-sm font-semibold text-text-primary">Total:</span>
              <span className="text-2xl font-extrabold text-navy">${total.toFixed(2)}</span>
            </div>

            <Button
              variant="primary"
              size="lg"
              className="w-full"
              rightIcon={<ArrowRight className="w-4 h-4" />}
              onClick={() => navigate('/checkout')}
            >
              Proceed to Checkout
            </Button>

            <p className="text-[11px] text-center text-text-secondary">
              Final amounts are confirmed by the server at checkout.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
