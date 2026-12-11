import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckSquare } from 'lucide-react';
import * as approvalsApi from '../../api/approvals';
import ApprovalCard from '../../components/admin/ApprovalCard';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import PageHeader from '../../components/ui/PageHeader';
import { label } from '../../lib/format';

const TABS = ['pending', 'changes_requested', 'approved', 'rejected', 'superseded', 'all'] as const;

const ApprovalsPage: React.FC = () => {
  const [filter, setFilter] = useState<(typeof TABS)[number]>('pending');
  const { data: requests = [], isLoading, error, refetch } = useQuery({
    queryKey: ['approvals'],
    queryFn: () => approvalsApi.list(),
  });
  const shown = filter === 'all' ? requests : requests.filter((r) => r.status === filter);
  const pendingCount = requests.filter((r) => r.status === 'pending').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Approvals"
        icon={<CheckSquare className="w-6 h-6 text-green" />}
        subtitle="Agent suggestions change nothing until you approve them"
      />
      <div className="flex flex-wrap gap-1 bg-white p-1 rounded-lg border border-border w-fit">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            aria-pressed={filter === tab}
            className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize ${
              filter === tab ? 'bg-navy text-white' : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {label(tab)}
            {tab === 'pending' && pendingCount > 0 && ` (${pendingCount})`}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center"><Spinner /></div>
      ) : error ? (
        <ErrorState message={(error as Error).message} onRetry={() => refetch()} />
      ) : shown.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="w-10 h-10" />}
          title="No approval requests"
          description="Run an agent from the Intelligence Studio to create one."
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {shown.map((r) => <ApprovalCard key={r.id} request={r} />)}
        </div>
      )}
    </div>
  );
};

export default ApprovalsPage;
