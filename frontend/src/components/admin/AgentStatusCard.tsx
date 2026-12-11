import React, { useState } from 'react';
import type { AgentExecution } from '../../types';
import Badge from '../ui/Badge';
import ModeBadge from './ModeBadge';
import { Bot, ChevronDown, ChevronUp, Clock, CheckCircle2, XCircle, Loader2 } from 'lucide-react';

interface AgentStatusCardProps {
  execution: AgentExecution;
}

const AgentStatusCard: React.FC<AgentStatusCardProps> = ({ execution }) => {
  const [expanded, setExpanded] = useState(false);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge variant="success" dot>Completed</Badge>;
      case 'running':
        return (
          <Badge variant="info">
            <Loader2 className="w-3 h-3 animate-spin mr-1" />
            Running
          </Badge>
        );
      case 'failed':
        return <Badge variant="error" dot>Failed</Badge>;
      default:
        return <Badge variant="neutral">Queued</Badge>;
    }
  };

  const formattedDate = new Date(execution.created_at).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="bg-white rounded-xl border border-border p-4 shadow-xs">
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-lg bg-navy/5 text-navy mt-0.5">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-semibold text-sm text-text-primary capitalize">
                {execution.agent_name.replace(/_/g, ' ')}
              </h4>
              {getStatusBadge(execution.status)}
            </div>
            <p className="text-xs text-text-secondary mt-0.5 font-mono">
              Task: {execution.task_type}
            </p>
          </div>
        </div>

        <button
          onClick={() => setExpanded(!expanded)}
          aria-label={expanded ? 'Hide details' : 'Show details'}
          aria-expanded={expanded}
          className="p-1 rounded-md hover:bg-background text-text-secondary"
        >
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs text-text-secondary mt-3 pt-3 border-t border-border">
        <span className="flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" />
          {formattedDate}
        </span>
        <ModeBadge mode={execution.execution_mode} model={execution.model_name} />
        {execution.started_at && execution.completed_at && (
          <span>
            {((Date.parse(execution.completed_at) - Date.parse(execution.started_at)) / 1000).toFixed(1)}s
          </span>
        )}
      </div>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-border space-y-2">
          {execution.error_message && (
            <div className="p-2.5 bg-error/10 text-error text-xs rounded-lg font-mono">
              Error: {execution.error_message}
            </div>
          )}
          {execution.input_data && (
            <div>
              <span className="text-[11px] font-semibold text-text-secondary uppercase">
                Input Data
              </span>
              <pre className="text-[11px] bg-background p-2.5 rounded-lg font-mono overflow-x-auto text-text-primary mt-1">
                {JSON.stringify(execution.input_data, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AgentStatusCard;
