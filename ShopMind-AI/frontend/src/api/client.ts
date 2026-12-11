import axios from 'axios';
import type { AxiosError, InternalAxiosRequestConfig } from 'axios';

export const SESSION_EXPIRED_EVENT = 'shopmind:session-expired';

export class ApiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export const clearSession = () => {
  ['access_token', 'refresh_token', 'user'].forEach((k) => localStorage.removeItem(k));
};

const BASE_URL = '/api/v1';

const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  // Real LLM agent runs can take a while
  timeout: 120_000,
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem('access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// One refresh at a time, shared by every request that hit a 401
let refreshing: Promise<boolean> | null = null;

const refreshSession = (): Promise<boolean> => {
  refreshing ??= (async () => {
    const refreshToken = localStorage.getItem('refresh_token');
    if (!refreshToken) return false;
    try {
      const { data } = await axios.post(`${BASE_URL}/auth/refresh`, { refresh_token: refreshToken });
      localStorage.setItem('access_token', data.access_token);
      if (data.refresh_token) localStorage.setItem('refresh_token', data.refresh_token);
      return true;
    } catch {
      return false;
    }
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const status = error.response?.status;
    const config = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
    const isCredentialCall = /\/auth\/(login|register|refresh)/.test(config?.url ?? '');

    if (status === 401 && config && !isCredentialCall && localStorage.getItem('access_token')) {
      if (!config._retried && (await refreshSession())) {
        config._retried = true;
        return apiClient(config);
      }
      clearSession();
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }

    const detail = (error.response?.data as { detail?: unknown } | undefined)?.detail;
    const message =
      typeof detail === 'string'
        ? detail
        : error.response
          ? `Request failed (${status})`
          : 'Cannot reach the server. Check that the backend is running.';
    return Promise.reject(new ApiError(message, status));
  }
);

export default apiClient;
