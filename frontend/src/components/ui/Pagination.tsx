import React from 'react';
import Button from './Button';

const Pagination: React.FC<{ page: number; limit: number; total: number; onChange: (page: number) => void }> = ({
  page,
  limit,
  total,
  onChange,
}) => {
  const pages = Math.ceil(total / limit);
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-3 pt-4">
      <Button variant="secondary" size="sm" disabled={page === 0} onClick={() => onChange(page - 1)}>Previous</Button>
      <span className="text-xs text-text-secondary">Page {page + 1} of {pages}</span>
      <Button variant="secondary" size="sm" disabled={page >= pages - 1} onClick={() => onChange(page + 1)}>Next</Button>
    </div>
  );
};

export default Pagination;
