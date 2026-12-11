import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ShieldCheck, Zap, RotateCcw, Sparkles } from 'lucide-react';
import * as productsApi from '../../api/products';
import ProductGrid from '../../components/storefront/ProductGrid';
import CategoryCard from '../../components/storefront/CategoryCard';
import ProductImage from '../../components/ui/ProductImage';

const HomePage: React.FC = () => {
  const { data: featuredProducts, isLoading: loadingFeatured } = useQuery({
    queryKey: ['featured-products'],
    queryFn: () => productsApi.getFeatured(),
  });

  const { data: categories, isLoading: loadingCategories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => productsApi.getCategories(),
  });

  return (
    <div className="space-y-16 pb-12">
      {/* Hero Section */}
      <section className="bg-navy text-white py-20 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6 z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold uppercase tracking-wider text-green border border-white/10">
              <Sparkles className="w-3.5 h-3.5" />
              AI-Assisted Retail Operations
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
              Smarter Retail. <br />
              <span className="text-white/80">Better Decisions.</span>
            </h1>
            <p className="text-sm sm:text-base text-white/70 max-w-lg leading-relaxed">
              Shop the catalog, while the store team uses AI agents to keep descriptions, prices and stock in order — with a person approving every change.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 bg-green text-white px-6 py-3 rounded-lg font-semibold text-sm hover:bg-green/90 transition-colors shadow-sm"
              >
                Explore Catalog
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/about"
                className="inline-flex items-center gap-2 bg-white/10 text-white px-6 py-3 rounded-lg font-semibold text-sm hover:bg-white/20 transition-colors"
              >
                How It Works
              </Link>
            </div>
          </div>

          <div className="relative">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden shadow-2xl border border-white/10">
              <ProductImage
                src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1000&q=80"
                alt="Retail store interior"
                className="w-full h-full"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Value Propositions */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex items-start gap-4 p-6 bg-white rounded-xl border border-border shadow-xs">
            <div className="p-3 rounded-lg bg-navy/5 text-navy">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-semibold text-sm text-text-primary mb-1">
                Clear Product Information
              </h3>
              <p className="text-xs text-text-secondary leading-relaxed">
                Descriptions drafted with AI assistance are reviewed and approved by staff before they appear here.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4 p-6 bg-white rounded-xl border border-border shadow-xs">
            <div className="p-3 rounded-lg bg-navy/5 text-navy">
              <Zap className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-semibold text-sm text-text-primary mb-1">
                Reviewed Pricing
              </h3>
              <p className="text-xs text-text-secondary leading-relaxed">
                Price suggestions use recorded costs and competitor observations. Nothing changes until an administrator approves it.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4 p-6 bg-white rounded-xl border border-border shadow-xs">
            <div className="p-3 rounded-lg bg-navy/5 text-navy">
              <RotateCcw className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-semibold text-sm text-text-primary mb-1">
                Order Tracking
              </h3>
              <p className="text-xs text-text-secondary leading-relaxed">
                Follow each order from placement to delivery in your account. Payments in this demonstration are simulated.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-text-primary">
              Shop by Category
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Explore our structured retail catalog collections
            </p>
          </div>
          <Link to="/shop" className="text-xs font-semibold text-navy hover:underline flex items-center gap-1">
            View All Categories <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {loadingCategories
            ? Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="aspect-[4/3] rounded-xl bg-border animate-pulse" />
              ))
            : categories?.map((cat) => (
                <CategoryCard key={cat.id} category={cat} />
              ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-text-primary">
              Featured Products
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Highlighted by the store team
            </p>
          </div>
          <Link to="/shop" className="text-xs font-semibold text-navy hover:underline flex items-center gap-1">
            Browse All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <ProductGrid products={featuredProducts || []} isLoading={loadingFeatured} />
      </section>
    </div>
  );
};

export default HomePage;
