import React from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

const styles = {
  error: { box: 'bg-error/10 border-error/20 text-error', Icon: AlertCircle },
  success: { box: 'bg-green/10 border-green/20 text-green', Icon: CheckCircle2 },
  info: { box: 'bg-background border-border text-text-secondary', Icon: Info },
};

const Notice: React.FC<{ kind?: keyof typeof styles; children: React.ReactNode; className?: string }> = ({
  kind = 'info',
  children,
  className = '',
}) => {
  const { box, Icon } = styles[kind];
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={`flex items-start gap-2 p-3 rounded-lg border text-xs ${box} ${className}`}>
      <Icon className="w-4 h-4 shrink-0 mt-0.5" />
      <div className="min-w-0">{children}</div>
    </div>
  );
};

export default Notice;
