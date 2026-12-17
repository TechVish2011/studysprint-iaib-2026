import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { ConfidenceBySubjectChart } from '../components/charts/ConfidenceBySubjectChart';
import { DailyTrendChart } from '../components/charts/DailyTrendChart';
import { FocusHeatmap } from '../components/charts/FocusHeatmap';
import { SubjectDistributionChart } from '../components/charts/SubjectDistributionChart';
import { EmptyState } from '../components/common/EmptyState';
import { formatDuration } from '../services/calculations';
import { formatDisplayDate } from '../utils/dates';

export function Analytics({
  sessions,
  weeklyProgress,
  subjectBreakdown,
  dailyTrend7,
  dailyTrend14,
  weekOverWeek,
  streaks,
  onNavigate,
}) {
  const [trendRange, setTrendRange] = useState(7);
  const [subjectRange, setSubjectRange] = useState('week');

  const studiedSubjects = subjectBreakdown.filter((item) => item.sessionCount > 0);
  const totalAllTimeMinutes = sessions.reduce((sum, s) => sum + s.minutes, 0);

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Insights</div>
          <h1 className="page-title">Study Analytics</h1>
          <p className="page-description">
            Consistency streaks, week-over-week trends, and subject intelligence computed from saved sessions.
          </p>
        </div>
      </div>

      {sessions.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={BarChart3}
            title="No analytics available yet"
            description="Charts and subject comparisons generate automatically once you record your first study session."
            action={
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onNavigate('sessions')}
              >
                Log Study Session
              </button>
            }
          />
        </div>
      ) : (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <span className="kpi-label">Last 7 Days Studied</span>
              <div className="kpi-value">{formatDuration(weeklyProgress.totalMinutes)}</div>
              <span className="kpi-meta">{weeklyProgress.sessionsCount} sessions logged</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Week-over-Week</span>
              <div className="kpi-value">
                {weekOverWeek.hasPriorData && weekOverWeek.deltaPercent !== null
                  ? `${weekOverWeek.deltaMinutes >= 0 ? '+' : ''}${weekOverWeek.deltaPercent}%`
                  : 'Baseline week'}
              </div>
              <span className="kpi-meta">
                {weekOverWeek.hasPriorData
                  ? `Prior 7 days: ${formatDuration(weekOverWeek.priorMinutes)}`
                  : 'Need prior 7-day sessions to compare'}
              </span>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Study Streaks</span>
              <div className="kpi-value">{streaks.currentStreak}d active</div>
              <span className="kpi-meta">Longest streak: {streaks.longestStreak} days</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">All-Time Total</span>
              <div className="kpi-value">{formatDuration(totalAllTimeMinutes)}</div>
              <span className="kpi-meta">
                {sessions.length} sessions · {studiedSubjects.length} subjects
              </span>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Daily Study Trend</h2>
                  <p className="card-subtitle">Minutes studied per local date</p>
                </div>
                <div className="preset-row">
                  <button
                    type="button"
                    className={`preset-chip ${trendRange === 7 ? 'active' : ''}`}
                    onClick={() => setTrendRange(7)}
                  >
                    7 days
                  </button>
                  <button
                    type="button"
                    className={`preset-chip ${trendRange === 14 ? 'active' : ''}`}
                    onClick={() => setTrendRange(14)}
                  >
                    14 days
                  </button>
                </div>
              </div>
              <DailyTrendChart data={trendRange === 7 ? dailyTrend7 : dailyTrend14} />
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Study Time by Subject</h2>
                  <p className="card-subtitle">Distribution across subjects</p>
                </div>
                <div className="preset-row">
                  <button
                    type="button"
                    className={`preset-chip ${subjectRange === 'week' ? 'active' : ''}`}
                    onClick={() => setSubjectRange('week')}
                  >
                    Last 7 days
                  </button>
                  <button
                    type="button"
                    className={`preset-chip ${subjectRange === 'all' ? 'active' : ''}`}
                    onClick={() => setSubjectRange('all')}
                  >
                    All time
                  </button>
                </div>
              </div>
              <SubjectDistributionChart
                subjectBreakdown={subjectBreakdown}
                mode={subjectRange}
              />
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">12-Week Focus Consistency Heatmap</h2>
                <p className="card-subtitle">Daily study intensity across the last 84 local days</p>
              </div>
            </div>
            <FocusHeatmap sessions={sessions} />
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Average Confidence by Subject</h2>
                <p className="card-subtitle">
                  Sorted lowest to highest to surface topics needing review
                </p>
              </div>
            </div>
            <ConfidenceBySubjectChart subjectBreakdown={subjectBreakdown} />
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Subject Intelligence Table</h2>
                <p className="card-subtitle">Complete breakdown across all subjects</p>
              </div>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Last 7 Days</th>
                    <th>All Time</th>
                    <th>Sessions</th>
                    <th>Avg Confidence</th>
                    <th>Last Studied</th>
                  </tr>
                </thead>
                <tbody>
                  {subjectBreakdown.map((item) => (
                    <tr key={item.subject}>
                      <td>
                        <strong>{item.subject}</strong>
                      </td>
                      <td>{formatDuration(item.weekMinutes)}</td>
                      <td>{formatDuration(item.totalMinutes)}</td>
                      <td>{item.sessionCount}</td>
                      <td>
                        {item.averageConfidence !== null
                          ? `${item.averageConfidence.toFixed(1)} / 5`
                          : 'No ratings'}
                      </td>
                      <td>
                        {item.lastStudiedDate
                          ? `${formatDisplayDate(item.lastStudiedDate)} (${
                              item.daysSinceLastStudied === 0
                                ? 'Today'
                                : `${item.daysSinceLastStudied}d ago`
                            })`
                          : 'Never'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="session-cards-mobile">
              {subjectBreakdown.map((item) => (
                <div key={item.subject} className="session-card-mobile">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <strong>{item.subject}</strong>
                    <span className="badge badge-neutral">
                      {item.averageConfidence !== null
                        ? `${item.averageConfidence.toFixed(1)}/5`
                        : 'No ratings'}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    Last 7 days: {formatDuration(item.weekMinutes)} · All time:{' '}
                    {formatDuration(item.totalMinutes)} ({item.sessionCount} sessions)
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
