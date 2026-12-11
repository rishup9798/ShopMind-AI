import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderPage, product } from './utils';

vi.mock('../api/auth');
vi.mock('../api/products');
vi.mock('../api/orders');
vi.mock('../api/approvals');
vi.mock('../api/intelligence');
vi.mock('../api/analytics');
vi.mock('../api/cart', () => ({ cartApi: {} }));
vi.mock('../api/store', () => ({ getMeta: vi.fn(async () => ({ ai_mode: 'demo', demo_logins: false, tax_rate: 0.08, free_shipping_over: 100, shipping_fee: 15, payments: 'simulated', database_driver: 'sqlite' })) }));

import * as authApi from '../api/auth';
import * as productsApi from '../api/products';
import * as ordersApi from '../api/orders';
import * as approvalsApi from '../api/approvals';
import * as intelligenceApi from '../api/intelligence';
import * as analyticsApi from '../api/analytics';
import { useAuthStore } from '../store/auth';
import { useCartStore } from '../store/cart';
import LoginPage from '../pages/storefront/LoginPage';
import RegisterPage from '../pages/storefront/RegisterPage';
import ShopPage from '../pages/storefront/ShopPage';
import CartPage from '../pages/storefront/CartPage';
import CheckoutPage from '../pages/storefront/CheckoutPage';
import DashboardPage from '../pages/admin/DashboardPage';
import ApprovalCard from '../components/admin/ApprovalCard';
import AgentRunner from '../components/admin/AgentRunner';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';

const tokens = { access_token: 'a', refresh_token: 'r', token_type: 'bearer' };
const user = { id: 'u1', email: 'c@example.com', full_name: 'Cara Customer', role: 'customer', is_active: true, created_at: '', updated_at: '' };

beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.setState({ user: null, isAuthenticated: false, isAdmin: false });
  useCartStore.setState({ items: [], error: null });
});

