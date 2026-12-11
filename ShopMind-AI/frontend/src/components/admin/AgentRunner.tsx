import React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react';
import * as intelligenceApi from '../../api/intelligence';
import type { AgentRunResponse } from '../../types';
import Button from '../ui/Button';
import Notice from '../ui/Notice';
import ModeBadge from './ModeBadge';
import AgentResultView from './AgentResultView';
import { dateTime } from '../../lib/format';

interface AgentRunnerProps {
  resultType: string;
  buttonLabel: string;
  run: () => Promise<AgentRunResponse>;
  /** Limit the stored result shown to one product. Omit for store-wide agents. */
  productId?: string;
  disabled?: boolean;
}

/** Run button plus the latest result stored in the database for this agent. */
const AgentRunner: React.FC<AgentRunnerProps> = ({ resultType, buttonLabel, run, productId, disabled }) => {
  const queryClient = useQueryClient();
  const queryKey = ['agent-result', resultType, productId ?? 'all'];
  const stored = useQuery({
    queryKey,
    queryFn: () => intelligenceApi.latestResults(resultType, productId),
    enabled: !disabled,
  });
  const mutation = useMutation({ mutationFn: run, onSettled: () => queryClient.invalidateQueries() });
  // Do not show one product's run message under another product
  const { reset } = mutation;
  React.useEffect(() => reset(), [productId, reset]);

  const latest = stored.data?.[0];
  const response = mutation.data;

  return (
    <div className="space-y-3">
      <Button
        variant="secondary"
        size="sm"
        className="w-full"
        leftIcon={<Sparkles className="w-3.5 h-3.5" />}
        loading={mutation.isPending}
        disabled={disabled}
        onClick={() => mutation.mutate()}
      >
        {mutation.isPending ? 'Running…' : buttonLabel}
      </Button>

      {mutation.error && <Notice kind="error">{(mutation.error as Error).message}</Notice>}
      {response && (
        <Notice kind="success">
          {response.message ?? 'Run completed.'}{' '}
          {(response.approval_request_id || response.approval_request_ids?.length) && (
            <Link to="/admin/approvals" className="underline font-semibold">Review in Approvals</Link>
          )}
        </Notice>
      )}

      {latest && (
        <div className="rounded-lg border border-border bg-background p-3 space-y-2 max-h-96 overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <ModeBadge mode={latest.mode} model={latest.model} />
            <span className="text-[10px] text-text-secondary">Saved {dateTime(latest.created_at)}</span>
          </div>
          <AgentResultView type={resultType} data={latest.data} />
        </div>
      )}
    </div>
  );
};

export default AgentRunner;
