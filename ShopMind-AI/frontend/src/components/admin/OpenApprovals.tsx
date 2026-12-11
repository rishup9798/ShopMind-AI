import React from 'react';
import { useQuery } from '@tanstack/react-query';
import * as approvalsApi from '../../api/approvals';
import ApprovalCard from './ApprovalCard';

/** Requests still awaiting a decision, shown next to the screen that created them. */
const OpenApprovals: React.FC<{ type: string; entityId?: string; title?: string }> = ({
  type,
  entityId,
  title = 'Awaiting your approval',
}) => {
  const { data = [] } = useQuery({
    queryKey: ['approvals', type],
    queryFn: () => approvalsApi.list({ type_filter: type }),
  });
  const open = data.filter(
    (r) => (r.status === 'pending' || r.status === 'changes_requested') && (!entityId || r.related_entity_id === entityId)
  );
  if (!open.length) return null;
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold text-text-primary">{title} ({open.length})</h2>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {open.map((r) => <ApprovalCard key={r.id} request={r} />)}
      </div>
    </section>
  );
};

export default OpenApprovals;
