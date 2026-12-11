import React from 'react';
import { Link } from 'react-router-dom';
import type { Category } from '../../types';
import ProductImage from '../ui/ProductImage';

interface CategoryCardProps {
  category: Category;
}

const CategoryCard: React.FC<CategoryCardProps> = ({ category }) => {
  return (
    <Link
      to={`/shop?category=${category.id}`}
      className="group relative rounded-xl overflow-hidden border border-border bg-white shadow-xs hover:shadow-md transition-all block aspect-[4/3]"
    >
      <ProductImage
        src={category.image_url}
        alt={category.name}
        className="w-full h-full group-hover:scale-105 transition-transform duration-300"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-navy/20 to-transparent flex flex-col justify-end p-4">
        <h3 className="text-white font-bold text-base tracking-tight mb-0.5">
          {category.name}
        </h3>
        {category.description && (
          <p className="text-white/80 text-xs line-clamp-1">{category.description}</p>
        )}
      </div>
    </Link>
  );
};

export default CategoryCard;
