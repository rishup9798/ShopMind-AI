import apiClient from './client';
import type { User } from '../types';

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export const login = async (data: { email: string; password: string }) =>
  (await apiClient.post<TokenResponse>('/auth/login', data)).data;

export const register = async (data: { email: string; password: string; full_name: string }) =>
  (await apiClient.post<TokenResponse>('/auth/register', data)).data;

export const getMe = async () => (await apiClient.get<User>('/auth/me')).data;

export const updateMe = async (data: Partial<User>) => (await apiClient.put<User>('/auth/me', data)).data;

export const logout = async () => {
  await apiClient.post('/auth/logout');
};
