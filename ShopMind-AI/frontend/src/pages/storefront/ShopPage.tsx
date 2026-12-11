import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import * as productsApi from '../../api/products';
import ProductGrid from '../../components/storefront/ProductGrid';
import FilterPanel from '../../components/storefront/FilterPanel';
import SearchBar from '../../components/storefront/SearchBar';
import ErrorState from '../../components/ui/ErrorState';

const ShopPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const searchQuery = searchParams.get('search') || '';
  const categoryParam = searchParams.get('category') || '';
  const sortParam = searchParams.get('sort_by') || 'newest';

  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 2000]);
  const [minRating, setMinRating] = useState<number>(0);
  const [page, setPage] = useState(0);
  const limit = 12;

  // The header search changes the URL while this page stays mounted
  useEffect(() => {
    setLocalSearch(searchQuery);
    setPage(0);
  }, [searchQuery, categoryParam]);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => productsApi.getCategories(),
  });

  // Find category ID if param is slug or name
  const matchedCategory = categories.find(
    (c) => c.id === categoryParam || c.slug === categoryParam || c.name === categoryParam
  );
  const categoryId = matchedCategory ? matchedCategory.id : categoryParam;

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['products', searchQuery, categoryId, priceRange[1], minRating, sortParam, page],
    queryFn: () =>
      productsApi.list({
        search: searchQuery || undefined,
        category_id: categoryId || undefined,
        max_price: priceRange[1] < 2000 ? priceRange[1] : undefined,
        min_rating: minRating > 0 ? minRating : undefined,
        sort_by: ['price_asc', 'price_desc', 'rating', 'name'].includes(sortParam)
          ? (sortParam as productsApi.ProductFilters['sort_by'])
          : 'newest',
        skip: page * limit,
        limit,
      }),
  });

  const handleSearchSubmit = () => {
    setSearchParams((prev) => {
      if (localSearch) prev.set('search', localSearch);
      else prev.delete('search');
      return prev;
    });
    setPage(0);
  };

  const handleCategorySelect = (catId: string) => {
    setSearchParams((prev) => {
      if (catId) prev.set('category', catId);
      else prev.delete('category');
      return prev;
    });
    setPage(0);
  };

  const handleResetFilters = () => {
    setLocalSearch('');
    setPriceRange([0, 2000]);
    setMinRating(0);
    setSearchParams({});
    setPage(0);
  };

  const totalPages = Math.ceil((data?.total || 0) / limit);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">
            {matchedCategory ? matchedCategory.name : 'All Products'}
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            Showing {data?.items.length || 0} of {data?.total || 0} items
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="sort" className="text-xs text-text-secondary shrink-0">Sort by:</label>
          <select
            id="sort"
            value={sortParam}
            onChange={(e) => {
              setSearchParams((prev) => {
                prev.set('sort_by', e.target.value);
                return prev;
              });
            }}
            className="text-xs bg-white border border-border rounded-lg px-3 py-2 text-text-primary focus:outline-none focus:ring-1 focus:ring-navy"
          >
            <option value="newest">Newest Arrivals</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Filters Sidebar */}
        <div className="space-y-6">
          <SearchBar
            value={localSearch}
            onChange={setLocalSearch}
            onSubmit={handleSearchSubmit}
            placeholder="Search within catalog..."
          />
          <FilterPanel
            categories={categories}
            selectedCategory={categoryId}
            onSelectCategory={handleCategorySelect}
            priceRange={priceRange}
            onPriceChange={setPriceRange}
            minRating={minRating}
            onRatingChange={setMinRating}
            onReset={handleResetFilters}
          />
        </div>

        {/* Product Grid & Pagination */}
        <div className="lg:col-span-3 space-y-8">
          {error ? (
            <ErrorState message={(error as Error).message} onRetry={() => refetch()} />
          ) : (
            <ProductGrid products={data?.items || []} isLoading={isLoading} />
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-6 border-t border-border">
              <button
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-text-primary hover:bg-background disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs text-text-secondary px-2">
                Page {page + 1} of {totalPages}
              </span>
              <button
                disabled={page >= totalPages - 1}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-text-primary hover:bg-background disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ShopPage;
