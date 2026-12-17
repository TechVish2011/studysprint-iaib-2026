import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { EmptyState } from '../common/EmptyState';
import { formatDuration } from '../../services/calculations';

function TrendTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div
      style={{
        background: '#0f172a',
        color: '#f8fafc',
        padding: '8px 12px',
        borderRadius: 8,
        fontSize: 12.5,
        boxShadow: '0 4px 12px rgba(15,23,42,0.2)',
      }}
    >
      <div style={{ fontWeight: 600, marginBottom: 2 }}>{item.date}</div>
      <div>Study time: {formatDuration(item.totalMinutes)}</div>
      <div>Sessions: {item.sessionCount}</div>
    </div>
  );
}

export function DailyTrendChart({ data, emptyAction }) {
  const hasAnyStudy = data.some((d) => d.totalMinutes > 0);

  if (!hasAnyStudy) {
    return (
      <EmptyState
        icon={BarChart3}
        title="No study hours in this window"
        description="Log a study session to see your daily minutes and consistency over the last 7 days."
        action={emptyAction}
      />
    );
  }

  return (
    <div className="chart-box" role="img" aria-label="Daily study activity bar chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 12, fill: '#64748b' }}
            axisLine={{ stroke: '#e2e8f0' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 12, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
            unit="m"
          />
          <Tooltip content={<TrendTooltip />} cursor={{ fill: 'rgba(79,70,229,0.06)' }} />
          <Bar dataKey="totalMinutes" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={42} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
