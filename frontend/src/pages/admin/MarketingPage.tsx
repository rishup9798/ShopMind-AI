import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Megaphone, Plus, Sparkles } from 'lucide-react';
import { marketingApi } from '../../api/store';
import * as intelligenceApi from '../../api/intelligence';
import Badge, { statusBadge } from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Notice from '../../components/ui/Notice';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import PageHeader from '../../components/ui/PageHeader';
import { Textarea } from '../../components/ui/Field';
import ModeBadge from '../../components/admin/ModeBadge';
import ProductSelect from '../../components/admin/ProductSelect';
import OpenApprovals from '../../components/admin/OpenApprovals';
import { label } from '../../lib/format';
import type { MarketingCampaign } from '../../types';

const CampaignCard: React.FC<{ campaign: MarketingCampaign }> = ({ campaign }) => {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<Partial<MarketingCampaign> | null>(null);
  const action = useMutation({
    mutationFn: (kind: 'generate' | 'save' | 'submit'): Promise<unknown> => {
      if (kind === 'generate') return intelligenceApi.generateMarketing({ campaign_id: campaign.id });
      if (kind === 'submit') return marketingApi.submit(campaign.id);
      return marketingApi.update(campaign.id, draft!);
    },
    onSuccess: () => setDraft(null),
    onSettled: () => queryClient.invalidateQueries(),
  });
  const busy = (kind: string) => action.isPending && action.variables === kind;
  const fields = [
    ['campaign_copy', 'Campaign copy'],
    ['social_caption', 'Social caption'],
    ['email_subject', 'Email subject'],
    ['email_body', 'Email body'],
  ] as const;
  const hasContent = !!campaign.campaign_copy;

  return (
    <Card className="space-y-3" role="article" aria-label={campaign.name}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-sm">{campaign.name}</h3>
          <p className="text-xs text-text-secondary">{campaign.objective}</p>
        </div>
        <div className="flex gap-2">
          <ModeBadge mode={campaign.generation_mode} />
          <Badge variant={statusBadge(campaign.status)} dot>{label(campaign.status)}</Badge>
        </div>
      </div>

      {draft ? (
        <div className="space-y-3">
          {fields.map(([key, title]) => (
            <Textarea
              key={key}
              label={title}
              rows={key === 'email_body' ? 6 : 2}
              value={draft[key] ?? ''}
              onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
            />
          ))}
        </div>
      ) : hasContent ? (
        <dl className="text-xs space-y-2 max-h-60 overflow-y-auto">
          {fields.map(([key, title]) =>
            campaign[key] ? (
              <div key={key}>
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-text-secondary">{title}</dt>
                <dd className="whitespace-pre-line break-words">{campaign[key]}</dd>
              </div>
            ) : null
          )}
          {!!campaign.suggested_channels?.length && (
            <p className="text-text-secondary">Channels: {campaign.suggested_channels.join(', ')}</p>
          )}
        </dl>
      ) : (
        <p className="text-xs text-text-secondary">No content yet. Generate it or write it yourself.</p>
      )}

      {action.error && <Notice kind="error">{(action.error as Error).message}</Notice>}

      <div className="flex flex-wrap gap-2 border-t border-border pt-3">
        {draft ? (
          <>
            <Button size="sm" loading={busy('save')} onClick={() => action.mutate('save')}>Save changes</Button>
            <Button size="sm" variant="ghost" onClick={() => setDraft(null)}>Cancel</Button>
          </>
        ) : (
          <>
            <Button size="sm" variant="secondary" loading={busy('generate')} leftIcon={<Sparkles className="w-3.5 h-3.5" />} onClick={() => action.mutate('generate')}>
              {hasContent ? 'Regenerate' : 'Generate content'}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setDraft(Object.fromEntries(fields.map(([k]) => [k, campaign[k] ?? ''])))}
            >
              Edit
            </Button>
            {hasContent && ['draft', 'rejected'].includes(campaign.status) && (
              <Button size="sm" loading={busy('submit')} onClick={() => action.mutate('submit')}>Submit for approval</Button>
            )}
          </>
        )}
      </div>
    </Card>
  );
};

const MarketingPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [objective, setObjective] = useState('');
  const [productId, setProductId] = useState('');
  const { data: campaigns = [], isLoading, error } = useQuery({ queryKey: ['marketing'], queryFn: marketingApi.list });

  const create = useMutation({
    mutationFn: () => marketingApi.create({ name, objective: objective || undefined, product_id: productId || undefined }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing'] });
      setModalOpen(false);
      setName('');
      setObjective('');
      setProductId('');
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Marketing Studio"
        icon={<Megaphone className="w-6 h-6 text-green" />}
        subtitle="Draft, edit and approve campaigns. This system does not send emails or post to social media."
        actions={<Button size="sm" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setModalOpen(true)}>New campaign</Button>}
      />

      <OpenApprovals type="campaign_publish" />

      {isLoading ? (
        <div className="flex h-64 items-center justify-center"><Spinner /></div>
      ) : error ? (
        <ErrorState message={(error as Error).message} />
      ) : campaigns.length === 0 ? (
        <EmptyState title="No campaigns yet" description="Create one, then let the marketing agent draft it." />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
          {campaigns.map((c) => <CampaignCard key={c.id} campaign={c} />)}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="New campaign">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            create.mutate();
          }}
        >
          <Input label="Campaign name" required maxLength={255} value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Objective" maxLength={500} value={objective} onChange={(e) => setObjective(e.target.value)} />
          <ProductSelect optional value={productId} onChange={setProductId} />
          {create.error && <Notice kind="error">{(create.error as Error).message}</Notice>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" loading={create.isPending}>Create campaign</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default MarketingPage;
