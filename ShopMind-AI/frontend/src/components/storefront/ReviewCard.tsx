import React from 'react';
import type { Review } from '../../types';
import StarRating from '../ui/StarRating';
import { CheckCircle2 } from 'lucide-react';

interface ReviewCardProps {
  review: Review;
}

const ReviewCard: React.FC<ReviewCardProps> = ({ review }) => {
  const formattedDate = new Date(review.created_at).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="bg-white rounded-xl border border-border p-4 space-y-2 shadow-xs">
      <div className="flex items-center justify-between">
        <StarRating rating={review.rating} size="sm" />
        <span className="text-xs text-text-secondary">{formattedDate}</span>
      </div>

      {review.title && (
        <h4 className="text-sm font-semibold text-text-primary">{review.title}</h4>
      )}

      <p className="text-xs text-text-secondary leading-relaxed">{review.body}</p>
      {review.reviewer_name && <p className="text-[11px] text-text-secondary/80">— {review.reviewer_name}</p>}

      {review.is_verified_purchase && (
        <div className="flex items-center gap-1 text-[11px] font-medium text-green pt-1">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Verified Purchase
        </div>
      )}
    </div>
  );
};

export default ReviewCard;
