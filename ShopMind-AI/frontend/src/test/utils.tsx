import React from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

/** Renders a page with routing and a fresh query cache. Extra routes show their path as text. */
export function renderPage(ui: React.ReactElement, { route = '/', path = '/' } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>
        <Routes>
          <Route path={path} element={ui} />
          <Route path="*" element={<LocationEcho />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

import { useLocation } from 'react-router-dom';
const LocationEcho = () => <div data-testid="location">{useLocation().pathname}</div>;

export const product = (over: Record<string, unknown> = {}) => ({
  id: 'p1', name: 'Test Lamp', slug: 'test-lamp', sku: 'T-1', price: 25, rating: 4, review_count: 2,
  is_active: true, is_featured: false, created_at: '', updated_at: '',
  images: [], inventory: { quantity: 5, reserved_quantity: 0, available_quantity: 5, is_low_stock: false, reorder_point: 2 },
  ...over,
});
