import apiClient from './client';
import type { Order, PaginatedResponse, ShippingAddress, PaymentOutcome } from '../types';

export interface CreateOrderPayload {
  shipping_address: ShippingAddress;
  payment_method: 'mock_card' | 'cod';
  simulate_outcome?: PaymentOutcome;
  notes?: string;
}

export const create = async (data: CreateOrderPayload, idempotencyKey: string) =>
  (await apiClient.post<Order>('/orders', data, { headers: { 'Idempotency-Key': idempotencyKey } })).data;

export const list = async (params: { skip?: number; limit?: number; status_filter?: string } = {}) =>
  (await apiClient.get<PaginatedResponse<Order>>('/orders', { params })).data;

export const get = async (id: string) => (await apiClient.get<Order>(`/orders/${id}`)).data;

export const pay = async (id: string, outcome: PaymentOutcome) =>
  (await apiClient.post<Order>(`/orders/${id}/pay`, { simulate_outcome: outcome })).data;

export const cancel = async (id: string) => (await apiClient.put<Order>(`/orders/${id}/cancel`)).data;

export const updateStatus = async (id: string, status: 'processing' | 'shipped' | 'delivered') =>
  (await apiClient.put<Order>(`/orders/${id}/status`, { status })).data;
