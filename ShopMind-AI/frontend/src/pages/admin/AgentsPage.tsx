import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bot, RefreshCw } from 'lucide-react';
import * as intelligenceApi from '../../api/intelligence';
import AgentStatusCard from '../../components/admin/AgentStatusCard';
import Spinner from '../../components/ui/Spinner';
import Button from '../../components/ui/Button';
import ErrorState from '../../components/ui/ErrorState';

const AgentsPage: React.FC = () => {
  const { data: executions = [], isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ['admin-agent-executions'],
    queryFn: () => intelligenceApi.listExecutions(),
    refetchInterval: 10000,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary flex items-center gap-2">
            <Bot className="w-6 h-6 text-green" />
            Agent Runs
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            The 50 most recent executions, with status, mode and saved results
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />}
          onClick={() => refetch()}
        >
          Refresh
        </Button>
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Spinner size="md" />
        </div>
      ) : error ? (
        <ErrorState message={(error as Error).message} onRetry={() => refetch()} />
      ) : executions.length === 0 ? (
        <div className="p-8 bg-white rounded-xl border border-border text-center text-xs text-text-secondary">
          No agent executions logged yet. Trigger tasks from the Intelligence Studio.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          {executions.map((exec) => (
            <AgentStatusCard key={exec.id} execution={exec} />
          ))}
        </div>
      )}
    </div>
  );
};

export default AgentsPage;
