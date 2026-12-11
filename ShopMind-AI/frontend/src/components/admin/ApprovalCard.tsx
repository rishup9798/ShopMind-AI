import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, X } from 'lucide-react';
import type { ApprovalRequest } from '../../types';
import * as approvalsApi from '../../api/approvals';
import Badge, { statusBadge } from '../ui/Badge';
import Button from '../ui/Button';
import Notice from '../ui/Notice';
import { dateTime, label, money } from '../../lib/format';

const MONEY_KEYS = new Set(['recommended_price', 'current_price']);
const show = (value: unknown, key = '') =>
  value == null || value === ''
    ? '—'
    : MONEY_KEYS.has(key) && typeof value === 'number'
      ? money(value)
      : Array.isArray(value)
        ? value.join(', ')
        : String(value);

// What an approval will write, and so what may be edited first (mirrors the server rules)
const EDITABLE: Record<string, string[]> = {
  price_change: ['recommended_price'],
  reorder: ['quantity'],
  content_update: ['short_description', 'description', 'meta_title', 'meta_description', 'seo_keywords', 'tags'],
};

const EFFECT: Record<string, string> = {
  price_change: 'Approving changes the product price.',
  content_update: 'Approving saves this text on the product.',
  reorder: 'Approving records the units as incoming stock. Stock changes when you receive them.',
  campaign_publish: 'Approving marks the campaign approved. Nothing is sent or published.',
};

const previousFor = (request: ApprovalRequest, key: string) => {
  const previous = request.previous_data ?? {};
  if (key === 'recommended_price') return previous.current_price;
  return previous[key];
};

const ApprovalCard: React.FC<{ request: ApprovalRequest }> = ({ request }) => {
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState('');
  const [draft, setDraft] = useState<Record<string, string> | null>(null);

  const open = request.status === 'pending' || request.status === 'changes_requested';
  const pending = request.status === 'pending';
  const editable = EDITABLE[request.request_type] ?? [];

  const mutation = useMutation({
    mutationFn: (action: 'approve' | 'reject' | 'changes' | 'save') => {
      if (action === 'approve') return approvalsApi.approve(request.id, notes || undefined);
      if (action === 'reject') return approvalsApi.reject(request.id, notes || undefined);
      if (action === 'changes') return approvalsApi.requestChanges(request.id, notes);
      const values = Object.fromEntries(
        Object.entries(draft ?? {}).map(([key, value]) => {
          if (key === 'recommended_price' || key === 'quantity') return [key, Number(value)];
          if (key === 'tags') return [key, value.split(',').map((t) => t.trim()).filter(Boolean)];
          return [key, value];
        })
      );
      return approvalsApi.edit(request.id, values);
    },
    onSuccess: () => setDraft(null),
    // Refresh even after an error: someone else may have decided it already
    onSettled: () => queryClient.invalidateQueries(),
  });

  const startEdit = () =>
    setDraft(
      Object.fromEntries(
        editable
          .filter((k) => request.proposed_data?.[k] !== undefined)
          .map((k) => [k, Array.isArray(request.proposed_data![k]) ? request.proposed_data![k].join(', ') : String(request.proposed_data![k] ?? '')])
      )
    );

  return (
    <article className="bg-white rounded-xl border border-border p-5 shadow-xs space-y-3" aria-label={request.title}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <Badge variant="neutral">{label(request.request_type)}</Badge>
            <Badge variant={statusBadge(request.status)} dot>{label(request.status)}</Badge>
          </div>
          <h3 className="font-semibold text-sm text-text-primary break-words">{request.title}</h3>
          {request.description && <p className="text-xs text-text-secondary mt-1 break-words">{request.description}</p>}
        </div>
        <span className="text-[11px] text-text-secondary shrink-0">{dateTime(request.created_at)}</span>
      </div>

      <dl className="bg-background rounded-lg p-3 text-xs space-y-2 max-h-72 overflow-y-auto">
        {Object.entries(request.proposed_data ?? {}).map(([key, value]) => (
          <div key={key}>
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-text-secondary">{label(key)}</dt>
            <dd className="break-words">
              {draft && key in draft ? (
                <textarea
                  aria-label={label(key)}
                  rows={key === 'description' ? 5 : 1}
                  value={draft[key]}
                  onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                  className="w-full p-2 rounded border border-border bg-white"
                />
              ) : (
                <>
                  {previousFor(request, key) !== undefined && (
                    <span className="block text-text-secondary line-through">{show(previousFor(request, key), key)}</span>
                  )}
                  <span className="font-medium text-navy">{show(value, key)}</span>
                </>
              )}
            </dd>
          </div>
        ))}
      </dl>

      {request.reviewer_notes && <Notice>Reviewer notes: {request.reviewer_notes}</Notice>}
      {mutation.error && <Notice kind="error">{(mutation.error as Error).message}</Notice>}

      {open && (
        <div className="pt-2 border-t border-border space-y-2">
          <p className="text-[11px] text-text-secondary">{EFFECT[request.request_type]}</p>
          <input
            type="text"
            aria-label="Review notes"
            placeholder="Review notes (required to request changes)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full text-xs p-2 rounded-lg border border-border"
          />
          <div className="flex flex-wrap items-center justify-end gap-2">
            {request.request_type === 'campaign_publish' && (
              <Link to="/admin/marketing" className="mr-auto text-xs text-navy underline">Edit in Marketing</Link>
            )}
            {editable.length > 0 &&
              (draft ? (
                <>
                  <Button variant="ghost" size="sm" onClick={() => setDraft(null)}>Cancel edit</Button>
                  <Button size="sm" disabled={mutation.isPending} onClick={() => mutation.mutate('save')}>Save changes</Button>
                </>
              ) : (
                <Button variant="secondary" size="sm" onClick={startEdit}>Edit</Button>
              ))}
            {pending && (
              <Button variant="ghost" size="sm" disabled={mutation.isPending || !notes.trim()} onClick={() => mutation.mutate('changes')}>
                Request changes
              </Button>
            )}
            <Button variant="danger" size="sm" disabled={mutation.isPending} onClick={() => mutation.mutate('reject')} leftIcon={<X className="w-3.5 h-3.5" />}>
              Reject
            </Button>
            {pending && (
              <Button variant="success" size="sm" disabled={mutation.isPending || !!draft} onClick={() => mutation.mutate('approve')} leftIcon={<Check className="w-3.5 h-3.5" />}>
                Approve
              </Button>
            )}
          </div>
        </div>
      )}
    </article>
  );
};

export default ApprovalCard;
