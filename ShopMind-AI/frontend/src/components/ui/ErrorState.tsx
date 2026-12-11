import React from 'react';
import { AlertCircle } from 'lucide-react';
import Button from './Button';

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Something went wrong',
  message = 'Failed to load data. Please try again.',
  onRetry,
}) => (
  <div className="flex flex-col items-center justify-center text-center p-8 bg-error/5 rounded-xl border border-error/20">
    <AlertCircle className="w-8 h-8 text-error mb-2" />
    <h3 className="text-base font-semibold text-text-primary mb-1">{title}</h3>
    <p className="text-sm text-text-secondary max-w-sm mb-4">{message}</p>
    {onRetry && (
      <Button variant="secondary" size="sm" onClick={onRetry}>
        Try Again
      </Button>
    )}
  </div>
);

export default ErrorState;
