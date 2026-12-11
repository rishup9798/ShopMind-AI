import apiClient from './client';
import type { Product, PaginatedResponse, Category, ProductInput } from '../types';

export interface ProductFilters {
  skip?: number;
  limit?: number;
  search?: string;
  category_id?: string;
  max_price?: number;
  min_rating?: number;
  sort_by?: 'price_asc' | 'price_desc' | 'rating' | 'newest' | 'name';
}

export const list = async (params: ProductFilters = {}) =>
  (await apiClient.get<PaginatedResponse<Product>>('/products', { params })).data;
export const get = async (id: string) => (await apiClient.get<Product>(`/products/${id}`)).data;
/** Includes cost price; admin only. */
export const getForAdmin = async (id: string) => (await apiClient.get<Product>(`/products/${id}/admin`)).data;
export const create = async (data: ProductInput) => (await apiClient.post<Product>('/products', data)).data;
export const update = async (id: string, data: Partial<ProductInput>) =>
  (await apiClient.put<Product>(`/products/${id}`, data)).data;
export const remove = async (id: string) => {
  await apiClient.delete(`/products/${id}`);
};
export const getFeatured = async () => (await apiClient.get<Product[]>('/products/featured')).data;
export const getCategories = async () => (await apiClient.get<Category[]>('/categories')).data;
