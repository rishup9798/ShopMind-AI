import apiClient from './client';
import type { Review, PaginatedResponse } from '../types';

export const list = async (params: { product_id?: string; skip?: number; limit?: number } = {}) =>
  (await apiClient.get<PaginatedResponse<Review>>('/reviews', { params })).data;

export const submit = async (data: { product_id: string; rating: number; title?: string; body: string }) =>
  (await apiClient.post<Review>('/reviews', data)).data;
