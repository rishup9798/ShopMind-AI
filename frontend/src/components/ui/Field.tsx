import React, { useId } from 'react';

const base =
  'w-full text-sm border border-border rounded-lg px-3 py-2 bg-white text-text-primary focus:outline-none focus:ring-2 focus:ring-navy/20 focus:border-navy disabled:bg-background';

export const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement> & { label: string }> = ({
  label,
  children,
  className = '',
  ...props
}) => {
  const id = useId();
  return (
    <div className="w-full">
      <label htmlFor={id} className="block text-sm font-medium text-text-primary mb-1.5">{label}</label>
      <select id={id} className={`${base} ${className}`} {...props}>{children}</select>
    </div>
  );
};

export const Textarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }> = ({
  label,
  className = '',
  ...props
}) => {
  const id = useId();
  return (
    <div className="w-full">
      <label htmlFor={id} className="block text-sm font-medium text-text-primary mb-1.5">{label}</label>
      <textarea id={id} rows={3} className={`${base} ${className}`} {...props} />
    </div>
  );
};
