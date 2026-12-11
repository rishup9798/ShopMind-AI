import React from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ShoppingBag, Search, User as UserIcon, LogOut, LayoutDashboard, Heart, Menu, X } from 'lucide-react';
import { useAuthStore } from '../../store/auth';
import { useCartStore } from '../../store/cart';
import { getCategories } from '../../api/products';
import { useMeta } from '../../hooks/useMeta';
import NotificationBell from '../NotificationBell';

const StorefrontLayout: React.FC = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuthStore();
  const totalItems = useCartStore((s) => s.totalItems());
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = React.useState('');

  const meta = useMeta();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = React.useState(false);
  const { data: categories = [] } = useQuery({ queryKey: ['categories'], queryFn: getCategories });
  const categoryLink = (id: string) => `/shop?category=${id}`;

  React.useEffect(() => setMenuOpen(false), [location.pathname, location.search]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setMenuOpen(false);
    if (searchQuery.trim()) {
      navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-text-primary">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-border shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Logo & Navigation */}
          <div className="flex items-center gap-2 lg:gap-8">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-background"
              aria-label="Menu"
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <Link to="/" className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-navy text-white font-bold flex items-center justify-center text-lg">
                S
              </span>
              <span className="font-bold text-lg tracking-tight text-navy hidden sm:inline whitespace-nowrap">ShopMind AI</span>
            </Link>

            <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-text-secondary">
              <Link to="/shop" className="hover:text-navy transition-colors">
                Catalog
              </Link>
              {categories.slice(0, 2).map((c) => (
                <Link key={c.id} to={categoryLink(c.id)} className="hover:text-navy transition-colors whitespace-nowrap">
                  {c.name}
                </Link>
              ))}
              <Link to="/about" className="hover:text-navy transition-colors">
                About
              </Link>
            </nav>
          </div>

          {/* Search bar */}
          <form onSubmit={handleSearch} className="flex-1 max-w-md hidden md:block relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
            <input
              type="search"
              aria-label="Search products"
              placeholder="Search products, brands, SKU..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-background border border-border rounded-lg pl-9 pr-4 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/20 focus:border-navy"
            />
          </form>

          {/* Right actions */}
          <div className="flex items-center gap-1 sm:gap-3">
            <Link
              to="/cart"
              className="relative p-2 text-text-primary hover:text-navy rounded-lg hover:bg-background transition-colors"
              title="Shopping Cart"
              aria-label={`Shopping cart, ${totalItems} items`}
            >
              <ShoppingBag className="w-5 h-5" />
              {totalItems > 0 && (
                <span className="absolute top-1 right-1 bg-green text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {totalItems}
                </span>
              )}
            </Link>

            {isAuthenticated ? (
              <div className="flex items-center gap-1 sm:gap-3">
                <NotificationBell />
                <Link
                  to="/account/wishlist"
                  className="p-2 text-text-secondary hover:text-navy rounded-lg hover:bg-background hidden sm:flex"
                  title="Wishlist"
                >
                  <Heart className="w-5 h-5" />
                </Link>

                {isAdmin && (
                  <Link
                    to="/admin"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy/10 text-navy text-xs font-semibold hover:bg-navy/15 transition-colors"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline whitespace-nowrap">Admin Panel</span>
                  </Link>
                )}

                <Link
                  to="/account"
                  className="flex items-center gap-1.5 text-sm font-medium text-text-primary hover:text-navy"
                  aria-label="My account"
                >
                  <UserIcon className="w-4 h-4" />
                  <span className="hidden sm:inline">{user?.full_name?.split(' ')[0]}</span>
                </Link>

                <button
                  onClick={() => void logout()}
                  aria-label="Sign out"
                  className="p-1.5 text-text-secondary hover:text-error rounded-lg hover:bg-background"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-2 sm:px-3 py-1.5 text-sm font-medium text-text-secondary hover:text-navy whitespace-nowrap"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-3 py-1.5 text-sm font-medium bg-navy text-white rounded-lg hover:bg-navy/90 shadow-xs"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
        {menuOpen && (
          <div className="lg:hidden border-t border-border bg-white px-4 py-3 space-y-3">
            <form onSubmit={handleSearch} className="md:hidden">
              <input
                type="search"
                aria-label="Search products"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm"
              />
            </form>
            <nav className="flex flex-col text-sm font-medium">
              <Link to="/shop" className="py-2">Catalog</Link>
              {categories.map((c) => (
                <Link key={c.id} to={categoryLink(c.id)} className="py-2">{c.name}</Link>
              ))}
              {isAuthenticated && <Link to="/account/wishlist" className="py-2">Wishlist</Link>}
              <Link to="/about" className="py-2">About</Link>
            </nav>
          </div>
        )}
      </header>

      {meta && (
        <div className="bg-navy/5 text-navy text-[11px] text-center px-4 py-1.5 border-b border-border">
          Demonstration store — payments are simulated and no money is charged.
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-border mt-16 text-sm text-text-secondary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="w-6 h-6 rounded bg-navy text-white font-bold flex items-center justify-center text-sm">
                S
              </span>
              <span className="font-bold text-base text-navy">ShopMind AI</span>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed mb-4">
              Smarter Retail. Better Decisions. Stronger Business. A demonstration commerce and retail operations system.
            </p>
            <p className="text-xs text-text-secondary/70">
              © {new Date().getFullYear()} ShopMind AI.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-text-primary text-xs uppercase tracking-wider mb-3">
              Catalog
            </h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/shop" className="hover:text-navy">All Products</Link></li>
              {categories.map((c) => (
                <li key={c.id}><Link to={categoryLink(c.id)} className="hover:text-navy">{c.name}</Link></li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-text-primary text-xs uppercase tracking-wider mb-3">
              Customer Care
            </h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/account/orders" className="hover:text-navy">Order History</Link></li>
              <li><Link to="/cart" className="hover:text-navy">Shopping Bag</Link></li>
              <li><Link to="/about" className="hover:text-navy">Platform Overview</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-text-primary text-xs uppercase tracking-wider mb-3">
              AI Assistance
            </h4>
            <p className="text-xs text-text-secondary leading-relaxed mb-3">
              Six agents help staff draft product content, review prices, summarise feedback and plan stock.
              A person approves every change.
            </p>
            {meta && (
              <div className="inline-flex items-center px-2.5 py-1 rounded bg-background text-text-secondary font-semibold text-xs border border-border">
                {meta.ai_mode === 'demo' ? 'Demo mode: no AI model connected' : `AI model: ${meta.llm_model}`}
              </div>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};

export default StorefrontLayout;
