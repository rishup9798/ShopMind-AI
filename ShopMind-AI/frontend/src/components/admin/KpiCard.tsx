import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import Card from '../ui/Card';

interface KpiCardProps {
  title: string;
  value: string | number;
  change?: string;
  isPositive?: boolean;
  icon?: React.ComponentType<{ className?: string }>;
}

const KpiCard: React.FC<KpiCardProps> = ({ title, value, change, isPositive = true, icon: Icon }) => {
  return (
    <Card className="flex flex-col justify-between p-5">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
          {title}
        </span>
        {Icon && (
          <div className="p-2 rounded-lg bg-background text-navy">
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      <div className="mt-1">
        <span className="text-2xl font-bold tracking-tight text-text-primary block">
          {value}
        </span>

        {change && (
          <div className="flex items-center gap-1.5 mt-2 text-xs font-medium">
            {isPositive ? (
              <span className="flex items-center text-green">
                <TrendingUp className="w-3.5 h-3.5 mr-0.5" />
                {change}
              </span>
            ) : (
              <span className="flex items-center text-error">
                <TrendingDown className="w-3.5 h-3.5 mr-0.5" />
                {change}
              </span>
            )}
            <span className="text-text-secondary font-normal">vs last period</span>
          </div>
        )}
      </div>
    </Card>
  );
};

export default KpiCard;
