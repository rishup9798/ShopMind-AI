import React from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Package, Heart, User, LogOut } from 'lucide-react';
import { useAuthStore } from '../../store/auth';

const AccountPage: React.FC = () => {
  const { user, logout } = useAuthStore();
  const location = useLocation();

  const links = [
    { to: '/account/orders', label: 'My Orders', icon: Package },
    { to: '/account/wishlist', label: 'Saved Items', icon: Heart },
    { to: '/account/profile', label: 'Account Profile', icon: User },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-primary">
          Customer Portal
        </h1>
        <p className="text-xs text-text-secondary mt-1">
          Welcome back, {user?.full_name || 'Customer'} ({user?.email})
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        {/* Navigation Sidebar */}
        <div className="space-y-1">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname.startsWith(link.to);
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-navy text-white font-semibold'
                    : 'text-text-primary hover:bg-white hover:text-navy'
                }`}
              >
                <Icon className="w-4 h-4" />
                {link.label}
              </Link>
            );
          })}

          <button
            onClick={() => void logout()}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-medium text-error hover:bg-error/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>

        {/* Content Area */}
        <div className="md:col-span-3">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default AccountPage;
