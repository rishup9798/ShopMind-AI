import apiClient from './client';
import type { AnalyticsOverview } from '../types';

export const getOverview = async () => (await apiClient.get<AnalyticsOverview>('/analytics/overview')).data;
