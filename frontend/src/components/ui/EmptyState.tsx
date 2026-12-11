import React from 'react';
import Button from './Button';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}) => (
  <div className="flex flex-col items-center justify-center text-center p-8 bg-white rounded-xl border border-border">
    {icon && <div className="text-text-secondary/60 mb-3">{icon}</div>}
    <h3 className="text-base font-semibold text-text-primary mb-1">{title}</h3>
    {description && <p className="text-sm text-text-secondary max-w-sm mb-4">{description}</p>}
    {actionLabel && onAction && (
      <Button variant="primary" size="sm" onClick={onAction}>
        {actionLabel}
      </Button>
    )}
  </div>
);

export default EmptyState;
