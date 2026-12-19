import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Gauge } from 'lucide-react';
import { EmptyState } from '../common/EmptyState';

function ConfidenceTooltip({ active, payload }) {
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
      <div>Average confidence: {item.averageConfidence.toFixed(1)} / 5</div>
      <div>Rated sessions: {item.confidenceCount}</div>
    </div>
  );
}

function getBarColor(score) {
  if (score >= 4) return '#059669';
  if (score >= 3) return '#d97706';
  return '#dc2626';
}

export function ConfidenceBySubjectChart({ subjectBreakdown }) {
  const chartData = subjectBreakdown
    .filter((item) => item.averageConfidence !== null)
    .sort((a, b) => a.averageConfidence - b.averageConfidence);

  if (chartData.length === 0) {
    return (
      <EmptyState
        icon={Gauge}
        title="No confidence ratings yet"
        description="Log sessions with 1–5 confidence ratings to compare subject mastery."
      />
    );
  }

  return (
    <div className="chart-box" role="img" aria-label="Average confidence by subject bar chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="subject"
            tick={{ fontSize: 11.5, fill: '#64748b' }}
            axisLine={{ stroke: '#e2e8f0' }}
            tickLine={false}
          />
          <YAxis
            domain={[0, 5]}
            ticks={[1, 2, 3, 4, 5]}
            tick={{ fontSize: 12, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<ConfidenceTooltip />} cursor={{ fill: 'rgba(79,70,229,0.06)' }} />
          <Bar dataKey="averageConfidence" radius={[6, 6, 0, 0]} maxBarSize={40}>
            {chartData.map((entry) => (
              <Cell key={entry.subject} fill={getBarColor(entry.averageConfidence)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
