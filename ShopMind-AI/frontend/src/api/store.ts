/** Smaller resources: meta, wishlist, notifications and admin records. */
import apiClient from './client';
import type {
  AppMeta, AuditEntry, Competitor, CompetitorProduct, InventoryRow, MarketingCampaign,
  Notification, PaginatedResponse, PricingRecommendation, User, Wishlist,
} from '../types';

export const getMeta = async () => (await apiClient.get<AppMeta>('/meta')).data;

export const wishlistApi = {
  get: async () => (await apiClient.get<Wishlist>('/wishlist')).data,
  add: async (product_id: string) => (await apiClient.post<Wishlist>('/wishlist/items', { product_id })).data,
  remove: async (productId: string) => (await apiClient.delete<Wishlist>(`/wishlist/items/${productId}`)).data,
};

export const notificationsApi = {
  list: async () => (await apiClient.get<Notification[]>('/notifications')).data,
  markRead: async (id: string) => (await apiClient.put(`/notifications/${id}/read`)).data,
  markAllRead: async () => (await apiClient.put('/notifications/read-all')).data,
};

export const customersApi = {
  list: async (params: { search?: string; skip?: number; limit?: number }) =>
    (await apiClient.get<PaginatedResponse<User>>('/customers', { params })).data,
};

export const inventoryApi = {
  list: async () => (await apiClient.get<InventoryRow[]>('/inventory')).data,
  update: async (productId: string, data: { quantity?: number; reorder_point?: number; reorder_quantity?: number }) =>
    (await apiClient.put(`/inventory/${productId}`, data)).data,
  receive: async (productId: string, quantity: number) =>
    (await apiClient.post(`/inventory/${productId}/receive`, { quantity })).data,
};

export const competitorsApi = {
  list: async () => (await apiClient.get<Competitor[]>('/competitors')).data,
  create: async (data: { name: string; website_url?: string; description?: string }) =>
    (await apiClient.post<Competitor>('/competitors', data)).data,
  listProducts: async () => (await apiClient.get<CompetitorProduct[]>('/competitors/products')).data,
  addProduct: async (data: {
    competitor_id: string; our_product_id: string; name: string; price: number;
    data_source: string; url?: string; observed_at?: string;
  }) => (await apiClient.post<CompetitorProduct>('/competitors/products', data)).data,
  removeProduct: async (id: string) => {
    await apiClient.delete(`/competitors/products/${id}`);
  },
};

export const marketingApi = {
  list: async () => (await apiClient.get<MarketingCampaign[]>('/marketing')).data,
  create: async (data: { name: string; objective?: string; product_id?: string }) =>
    (await apiClient.post<MarketingCampaign>('/marketing', data)).data,
  update: async (id: string, data: Partial<MarketingCampaign>) =>
    (await apiClient.put<MarketingCampaign>(`/marketing/${id}`, data)).data,
  submit: async (id: string) => (await apiClient.post<MarketingCampaign>(`/marketing/${id}/submit`)).data,
};

export const pricingApi = {
  list: async () => (await apiClient.get<PricingRecommendation[]>('/pricing')).data,
};

export const auditApi = {
  list: async (params: { entity_type?: string; entity_id?: string; limit?: number } = {}) =>
    (await apiClient.get<AuditEntry[]>('/audit-logs', { params })).data,
};
