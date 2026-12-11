import apiClient from './client';
import type { ApprovalRequest } from '../types';

export const list = async (params: { status_filter?: string; type_filter?: string } = {}) =>
  (await apiClient.get<ApprovalRequest[]>('/approvals', { params })).data;
export const edit = async (id: string, proposed_data: Record<string, unknown>) =>
  (await apiClient.put<ApprovalRequest>(`/approvals/${id}`, { proposed_data })).data;
export const approve = async (id: string, notes?: string) =>
  (await apiClient.post<ApprovalRequest>(`/approvals/${id}/approve`, { notes })).data;
export const reject = async (id: string, notes?: string) =>
  (await apiClient.post<ApprovalRequest>(`/approvals/${id}/reject`, { notes })).data;
export const requestChanges = async (id: string, notes: string) =>
  (await apiClient.post<ApprovalRequest>(`/approvals/${id}/request-changes`, { notes })).data;
