import React from 'react';
import { Outlet, Link } from 'react-router-dom';

const AuthLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center mb-6">
        <Link to="/" className="inline-flex items-center gap-2 mb-2">
          <span className="w-9 h-9 rounded-lg bg-navy text-white font-bold flex items-center justify-center text-lg shadow-sm">
            S
          </span>
          <span className="font-bold text-xl tracking-tight text-navy">ShopMind AI</span>
        </Link>
        <p className="text-xs text-text-secondary">
          Smarter Retail. Better Decisions. Stronger Business.
        </p>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white py-8 px-6 shadow-sm border border-border rounded-2xl sm:px-10">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
