import React, { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from './store/auth';
import { useCartStore } from './store/cart';
import { FullPageSpinner } from './components/ui/Spinner';

// Layouts
import StorefrontLayout from './components/layout/StorefrontLayout';
import AdminLayout from './components/layout/AdminLayout';
import AuthLayout from './components/layout/AuthLayout';

// Storefront Pages
const HomePage = lazy(() => import('./pages/storefront/HomePage'));
const ShopPage = lazy(() => import('./pages/storefront/ShopPage'));
const ProductDetailPage = lazy(() => import('./pages/storefront/ProductDetailPage'));
const CartPage = lazy(() => import('./pages/storefront/CartPage'));
const CheckoutPage = lazy(() => import('./pages/storefront/CheckoutPage'));
const LoginPage = lazy(() => import('./pages/storefront/LoginPage'));
const RegisterPage = lazy(() => import('./pages/storefront/RegisterPage'));
const AboutPage = lazy(() => import('./pages/storefront/AboutPage'));

// Customer Pages
const AccountPage = lazy(() => import('./pages/storefront/AccountPage'));
const OrdersPage = lazy(() => import('./pages/storefront/OrdersPage'));
const OrderDetailPage = lazy(() => import('./pages/storefront/OrderDetailPage'));
const WishlistPage = lazy(() => import('./pages/storefront/WishlistPage'));
const CustomerProfilePage = lazy(() => import('./pages/storefront/CustomerProfilePage'));

// Admin Pages
const DashboardPage = lazy(() => import('./pages/admin/DashboardPage'));
const ProductsPage = lazy(() => import('./pages/admin/ProductsPage'));
const ProductEditPage = lazy(() => import('./pages/admin/ProductEditPage'));
const InventoryPage = lazy(() => import('./pages/admin/InventoryPage'));
const AdminOrdersPage = lazy(() => import('./pages/admin/OrdersPage'));
const AdminOrderDetailPage = lazy(() => import('./pages/admin/OrderDetailPage'));
const CustomersPage = lazy(() => import('./pages/admin/CustomersPage'));
const AnalyticsPage = lazy(() => import('./pages/admin/AnalyticsPage'));
const IntelligencePage = lazy(() => import('./pages/admin/IntelligencePage'));
const PricingPage = lazy(() => import('./pages/admin/PricingPage'));
const ReviewsPage = lazy(() => import('./pages/admin/ReviewsPage'));
const CompetitorsPage = lazy(() => import('./pages/admin/CompetitorsPage'));
const MarketingPage = lazy(() => import('./pages/admin/MarketingPage'));
const ApprovalsPage = lazy(() => import('./pages/admin/ApprovalsPage'));
const AgentsPage = lazy(() => import('./pages/admin/AgentsPage'));
const SettingsPage = lazy(() => import('./pages/admin/SettingsPage'));

// Auth Protection Wrapper
const ProtectedRoute: React.FC<{ children: React.ReactNode; requireAdmin?: boolean }> = ({
  children,
  requireAdmin = false,
}) => {
  const { isAuthenticated, isAdmin } = useAuthStore();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

const App: React.FC = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const loadCart = useCartStore((s) => s.load);

  useEffect(() => {
    if (isAuthenticated) void loadCart();
  }, [isAuthenticated, loadCart]);

  return (
    <Suspense fallback={<FullPageSpinner />}>
    <Routes>
      {/* Auth Routes */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      {/* Public Storefront Routes */}
      <Route element={<StorefrontLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/shop" element={<ShopPage />} />
        <Route path="/product/:id" element={<ProductDetailPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<ProtectedRoute><CheckoutPage /></ProtectedRoute>} />
        <Route path="/about" element={<AboutPage />} />

        {/* Customer Account Routes */}
        <Route
          path="/account"
          element={
            <ProtectedRoute>
              <AccountPage />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/account/orders" replace />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="orders/:id" element={<OrderDetailPage />} />
          <Route path="wishlist" element={<WishlistPage />} />
          <Route path="profile" element={<CustomerProfilePage />} />
        </Route>
      </Route>

      {/* Protected Admin Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="products/new" element={<ProductEditPage />} />
        <Route path="products/:id" element={<ProductEditPage />} />
        <Route path="inventory" element={<InventoryPage />} />
        <Route path="orders" element={<AdminOrdersPage />} />
        <Route path="orders/:id" element={<AdminOrderDetailPage />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="intelligence" element={<IntelligencePage />} />
        <Route path="pricing" element={<PricingPage />} />
        <Route path="reviews" element={<ReviewsPage />} />
        <Route path="competitors" element={<CompetitorsPage />} />
        <Route path="marketing" element={<MarketingPage />} />
        <Route path="approvals" element={<ApprovalsPage />} />
        <Route path="agents" element={<AgentsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      {/* Catch-all redirect */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
};

export default App;
