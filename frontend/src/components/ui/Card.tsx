import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  padding?: boolean;
}

const Card: React.FC<CardProps> = ({ children, className = '', padding = true, ...props }) => (
  <div
    className={`bg-white border border-border rounded-xl shadow-sm ${padding ? 'p-6' : ''} ${className}`}
    {...props}
  >
    {children}
  </div>
);

export default Card;
