import React from 'react';
import { useQuery } from '@tanstack/react-query';
import * as analyticsApi from '../../api/analytics';
import RevenueChart from '../../components/admin/RevenueChart';
import OrderTrendChart from '../../components/admin/OrderTrendChart';
import CategoryChart from '../../components/admin/CategoryChart';
import Card from '../../components/ui/Card';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';

const AnalyticsPage: React.FC = () => {
  const { data: overview, isLoading, error, refetch } = useQuery({
    queryKey: ['analytics-overview'],
    queryFn: () => analyticsApi.getOverview(),
  });

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!overview) return <ErrorState message={(error as Error | null)?.message} onRetry={() => refetch()} />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-primary">
          Sales Analytics
        </h1>
        <p className="text-xs text-text-secondary mt-1">
          Revenue, orders and category share from recorded orders
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-4">
          <h3 className="font-semibold text-sm text-text-primary">
            Revenue by Day (Last 30 Days)
          </h3>
          <RevenueChart data={overview.revenue_trend} />
        </Card>

        <Card className="space-y-4">
          <h3 className="font-semibold text-sm text-text-primary">
            Orders by Day
          </h3>
          <OrderTrendChart data={overview.order_trend} />
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="space-y-4">
          <h3 className="font-semibold text-sm text-text-primary">
            Category Contribution
          </h3>
          <CategoryChart data={overview.category_performance} />
        </Card>

        <Card className="lg:col-span-2 space-y-4">
          <h3 className="font-semibold text-sm text-text-primary">
            Top Products
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border text-text-secondary pb-2">
                <tr>
                  <th className="py-2">Item</th>
                  <th className="py-2 text-right">Units Sold</th>
                  <th className="py-2 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {overview.top_products.map((p, idx) => (
                  <tr key={idx}>
                    <td className="py-2.5 font-medium text-text-primary">{p.name}</td>
                    <td className="py-2.5 text-right text-text-secondary">{p.units_sold}</td>
                    <td className="py-2.5 text-right font-bold text-navy">
                      ${p.revenue.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AnalyticsPage;
