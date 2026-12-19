import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BookOpen } from 'lucide-react';
import { EmptyState } from '../common/EmptyState';
import { formatDuration } from '../../services/calculations';

function SubjectTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div
      style={{
        background: '#111114',
        color: '#f8fafc',
        padding: '8px 12px',
        borderRadius: 8,
        fontSize: 12.5,
      }}
    >
      <div style={{ fontWeight: 600, marginBottom: 2 }}>{item.subject}</div>
      <div>Time: {formatDuration(item.minutes)}</div>
      <div>Sessions: {item.sessions}</div>
    </div>
  );
}

export function SubjectDistributionChart({
  subjectBreakdown,
  mode = 'week',
  emptyAction,
}) {
  const chartData = subjectBreakdown
    .map((item) => ({
      subject: item.subject,
      minutes: mode === 'week' ? item.weekMinutes : item.totalMinutes,
      sessions: mode === 'week' ? item.weekSessionCount : item.sessionCount,
    }))
    .filter((item) => item.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes);

  if (chartData.length === 0) {
    return (
      <EmptyState
        icon={BookOpen}
        title="No subject distribution yet"
        description="Once you log sessions, your study balance across subjects will appear here."
        action={emptyAction}
      />
    );
  }

  return (
    <div className="chart-box" role="img" aria-label="Study time distribution by subject bar chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" horizontal={false} />
          <XAxis
            type="number"
            tick={{ fontSize: 12, fill: 'var(--text-muted)' }}
            axisLine={{ stroke: 'var(--border-subtle)' }}
            tickLine={false}
            unit="m"
          />
          <YAxis
            type="category"
            dataKey="subject"
            width={112}
            tick={{ fontSize: 12, fill: 'var(--text-secondary)' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<SubjectTooltip />} cursor={{ fill: 'rgba(37,99,235,0.08)' }} />
          <Bar dataKey="minutes" fill="#3b82f6" radius={[0, 6, 6, 0]} maxBarSize={26} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
