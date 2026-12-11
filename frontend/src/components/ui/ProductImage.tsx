import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';
import type { Product } from '../../types';

export const primaryImage = (product?: Product) =>
  product?.images?.find((i) => i.is_primary)?.url ?? product?.images?.[0]?.url;

/** Shows a neutral placeholder when there is no image or it fails to load. */
const ProductImage: React.FC<{ src?: string; alt: string; className?: string }> = ({ src, alt, className = '' }) => {
  const [failed, setFailed] = useState<string | undefined>();
  if (!src || failed === src) {
    return (
      <div role="img" aria-label={alt || 'No image'} className={`flex items-center justify-center bg-background text-text-secondary/50 ${className}`}>
        <ImageOff className="w-1/4 h-1/4 min-w-4 min-h-4 max-w-12 max-h-12" />
      </div>
    );
  }
  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(src)} className={`object-cover ${className}`} />;
};

export default ProductImage;
