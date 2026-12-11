import apiClient from './client';
import type { Product } from '../types';

export interface ServerCart {
  items: { product_id: string; quantity: number; product?: Product }[];
}

export const cartApi = {
  get: async () => (await apiClient.get<ServerCart>('/cart')).data,
  addItem: async (productId: string, quantity = 1) =>
    (await apiClient.post<ServerCart>('/cart/items', { product_id: productId, quantity })).data,
  updateItem: async (productId: string, quantity: number) =>
    (await apiClient.put<ServerCart>(`/cart/items/${productId}`, { quantity })).data,
  removeItem: async (productId: string) => (await apiClient.delete<ServerCart>(`/cart/items/${productId}`)).data,
};
