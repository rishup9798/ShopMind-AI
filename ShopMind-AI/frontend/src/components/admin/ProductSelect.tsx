import React from 'react';
import { useQuery } from '@tanstack/react-query';
import * as productsApi from '../../api/products';
import { Select } from '../ui/Field';

export const useProductOptions = () =>
  useQuery({ queryKey: ['product-options'], queryFn: () => productsApi.list({ limit: 100, sort_by: 'name' }) }).data
    ?.items ?? [];

const ProductSelect: React.FC<{ value: string; onChange: (id: string) => void; label?: string; optional?: boolean }> = ({
  value,
  onChange,
  label = 'Product',
  optional,
}) => {
  const products = useProductOptions();
  return (
    <Select label={label} value={value} onChange={(e) => onChange(e.target.value)} required={!optional}>
      <option value="">{optional ? 'No specific product' : 'Choose a product'}</option>
      {products.map((p) => (
        <option key={p.id} value={p.id}>{p.name}</option>
      ))}
    </Select>
  );
};

export default ProductSelect;
