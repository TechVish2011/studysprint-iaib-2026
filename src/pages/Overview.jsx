import {
  Activity,
  AlertCircle,
  Calendar,
  Clock,
  Pencil,
  PlusCircle,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import { SmartAlertsPanel } from '../components/alerts/SmartAlertsPanel';
import { DailyTrendChart } from '../components/charts/DailyTrendChart';
import { SubjectDistributionChart } from '../components/charts/SubjectDistributionChart';
import { ConfidenceBadge } from '../components/common/ConfidenceBadge';
import { EmptyState } from '../components/common/EmptyState';
import { formatDuration } from '../services/calculations';
import { daysBetweenISO, formatDisplayDate, getTodayISO } from '../utils/dates';

export function Overview({
  sessions,
  settings,
  weeklyProgress,
  subjectBreakdown,
  weakestSubject,
  dailyTrend7,
  alerts,
  onNavigate,
  onLogSubject,
  onEditSession,
  onRequestDelete,
  onLoadSampleData,
}) {
  const recentSessions = sessions.slice(0, 5);
  const todayISO = getTodayISO();

  const examDaysRemaining =
    settings.examCountdown?.date && settings.examCountdown?.title
      ? daysBetweenISO(todayISO, settings.examCountdown.date)
      : null;

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Dashboard</div>
          <h1 className="page-title">Study Overview</h1>
          <p className="page-description">
            Rolling 7-day window ({formatDisplayDate(weeklyProgress.window.startISO)} –{' '}
            {formatDisplayDate(weeklyProgress.window.endISO)})
          </p>
        </div>

        <div className="header-actions">
          {sessions.length === 0 && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onLoadSampleData}
            >
              <Sparkles size={16} />
              Load Sample Data
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate('logger')}
          >
            <PlusCircle size={16} />
            Log Study Session
          </button>
        </div>
      </div>

      {examDaysRemaining !== null && (
        <div className="banner info">
          <div className="banner-main">
            <Calendar size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <div>
              <strong>{settings.examCountdown.title}</strong>:{' '}
              {examDaysRemaining > 0
                ? `${examDaysRemaining} ${examDaysRemaining === 1 ? 'day' : 'days'} remaining (${formatDisplayDate(settings.examCountdown.date)})`
                : examDaysRemaining === 0
                  ? 'Exam day is today — keep revisions light and focused.'
                  : `Target date passed (${formatDisplayDate(settings.examCountdown.date)}). Update in Settings.`}
            </div>
          </div>
        </div>
      )}

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Last 7 Days Total</span>
            <span className="kpi-icon accent">
              <Clock size={16} />
            </span>
          </div>
          <div className="kpi-value" data-testid="kpi-weekly-total">
            {formatDuration(weeklyProgress.totalMinutes)}
          </div>
          <div className="progress-track">
            <div
              className={`progress-fill ${weeklyProgress.isGoalMet ? 'success' : ''}`}
              style={{ width: `${weeklyProgress.progressPercent}%` }}
            />
          </div>
          <div className="kpi-meta">
            {weeklyProgress.progressPercent}% of {weeklyProgress.targetHours}h weekly target
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Remaining Time</span>
            <span className={`kpi-icon ${weeklyProgress.isGoalMet ? 'success' : 'warning'}`}>
              <Target size={16} />
            </span>
          </div>
          <div className="kpi-value" data-testid="kpi-remaining-time">
            {weeklyProgress.remainingMinutes === 0
              ? 'Target met'
              : formatDuration(weeklyProgress.remainingMinutes)}
          </div>
          <div className="kpi-meta">
            Weekly goal: {weeklyProgress.targetHours} hours
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Study Sessions</span>
            <span className="kpi-icon">
              <Activity size={16} />
            </span>
          </div>
          <div className="kpi-value" data-testid="kpi-sessions-count">
            {weeklyProgress.sessionsCount}
          </div>
          <div className="kpi-meta">
            In last 7 days · {sessions.length} total saved
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Weakest Subject</span>
            <span className="kpi-icon warning">
              <AlertCircle size={16} />
            </span>
          </div>
          <div className="kpi-value" style={{ fontSize: weakestSubject.isTie ? 18 : 22 }} data-testid="kpi-weakest-subject">
            {weakestSubject.hasData
              ? weakestSubject.isTie
                ? `Tie: ${weakestSubject.tiedSubjects.join(', ')}`
                : weakestSubject.subject
              : 'No ratings yet'}
          </div>
          <div className="kpi-meta">
            {weakestSubject.hasData
              ? `Avg confidence: ${weakestSubject.averageConfidence.toFixed(1)} / 5`
              : 'Add sessions with confidence ratings'}
          </div>
        </div>
      </div>

      <SmartAlertsPanel alerts={alerts} onAction={onLogSubject} />

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Daily Study Activity (Last 7 Days)</h2>
              <p className="card-subtitle">Actual minutes logged per local calendar day</p>
            </div>
          </div>
          <DailyTrendChart
            data={dailyTrend7}
            emptyAction={
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onNavigate('logger')}
              >
                Log First Session
              </button>
            }
          />
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Study Time by Subject (Last 7 Days)</h2>
              <p className="card-subtitle">Compare effort across your subjects</p>
            </div>
          </div>
          <SubjectDistributionChart
            subjectBreakdown={subjectBreakdown}
            mode="week"
            emptyAction={
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onNavigate('logger')}
              >
                Add Session
              </button>
            }
          />
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Recent Activity</h2>
            <p className="card-subtitle">Newest recorded study sessions</p>
          </div>
          {sessions.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('history')}
            >
              View all ({sessions.length})
            </button>
          )}
        </div>

        {recentSessions.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="No study sessions recorded yet"
            description="Record your first study session to track weekly progress, confidence trends, and neglected subjects."
            action={
              <div className="header-actions" style={{ justifyContent: 'center' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onNavigate('logger')}
                >
                  Log Study Session
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={onLoadSampleData}
                >
                  Load Sample Data
                </button>
              </div>
            }
          />
        ) : (
          <div>
            {recentSessions.map((session) => (
              <div key={session.id} className="session-item">
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong>{session.subject}</strong>
                    <span className="badge badge-neutral">{formatDuration(session.minutes)}</span>
                    <ConfidenceBadge confidence={session.confidence} />
                  </div>
                  <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                    {session.topic} · <span style={{ color: 'var(--text-muted)' }}>{formatDisplayDate(session.date)}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Edit ${session.topic}`}
                    onClick={() => onEditSession(session)}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn danger"
                    aria-label={`Delete ${session.topic}`}
                    onClick={() => onRequestDelete(session)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
