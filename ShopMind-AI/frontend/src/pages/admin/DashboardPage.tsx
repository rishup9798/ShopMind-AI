import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  DollarSign,
  ShoppingCart,
  TrendingUp,
  Users,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import * as analyticsApi from '../../api/analytics';
import KpiCard from '../../components/admin/KpiCard';
import RevenueChart from '../../components/admin/RevenueChart';
import OrderTrendChart from '../../components/admin/OrderTrendChart';
import CategoryChart from '../../components/admin/CategoryChart';
import Card from '../../components/ui/Card';
import Spinner from '../../components/ui/Spinner';
import Badge, { statusBadge } from '../../components/ui/Badge';
import ErrorState from '../../components/ui/ErrorState';

const DashboardPage: React.FC = () => {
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
          Executive Operations Overview
        </h1>
        <p className="text-xs text-text-secondary mt-1">
          Figures from recorded orders. Cancelled and failed payments are excluded.
        </p>
      </div>

      {/* Row 1: KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Gross Order Value"
          value={`$${overview.total_revenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          icon={DollarSign}
        />
        <KpiCard
          title="Total Orders"
          value={overview.total_orders}
          icon={ShoppingCart}
        />
        <KpiCard
          title="Average Order Value"
          value={`$${overview.avg_order_value.toFixed(2)}`}
          icon={TrendingUp}
        />
        <KpiCard
          title="Customers"
          value={overview.total_customers}
          icon={Users}
        />
      </div>

      {/* Row 2: Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-sm text-text-primary">
                Revenue Trend
              </h3>
              <p className="text-xs text-text-secondary">Order value by day</p>
            </div>
            <span className="text-xs font-semibold text-green bg-green/10 px-2 py-0.5 rounded">
              Daily Aggregate
            </span>
          </div>
          <RevenueChart data={overview.revenue_trend} />
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-sm text-text-primary">
                Order Frequency
              </h3>
              <p className="text-xs text-text-secondary">Fulfillment order volume</p>
            </div>
            <span className="text-xs font-semibold text-navy bg-navy/10 px-2 py-0.5 rounded">
              Orders Count
            </span>
          </div>
          <OrderTrendChart data={overview.order_trend} />
        </Card>
      </div>

      {/* Row 3: Category Performance & Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="space-y-4">
          <h3 className="font-semibold text-sm text-text-primary">
            Category Share
          </h3>
          <p className="text-xs text-text-secondary">Revenue distribution across catalog</p>
          <CategoryChart data={overview.category_performance} />
        </Card>

        <Card className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm text-text-primary">
              Top Selling Products
            </h3>
            <Link to="/admin/products" className="text-xs text-navy hover:underline">
              View All Products
            </Link>
          </div>
          <div className="divide-y divide-border overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-text-secondary font-medium">
                <tr>
                  <th className="pb-2">Product Name</th>
                  <th className="pb-2 text-right">Units Sold</th>
                  <th className="pb-2 text-right">Total Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-text-primary">
                {overview.top_products.map((p, idx) => (
                  <tr key={idx} className="hover:bg-background/50">
                    <td className="py-2.5 font-medium">{p.name}</td>
                    <td className="py-2.5 text-right text-text-secondary">{p.units_sold}</td>
                    <td className="py-2.5 text-right font-semibold text-navy">
                      ${p.revenue.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Row 4: Inventory Alerts & Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-warning" />
              <h3 className="font-semibold text-sm text-text-primary">
                Low Stock Alerts
              </h3>
            </div>
            <Link to="/admin/inventory" className="text-xs text-navy hover:underline">
              Manage Stock
            </Link>
          </div>

          <div className="divide-y divide-border">
            {overview.inventory_alerts.length === 0 ? (
              <p className="text-xs text-text-secondary italic py-4">
                All inventory quantities are above reorder thresholds.
              </p>
            ) : (
              overview.inventory_alerts.map((alert, idx) => (
                <div key={idx} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-medium text-text-primary block">
                      {alert.product_name}
                    </span>
                    <span className="text-text-secondary">
                      Reorder threshold: {alert.reorder_point} units
                    </span>
                  </div>
                  <Badge variant="error" dot>
                    {alert.available_quantity} left in stock
                  </Badge>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm text-text-primary">
              Recent Orders
            </h3>
            <Link to="/admin/orders" className="text-xs text-navy hover:underline">
              All Orders
            </Link>
          </div>

          <div className="divide-y divide-border">
            {overview.recent_orders.map((o, idx) => (
              <div key={idx} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-mono font-semibold text-navy block">
                    #{o.order_number}
                  </span>
                  <span className="text-text-secondary">
                    {o.customer_name ?? 'Customer'} · {new Date(o.created_at).toLocaleDateString()}
                  </span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-text-primary block">
                    ${o.total.toFixed(2)}
                  </span>
                  <Badge variant={statusBadge(o.status)}>
                    {o.status.replace(/_/g, ' ')}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default DashboardPage;
