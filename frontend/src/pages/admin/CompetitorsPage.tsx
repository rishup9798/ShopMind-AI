import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { competitorsApi } from '../../api/store';
import * as intelligenceApi from '../../api/intelligence';
import DataTable, { type Column } from '../../components/ui/DataTable';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Notice from '../../components/ui/Notice';
import PageHeader from '../../components/ui/PageHeader';
import { Select } from '../../components/ui/Field';
import ProductSelect from '../../components/admin/ProductSelect';
import AgentRunner from '../../components/admin/AgentRunner';
import { money } from '../../lib/format';
import type { CompetitorProduct } from '../../types';

const emptyPrice = { competitor_id: '', our_product_id: '', name: '', price: '', data_source: '', url: '', observed_at: '' };

const CompetitorsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries();
  const { data: competitors = [] } = useQuery({ queryKey: ['competitors'], queryFn: competitorsApi.list });
  const { data: records = [], isLoading } = useQuery({ queryKey: ['competitor-products'], queryFn: competitorsApi.listProducts });
  const [name, setName] = useState('');
  const [website, setWebsite] = useState('');
  const [form, setForm] = useState(emptyPrice);
  const [analyzeId, setAnalyzeId] = useState('');

  const addCompetitor = useMutation({
    mutationFn: () => competitorsApi.create({ name, website_url: website || undefined }),
    onSuccess: (created) => {
      setName('');
      setWebsite('');
      setForm((f) => ({ ...f, competitor_id: created.id }));
      refresh();
    },
  });
  const addPrice = useMutation({
    mutationFn: () =>
      competitorsApi.addProduct({
        ...form,
        price: Number(form.price),
        url: form.url || undefined,
        observed_at: form.observed_at ? new Date(form.observed_at).toISOString() : undefined,
      }),
    onSuccess: () => {
      setAnalyzeId(form.our_product_id);
      setForm({ ...emptyPrice, competitor_id: form.competitor_id });
      refresh();
    },
  });
  const removePrice = useMutation({ mutationFn: competitorsApi.removeProduct, onSuccess: refresh });
  const set = (key: keyof typeof emptyPrice) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [key]: e.target.value });

  const columns: Column<CompetitorProduct>[] = [
    { key: 'ours', header: 'Our product', render: (r) => <span className="text-xs font-medium">{r.our_product_name}</span> },
    { key: 'ourPrice', header: 'Our price', render: (r) => <span className="text-xs">{money(r.our_price)}</span> },
    {
      key: 'theirs',
      header: 'Competitor listing',
      render: (r) => (
        <div className="text-xs">
          <span className="font-semibold block">{r.competitor_name}</span>
          {r.url ? (
            <a href={r.url} target="_blank" rel="noreferrer noopener" className="text-navy underline">{r.name}</a>
          ) : (
            r.name
          )}
        </div>
      ),
    },
    { key: 'price', header: 'Their price', render: (r) => <span className="text-xs font-bold">{money(r.price)}</span> },
    {
      key: 'source',
      header: 'Data source',
      render: (r) => (
        <span className="text-xs text-text-secondary">
          {r.data_source}
          {r.last_updated && ` · observed ${new Date(r.last_updated).toLocaleDateString()}`}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (r) => (
        <button
          className="text-xs text-error hover:underline"
          onClick={() => window.confirm('Delete this price record?') && removePrice.mutate(r.id)}
        >
          Delete
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Competitor Prices"
        subtitle="Prices are entered by your team with a stated source. Nothing is scraped or estimated."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <Card>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              addCompetitor.mutate();
            }}
          >
            <h2 className="text-sm font-semibold">Add competitor</h2>
            <Input label="Competitor name" required value={name} onChange={(e) => setName(e.target.value)} />
            <Input label="Website" type="url" placeholder="https://" value={website} onChange={(e) => setWebsite(e.target.value)} />
            {addCompetitor.error && <Notice kind="error">{(addCompetitor.error as Error).message}</Notice>}
            <Button type="submit" size="sm" loading={addCompetitor.isPending}>Add competitor</Button>
          </form>
        </Card>

        <Card className="lg:col-span-2">
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              addPrice.mutate();
            }}
          >
            <h2 className="text-sm font-semibold">Record a competitor price</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select label="Competitor" required value={form.competitor_id} onChange={set('competitor_id')}>
                <option value="">Choose a competitor</option>
                {competitors.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
              <ProductSelect label="Our product" value={form.our_product_id} onChange={(id) => setForm({ ...form, our_product_id: id })} />
              <Input label="Their product name" required value={form.name} onChange={set('name')} />
              <Input label="Their price ($)" required type="number" min="0.01" step="0.01" value={form.price} onChange={set('price')} />
              <Input label="Data source" required minLength={3} maxLength={100} placeholder="e.g. Website checked by staff" value={form.data_source} onChange={set('data_source')} />
              <Input label="Observed on" type="date" max={new Date().toISOString().slice(0, 10)} value={form.observed_at} onChange={set('observed_at')} />
              <Input label="Listing URL" type="url" placeholder="https://" value={form.url} onChange={set('url')} />
            </div>
            {addPrice.error && <Notice kind="error">{(addPrice.error as Error).message}</Notice>}
            {addPrice.isSuccess && <Notice kind="success">Price recorded.</Notice>}
            <Button type="submit" size="sm" loading={addPrice.isPending}>Record price</Button>
          </form>
        </Card>
      </div>

      <DataTable columns={columns} data={records} isLoading={isLoading} emptyTitle="No competitor prices recorded" />

      <Card className="space-y-3">
        <div className="max-w-md">
          <ProductSelect label="Analyze product" optional value={analyzeId} onChange={setAnalyzeId} />
        </div>
        {analyzeId && (
          <AgentRunner
            resultType="competitor_analysis"
            buttonLabel="Run competitor analysis"
            run={() => intelligenceApi.analyzeCompetitors(analyzeId)}
            productId={analyzeId}
          />
        )}
      </Card>
    </div>
  );
};

export default CompetitorsPage;
