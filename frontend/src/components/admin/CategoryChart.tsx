import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';

interface CategoryChartProps {
  data: { name: string; revenue: number; percentage: number }[];
}

const COLORS = ['#142B3B', '#277C61', '#D99A35', '#687586', '#3B82F6', '#8B5CF6'];

const CategoryChart: React.FC<CategoryChartProps> = ({ data }) => {
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="h-52 w-52 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              innerRadius={55}
              outerRadius={80}
              paddingAngle={3}
              dataKey="revenue"
            >
              {data.map((_, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: '#FFFFFF',
                borderRadius: '8px',
                border: '1px solid #E5E9EE',
                fontSize: '12px',
              }}
              formatter={(value: any) => [`$${Number(value).toFixed(2)}`, 'Revenue']}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="flex-1 w-full space-y-2 text-xs">
        {data.map((item, idx) => (
          <div key={item.name} className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: COLORS[idx % COLORS.length] }}
              />
              <span className="text-text-primary font-medium truncate">{item.name}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-text-secondary">${item.revenue.toFixed(2)}</span>
              <span className="font-semibold text-text-primary w-10 text-right">
                {item.percentage}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CategoryChart;
