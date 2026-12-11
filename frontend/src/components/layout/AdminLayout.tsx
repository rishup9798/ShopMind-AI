import React from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Boxes,
  ShoppingCart,
  Users,
  BarChart3,
  Sparkles,
  DollarSign,
  MessageSquare,
  Globe,
  Megaphone,
  CheckSquare,
  Bot,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Store,
  Menu,
} from 'lucide-react';
import { useAuthStore } from '../../store/auth';
import { useUIStore } from '../../store/ui';
import { useMeta } from '../../hooks/useMeta';
import NotificationBell from '../NotificationBell';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

const navItems: NavItem[] = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/intelligence', label: 'Intelligence Studio', icon: Sparkles },
  { to: '/admin/pricing', label: 'Pricing', icon: DollarSign },
  { to: '/admin/reviews', label: 'Customer Sentiment', icon: MessageSquare },
  { to: '/admin/competitors', label: 'Competitors', icon: Globe },
  { to: '/admin/marketing', label: 'Marketing Studio', icon: Megaphone },
  { to: '/admin/approvals', label: 'Approvals Workflow', icon: CheckSquare },
  { to: '/admin/agents', label: 'Agent Runs', icon: Bot },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

const AdminLayout: React.FC = () => {
  const { user, logout } = useAuthStore();
  const { sidebarOpen, toggleSidebar } = useUIStore();
  const navigate = useNavigate();

  const meta = useMeta();
  const location = useLocation();
  const [drawer, setDrawer] = React.useState(false);
  React.useEffect(() => setDrawer(false), [location.pathname]);
  // The drawer on small screens always shows labels
  const expanded = sidebarOpen || drawer;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-background text-text-primary">
      {drawer && <div className="fixed inset-0 bg-black/40 z-30 lg:hidden" onClick={() => setDrawer(false)} />}

      {/* Sidebar */}
      <aside
        className={`${expanded ? 'w-64' : 'w-20'} ${
          drawer ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } transition-all duration-300 ease-in-out bg-navy text-white flex flex-col fixed inset-y-0 left-0 z-40 shadow-lg`}
      >
        {/* Brand */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-white/10">
          <div className="flex items-center gap-3 overflow-hidden">
            <span className="w-9 h-9 rounded-lg bg-green text-white font-bold flex items-center justify-center shrink-0 text-base shadow-sm">
              S
            </span>
            {expanded && (
              <div className="truncate">
                <span className="font-bold text-sm tracking-tight text-white block">
                  ShopMind AI
                </span>
                <span className="text-[10px] text-white/50 block font-mono uppercase tracking-wider">
                  Retail Operations
                </span>
              </div>
            )}
          </div>
          <button
            onClick={toggleSidebar}
            className="hidden lg:block p-1 rounded text-white/60 hover:text-white hover:bg-white/10"
            title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            {sidebarOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-white/15 text-white shadow-xs font-semibold'
                      : 'text-white/70 hover:bg-white/10 hover:text-white'
                  }`
                }
                title={!expanded ? item.label : undefined}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {expanded && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* Footer actions */}
        <div className="p-3 border-t border-white/10 space-y-1">
          <NavLink
            to="/"
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-white/70 hover:bg-white/10 hover:text-white"
            title="View Storefront"
          >
            <Store className="w-4 h-4 shrink-0" />
            {expanded && <span>View Storefront</span>}
          </NavLink>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-error hover:bg-error/10 transition-colors"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {expanded && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className={`flex-1 min-w-0 flex flex-col ${sidebarOpen ? 'lg:ml-64' : 'lg:ml-20'} transition-all duration-300`}>
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-border sticky top-0 z-20 px-4 sm:px-6 flex items-center justify-between gap-2 shadow-xs">
          <div className="flex items-center gap-2 min-w-0">
            <button onClick={() => setDrawer(true)} className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-background" aria-label="Open menu">
              <Menu className="w-5 h-5" />
            </button>
            <span className="hidden sm:inline text-xs font-semibold uppercase tracking-wider text-text-secondary bg-background px-2.5 py-1 rounded border border-border whitespace-nowrap">
              Admin Console
            </span>
            {meta && (
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded border truncate ${
                  meta.ai_mode === 'demo' ? 'bg-warning/10 text-warning border-warning/20' : 'bg-green/10 text-green border-green/20'
                }`}
                title={meta.ai_mode === 'demo' ? 'Agent output is deterministic demo text, not from an AI model' : undefined}
              >
                {meta.ai_mode === 'demo' ? 'AI: Demo mode' : `AI: ${meta.llm_model}`}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <NotificationBell />
            <div className="flex items-center gap-2 text-right">
              <div className="hidden md:block">
                <p className="text-xs font-semibold text-text-primary">{user?.full_name || 'Admin User'}</p>
                <p className="text-[10px] text-text-secondary font-mono">{user?.email}</p>
              </div>
              <div className="w-8 h-8 rounded-full bg-navy text-white text-xs font-bold flex items-center justify-center">
                {user?.full_name?.charAt(0) || 'A'}
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
