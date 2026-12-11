import React from 'react';

type Variant = 'success' | 'warning' | 'error' | 'neutral' | 'info' | 'purple';

interface BadgeProps {
  variant?: Variant;
  children: React.ReactNode;
  className?: string;
  dot?: boolean;
}

const variantClasses: Record<Variant, string> = {
  success: 'bg-green/10 text-green border-green/20',
  warning: 'bg-warning/10 text-warning border-warning/20',
  error: 'bg-error/10 text-error border-error/20',
  neutral: 'bg-background text-text-secondary border-border',
  info: 'bg-blue-50 text-blue-600 border-blue-200',
  purple: 'bg-purple-50 text-purple-600 border-purple-200',
};

const dotColors: Record<Variant, string> = {
  success: 'bg-green',
  warning: 'bg-warning',
  error: 'bg-error',
  neutral: 'bg-text-secondary',
  info: 'bg-blue-500',
  purple: 'bg-purple-500',
};

const Badge: React.FC<BadgeProps> = ({ variant = 'neutral', children, className = '', dot }) => (
  <span
    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border ${variantClasses[variant]} ${className}`}
  >
    {dot && <span className={`w-1.5 h-1.5 rounded-full ${dotColors[variant]}`} />}
    {children}
  </span>
);

export default Badge;

export function statusBadge(status: string): Variant {
  const map: Record<string, Variant> = {
    pending: 'warning', pending_approval: 'warning', changes_requested: 'warning',
    processing: 'info', running: 'info', draft: 'neutral', superseded: 'neutral',
    shipped: 'purple', delivered: 'success', approved: 'success', paid: 'success', completed: 'success',
    cancelled: 'error', rejected: 'error', failed: 'error', payment_failed: 'error', refunded: 'neutral',
  };
  return map[status] ?? 'neutral';
}