describe('login', () => {
  it('signs in and goes to the home page', async () => {
    vi.mocked(authApi.login).mockResolvedValue(tokens);
    vi.mocked(authApi.getMe).mockResolvedValue(user as never);
    renderPage(<LoginPage />, { route: '/login', path: '/login' });
    await userEvent.type(screen.getByLabelText(/^Email Address/), 'c@example.com');
    await userEvent.type(screen.getByLabelText(/^Password/), 'password123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign In' }));
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/'));
    expect(authApi.login).toHaveBeenCalledWith({ email: 'c@example.com', password: 'password123' });
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
  });

  it('shows the server error and stays signed out', async () => {
    vi.mocked(authApi.login).mockRejectedValue(new Error('Invalid email or password'));
    renderPage(<LoginPage />, { route: '/login', path: '/login' });
    await userEvent.type(screen.getByLabelText(/^Email Address/), 'c@example.com');
    await userEvent.type(screen.getByLabelText(/^Password/), 'wrongpass');
    await userEvent.click(screen.getByRole('button', { name: 'Sign In' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it('hides demo credentials unless the server offers them', async () => {
    renderPage(<LoginPage />, { route: '/login', path: '/login' });
    await screen.findByRole('button', { name: 'Sign In' });
    expect(screen.queryByText('Public demo accounts')).not.toBeInTheDocument();
  });
});

describe('registration', () => {
  it('requires a password of at least 8 characters', () => {
    renderPage(<RegisterPage />, { route: '/register', path: '/register' });
    expect(screen.getByLabelText(/^Password/)).toHaveAttribute('minlength', '8');
  });

  it('creates the account', async () => {
    vi.mocked(authApi.register).mockResolvedValue(tokens);
    vi.mocked(authApi.getMe).mockResolvedValue(user as never);
    renderPage(<RegisterPage />, { route: '/register', path: '/register' });
    await userEvent.type(screen.getByLabelText(/^Full Name/), 'Cara Customer');
    await userEvent.type(screen.getByLabelText(/^Email Address/), 'c@example.com');
    await userEvent.type(screen.getByLabelText(/^Password/), 'longenough1');
    await userEvent.click(screen.getByRole('button', { name: /create account|register|sign up/i }));
    await waitFor(() => expect(authApi.register).toHaveBeenCalledWith({ full_name: 'Cara Customer', email: 'c@example.com', password: 'longenough1' }));
  });
});

describe('product search', () => {
  it('sends the search term and shows results', async () => {
    vi.mocked(productsApi.getCategories).mockResolvedValue([]);
    vi.mocked(productsApi.list).mockResolvedValue({ items: [product()] as never, total: 1, skip: 0, limit: 12 });
    renderPage(<ShopPage />, { route: '/shop?search=lamp', path: '/shop' });
    expect(await screen.findByText('Test Lamp')).toBeInTheDocument();
    expect(productsApi.list).toHaveBeenCalledWith(expect.objectContaining({ search: 'lamp', sort_by: 'newest' }));
  });

  it('shows an empty state', async () => {
    vi.mocked(productsApi.getCategories).mockResolvedValue([]);
    vi.mocked(productsApi.list).mockResolvedValue({ items: [], total: 0, skip: 0, limit: 12 });
    renderPage(<ShopPage />, { route: '/shop', path: '/shop' });
    expect(await screen.findByText('No products found')).toBeInTheDocument();
  });
});

describe('cart', () => {
  it('refuses to add more than the stock available (guest cart)', async () => {
    const p = product({ inventory: { available_quantity: 1 } }) as never;
    await useCartStore.getState().addItem(p, 1);
    await expect(useCartStore.getState().addItem(p, 1)).rejects.toThrow('Only 1 of Test Lamp available');
    expect(useCartStore.getState().totalItems()).toBe(1);
  });

  it('shows totals with tax and shipping from the server settings', async () => {
    useCartStore.setState({ items: [{ product: product({ price: 50 }) as never, quantity: 1 }] });
    renderPage(<CartPage />, { route: '/cart', path: '/cart' });
    expect(await screen.findByText('$4.00')).toBeInTheDocument(); // 8% tax
    expect(screen.getByText('$69.00')).toBeInTheDocument(); // 50 + 4 + 15 shipping
  });
});

describe('checkout', () => {
  it('sends one idempotency key, even if submitted twice', async () => {
    localStorage.setItem('access_token', 'a');
    useAuthStore.setState({ user: user as never, isAuthenticated: true });
    useCartStore.setState({ items: [{ product: product() as never, quantity: 1 }] });
    vi.mocked(ordersApi.create).mockImplementation(() => new Promise(() => undefined));
    renderPage(<CheckoutPage />, { route: '/checkout', path: '/checkout' });
    await userEvent.type(screen.getByLabelText(/^Phone Number/), '5550100');
    await userEvent.type(screen.getByLabelText(/^Street Address/), '1 Street');
    await userEvent.type(screen.getByLabelText(/^City/), 'Town');
    await userEvent.type(screen.getByLabelText(/^State \/ Region/), 'TS');
    await userEvent.type(screen.getByLabelText(/^Postal Code/), '12345');
    const button = screen.getByRole('button', { name: 'Place Order' });
    await userEvent.click(button);
    await userEvent.click(button);
    await waitFor(() => expect(ordersApi.create).toHaveBeenCalledTimes(1));
    const [payload] = vi.mocked(ordersApi.create).mock.calls[0];
    expect(payload).toMatchObject({ payment_method: 'mock_card', simulate_outcome: 'success' });
    expect(screen.getByText(/no money is charged/)).toBeInTheDocument();
  });
});

describe('admin dashboard', () => {
  it('shows recorded figures and no invented growth percentages', async () => {
    vi.mocked(analyticsApi.getOverview).mockResolvedValue({
      total_revenue: 1234.5, total_orders: 7, avg_order_value: 176.36, total_customers: 3,
      revenue_trend: [], order_trend: [], top_products: [], category_performance: [],
      recent_orders: [], inventory_alerts: [{ product_name: 'Low Item', available_quantity: 1, reorder_point: 5 }],
    });
    renderPage(<DashboardPage />, { route: '/admin', path: '/admin' });
    expect(await screen.findByText('$1,234.50')).toBeInTheDocument();
    expect(screen.getByText('Low Item')).toBeInTheDocument();
    expect(screen.queryByText(/vs last period/)).not.toBeInTheDocument();
  });
});

const request = (over = {}) => ({
  id: 'r1', request_type: 'price_change', status: 'pending', title: 'Price change: Lamp',
  proposed_data: { recommended_price: 30 }, previous_data: { current_price: 25 }, created_at: '2026-01-01T00:00:00Z', updated_at: '', ...over,
}) as never;
const withClient = (ui: React.ReactElement) =>
  render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

describe('approval actions', () => {
  it('approves with notes', async () => {
    vi.mocked(approvalsApi.approve).mockResolvedValue(request({ status: 'approved' }));
    withClient(<ApprovalCard request={request()} />);
    await userEvent.type(screen.getByLabelText('Review notes'), 'looks fine');
    await userEvent.click(screen.getByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(approvalsApi.approve).toHaveBeenCalledWith('r1', 'looks fine'));
  });

  it('requires notes before requesting changes', async () => {
    withClient(<ApprovalCard request={request()} />);
    expect(screen.getByRole('button', { name: 'Request changes' })).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Review notes'), 'lower it');
    expect(screen.getByRole('button', { name: 'Request changes' })).toBeEnabled();
  });

  it('edits the proposed price before approval and shows server errors', async () => {
    vi.mocked(approvalsApi.edit).mockRejectedValue(new Error('Price must be a positive amount'));
    withClient(<ApprovalCard request={request()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    const field = screen.getByLabelText('recommended price');
    await userEvent.clear(field);
    await userEvent.type(field, '0');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(approvalsApi.edit).toHaveBeenCalledWith('r1', { recommended_price: 0 });
    expect(await screen.findByRole('alert')).toHaveTextContent('Price must be a positive amount');
  });

  it('offers no actions on a decided request', () => {
    withClient(<ApprovalCard request={request({ status: 'approved' })} />);
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
  });
});

describe('agent execution interface', () => {
  it('runs an agent, labels demo output and shows the stored result', async () => {
    vi.mocked(intelligenceApi.latestResults).mockResolvedValue([
      { execution_id: 'e1', mode: 'demo', model: null, data: { summary: 'Stock is fine', priorities: [], skus_requiring_action: 0, total_sku_evaluated: 3, recommendations: [] }, created_at: '2026-01-01T00:00:00Z' },
    ]);
    const run = vi.fn().mockResolvedValue({ execution_id: 'e2', status: 'completed', mode: 'demo', data: {}, message: 'Done.' });
    withClient(<AgentRunner resultType="operations_optimization" buttonLabel="Run it" run={run} />);
    expect(await screen.findByText('Demo output, not AI')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Run it' }));
    await waitFor(() => expect(run).toHaveBeenCalled());
    expect(await screen.findByText('Done.')).toBeInTheDocument();
  });

  it('shows a failed run clearly', async () => {
    vi.mocked(intelligenceApi.latestResults).mockResolvedValue([]);
    withClient(<AgentRunner resultType="x" buttonLabel="Run it" run={vi.fn().mockRejectedValue(new Error('Model unavailable'))} />);
    await userEvent.click(screen.getByRole('button', { name: 'Run it' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Model unavailable');
    void within;
  });
});
