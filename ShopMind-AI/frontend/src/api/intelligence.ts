import apiClient from './client';
import type { AgentExecution, AgentRunResponse, StoredAgentResult } from '../types';

const run = async (path: string, body?: unknown) =>
  (await apiClient.post<AgentRunResponse>(`/intelligence/${path}`, body)).data;

export const analyzeProductContent = (productId: string) => run(`product/${productId}`);
export const analyzePricing = (productId: string) => run(`pricing/${productId}`);
export const analyzeReviews = (productId: string) => run(`reviews/${productId}`);
export const analyzeCompetitors = (productId: string) => run(`competitors/${productId}`);
export const analyzeOperations = () => run('operations');
export const generateMarketing = (payload: {
  campaign_id?: string;
  product_id?: string;
  objective?: string;
  target_audience?: string;
}) => run('marketing', payload);

export const latestResults = async (result_type: string, product_id?: string) =>
  (await apiClient.get<StoredAgentResult[]>('/intelligence/results', { params: { result_type, product_id } })).data;

export const listExecutions = async () => (await apiClient.get<AgentExecution[]>('/agents/executions')).data;
