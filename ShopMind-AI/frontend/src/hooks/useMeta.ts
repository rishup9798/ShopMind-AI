import { useQuery } from '@tanstack/react-query';
import { getMeta } from '../api/store';

export const useMeta = () => useQuery({ queryKey: ['meta'], queryFn: getMeta, staleTime: Infinity }).data;
