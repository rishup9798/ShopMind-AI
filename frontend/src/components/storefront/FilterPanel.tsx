import React from 'react';
import type { Category } from '../../types';
import StarRating from '../ui/StarRating';

interface FilterPanelProps {
  categories: Category[];
  selectedCategory: string;
  onSelectCategory: (catId: string) => void;
  priceRange: [number, number];
  onPriceChange: (range: [number, number]) => void;
  minRating: number;
  onRatingChange: (rating: number) => void;
  onReset: () => void;
}

const FilterPanel: React.FC<FilterPanelProps> = ({
  categories,
  selectedCategory,
  onSelectCategory,
  priceRange,
  onPriceChange,
  minRating,
  onRatingChange,
  onReset,
}) => {
  return (
    <div className="bg-white rounded-xl border border-border p-5 space-y-6 shadow-xs">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <h3 className="font-semibold text-sm text-text-primary">Filters</h3>
        <button
          onClick={onReset}
          className="text-xs text-text-secondary hover:text-navy underline transition-colors"
        >
          Reset All
        </button>
      </div>

      {/* Categories */}
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-3">
          Category
        </h4>
        <div className="space-y-1.5">
          <label className="flex items-center gap-2 text-sm text-text-primary cursor-pointer">
            <input
              type="radio"
              name="category"
              checked={selectedCategory === ''}
              onChange={() => onSelectCategory('')}
              className="text-navy focus:ring-navy/20"
            />
            All Categories
          </label>
          {categories.map((c) => (
            <label
              key={c.id}
              className="flex items-center gap-2 text-sm text-text-primary cursor-pointer"
            >
              <input
                type="radio"
                name="category"
                checked={selectedCategory === c.id || selectedCategory === c.name}
                onChange={() => onSelectCategory(c.id)}
                className="text-navy focus:ring-navy/20"
              />
              {c.name}
            </label>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-3">
          Max Price: ${priceRange[1]}
        </h4>
        <input
          type="range"
          aria-label="Maximum price"
          min="10"
          max="2000"
          step="10"
          value={priceRange[1]}
          onChange={(e) => onPriceChange([priceRange[0], Number(e.target.value)])}
          className="w-full accent-navy cursor-pointer"
        />
        <div className="flex justify-between text-xs text-text-secondary mt-1">
          <span>$10</span>
          <span>$2,000+</span>
        </div>
      </div>

      {/* Min Rating */}
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-3">
          Customer Rating
        </h4>
        <div className="space-y-1.5">
          {[4, 3, 2, 1].map((r) => (
            <button
              key={r}
              onClick={() => onRatingChange(minRating === r ? 0 : r)}
              className={`flex items-center gap-2 text-sm w-full py-1 px-2 rounded-lg transition-colors ${
                minRating === r ? 'bg-navy/10 font-medium text-navy' : 'text-text-primary hover:bg-background'
              }`}
            >
              <StarRating rating={r} size="sm" />
              <span className="text-xs text-text-secondary">& Up</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FilterPanel;
