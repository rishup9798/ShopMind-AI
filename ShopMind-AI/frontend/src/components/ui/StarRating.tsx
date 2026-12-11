import React from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  rating: number;
  max?: number;
  size?: 'sm' | 'md' | 'lg';
  showCount?: boolean;
  count?: number;
}

const sizeMap = { sm: 'w-3 h-3', md: 'w-4 h-4', lg: 'w-5 h-5' };

const StarRating: React.FC<StarRatingProps> = ({
  rating,
  max = 5,
  size = 'md',
  showCount,
  count,
}) => (
  <div className="flex items-center gap-1">
    {Array.from({ length: max }).map((_, i) => (
      <Star
        key={i}
        className={`${sizeMap[size]} ${
          i < Math.round(rating)
            ? 'fill-warning text-warning'
            : 'fill-none text-border'
        }`}
      />
    ))}
    {showCount && count !== undefined && (
      <span className="text-xs text-text-secondary ml-1">({count})</span>
    )}
  </div>
);

export default StarRating;

interface StarRatingInputProps {
  value: number;
  onChange: (val: number) => void;
}

export const StarRatingInput: React.FC<StarRatingInputProps> = ({ value, onChange }) => (
  <div className="flex items-center gap-1">
    {Array.from({ length: 5 }).map((_, i) => (
      <button
        key={i}
        type="button"
        aria-label={`${i + 1} star${i ? 's' : ''}`}
        aria-pressed={value === i + 1}
        onClick={() => onChange(i + 1)}
        className="focus:outline-none"
      >
        <Star
          className={`w-6 h-6 transition-colors ${
            i < value ? 'fill-warning text-warning' : 'fill-none text-border hover:text-warning'
          }`}
        />
      </button>
    ))}
  </div>
);
