import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save } from 'lucide-react';
import * as productsApi from '../../api/products';
import * as intelligenceApi from '../../api/intelligence';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Spinner from '../../components/ui/Spinner';
import Notice from '../../components/ui/Notice';
import ErrorState from '../../components/ui/ErrorState';
import ProductImage, { primaryImage } from '../../components/ui/ProductImage';
import { Select, Textarea } from '../../components/ui/Field';
import AgentRunner from '../../components/admin/AgentRunner';
import OpenApprovals from '../../components/admin/OpenApprovals';
import type { Product, ProductInput } from '../../types';

const blank = {
  name: '', sku: '', brand: '', category_id: '', short_description: '', description: '', price: '',
  original_price: '', cost_price: '', initial_quantity: '0', image_url: '', is_featured: false,
};

const toForm = (p: Product): typeof blank => ({
  ...blank,
  name: p.name,
  sku: p.sku,
  brand: p.brand ?? '',
  category_id: p.category_id ?? '',
  short_description: p.short_description ?? '',
  description: p.description ?? '',
  price: String(p.price),
  original_price: p.original_price ? String(p.original_price) : '',
  cost_price: p.cost_price ? String(p.cost_price) : '',
  image_url: primaryImage(p) ?? '',
  is_featured: p.is_featured,
});

const ProductEditPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const justCreated = (useLocation().state as { created?: boolean } | null)?.created;
  const queryClient = useQueryClient();
  const [form, setForm] = useState(blank);

  const { data: categories = [] } = useQuery({ queryKey: ['categories'], queryFn: productsApi.getCategories });
  const { data: product, isLoading, error, refetch } = useQuery({
    queryKey: ['admin-product', id],
    queryFn: () => productsApi.getForAdmin(id!),
    enabled: !isNew,
  });

  // Reload the form when the stored record changes, e.g. after approving suggested content
  useEffect(() => {
    setForm(product ? toForm(product) : blank);
  }, [product]);

  const save = useMutation({
    mutationFn: () => {
      const data: ProductInput = {
        name: form.name.trim(),
        sku: form.sku.trim(),
        brand: form.brand,
        category_id: form.category_id || undefined,
        short_description: form.short_description,
        description: form.description,
        price: Number(form.price),
        original_price: form.original_price ? Number(form.original_price) : null,
        cost_price: form.cost_price ? Number(form.cost_price) : null,
        is_featured: form.is_featured,
        image_url: form.image_url.trim() || undefined,
      };
      return isNew
        ? productsApi.create({ ...data, initial_quantity: Number(form.initial_quantity) || 0 })
        : productsApi.update(id!, data);
    },
    onSuccess: (saved) => {
      queryClient.invalidateQueries();
      if (isNew) navigate(`/admin/products/${saved.id}`, { replace: true, state: { created: true } });
    },
  });

  const set = (key: keyof typeof blank) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => setForm({ ...form, [key]: e.target.value });

  if (!isNew && isLoading) return <div className="flex h-64 items-center justify-center"><Spinner /></div>;
  if (!isNew && !product) return <ErrorState message={(error as Error | null)?.message} onRetry={() => refetch()} />;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/admin/products')}
          aria-label="Back to products"
          className="p-1.5 rounded-lg border border-border bg-white text-text-secondary hover:text-navy"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <h1 className="text-xl font-bold tracking-tight text-text-primary">
          {isNew ? 'Create New Product' : `Edit: ${product!.name}`}
        </h1>
      </div>

      {justCreated && <Notice kind="success">Product created. You can now draft its content with the agent below.</Notice>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
        className="space-y-6"
      >
        <Card className="space-y-4">
          <h2 className="text-sm font-semibold border-b border-border pb-3">General Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Product Title" required maxLength={255} value={form.name} onChange={set('name')} />
            <Input label="SKU" required maxLength={255} value={form.sku} onChange={set('sku')} />
            <Input label="Brand" value={form.brand} onChange={set('brand')} />
            <Select label="Category" value={form.category_id} onChange={set('category_id')}>
              <option value="">No category</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </div>
          <Input label="Short description" maxLength={500} value={form.short_description} onChange={set('short_description')} />
          <Textarea label="Description" rows={5} value={form.description} onChange={set('description')} />
          <div className="flex items-end gap-3">
            <ProductImage key={form.image_url} src={form.image_url || undefined} alt="Preview" className="w-16 h-16 rounded-lg border border-border shrink-0" />
            <Input label="Image URL" type="url" placeholder="https://" value={form.image_url} onChange={set('image_url')} />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} className="accent-navy" />
            Feature on the storefront home page
          </label>
        </Card>

        <Card className="space-y-4">
          <h2 className="text-sm font-semibold border-b border-border pb-3">Pricing and Stock</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input label="Retail Price ($)" type="number" step="0.01" min="0.01" required value={form.price} onChange={set('price')} />
            <Input label="Original Price ($)" type="number" step="0.01" min="0.01" value={form.original_price} onChange={set('original_price')} hint="Struck through if higher than retail" />
            <Input label="Cost Price ($)" type="number" step="0.01" min="0.01" value={form.cost_price} onChange={set('cost_price')} hint="Private. Required for pricing analysis" />
            {isNew && (
              <Input label="Opening stock (units)" type="number" min="0" step="1" value={form.initial_quantity} onChange={set('initial_quantity')} />
            )}
          </div>
        </Card>

        {save.error && <Notice kind="error">{(save.error as Error).message}</Notice>}
        {save.isSuccess && !isNew && <Notice kind="success">Product saved.</Notice>}

        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={() => navigate('/admin/products')}>Cancel</Button>
          <Button type="submit" leftIcon={<Save className="w-4 h-4" />} loading={save.isPending}>Save Product</Button>
        </div>
      </form>

      {!isNew && (
        <>
          <Card className="space-y-3">
            <div>
              <h2 className="text-sm font-semibold">AI content draft</h2>
              <p className="text-xs text-text-secondary">
                The agent works from the saved record. Its draft is applied only when you approve it below.
              </p>
            </div>
            <AgentRunner
              resultType="product_content"
              buttonLabel="Draft content with agent"
              productId={id}
              run={() => intelligenceApi.analyzeProductContent(id!)}
            />
          </Card>
          <OpenApprovals type="content_update" entityId={id} title="Review the suggested content" />
        </>
      )}
    </div>
  );
};

export default ProductEditPage;
