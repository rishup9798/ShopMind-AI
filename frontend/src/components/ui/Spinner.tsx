import React from 'react';
import { Loader2 } from 'lucide-react';

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeMap = { sm: 'w-4 h-4', md: 'w-6 h-6', lg: 'w-8 h-8' };

const Spinner: React.FC<SpinnerProps> = ({ size = 'md', className = '' }) => (
  <Loader2 className={`animate-spin text-navy ${sizeMap[size]} ${className}`} />
);

export default Spinner;

export const FullPageSpinner = () => (
  <div className="flex h-screen items-center justify-center">
    <Spinner size="lg" />
  </div>
);
