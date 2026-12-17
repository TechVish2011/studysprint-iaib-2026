import {
  Activity,
  AlertCircle,
  Award,
  Calendar,
  Clock,
  Flame,
  Pencil,
  PlusCircle,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { AICoachCard } from '../components/ai/AICoachCard';
import { SmartAlertsPanel } from '../components/alerts/SmartAlertsPanel';
import { ConfidenceBySubjectChart } from '../components/charts/ConfidenceBySubjectChart';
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
  weekOverWeek,
  streaks,
  recoveryPlan,
  sprintScores,
  weeklyStandings,
  challenges,
  achievements,
  onNavigate,
  onLogSubject,
  onEditSession,
  onRequestDelete,
  onLoadSampleData,
  onOpenAuth,
}) {
  const recentSessions = sessions.slice(0, 5);
  const todayISO = getTodayISO();

  const examDaysRemaining =
    settings.examCountdown?.date && settings.examCountdown?.title
      ? daysBetweenISO(todayISO, settings.examCountdown.date)
      : null;

  const userStanding = weeklyStandings.find((s) => s.isCurrentUser);
  const friendPreview = weeklyStandings.filter((s) => s.isFriend).slice(0, 4);
  const topLeaderboardPreview = weeklyStandings.slice(0, 4);
  const activeChallenges = challenges.slice(0, 3);
  const unlockedAchievements = achievements.filter((a) => a.unlocked);

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Command Centre · {formatDisplayDate(todayISO)}</div>
          <h1 className="page-title">Welcome back, {settings.studentName}</h1>
          <p className="page-description">
            Rolling 7-day window ({formatDisplayDate(weeklyProgress.window.startISO)} –{' '}
            {formatDisplayDate(weeklyProgress.window.endISO)}) ·{' '}
            <strong>{sprintScores.league.current.name} League</strong> · {sprintScores.weeklyXP} weekly XP
            {userStanding ? ` · Rank #${userStanding.rank} (Demo Leaderboard)` : ''}
          </p>
        </div>

        <div className="header-actions">
          {!settings.onboardingCompleted && onOpenAuth && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onOpenAuth}
            >
              Personalize Profile / Sign In
            </button>
          )}
          {sessions.length === 0 && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onLoadSampleData}
            >
              <Sparkles size={16} />
              Load Demo Study Sessions
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate('sessions')}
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
            {weeklyProgress.progressPercent}% of {weeklyProgress.targetHours}h goal
            {weekOverWeek.hasPriorData && weekOverWeek.deltaPercent !== null
              ? ` · ${weekOverWeek.deltaMinutes >= 0 ? '+' : ''}${weekOverWeek.deltaPercent}% vs prior week`
              : ''}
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
            {weeklyProgress.sessionsCount} sessions this week · {streaks.currentStreak}d streak
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Competitive Rank</span>
            <span className="kpi-icon accent">
              <Trophy size={16} />
            </span>
          </div>
          <div className="kpi-value" data-testid="kpi-sprint-rank">
            #{userStanding?.rank || '—'} · {sprintScores.league.current.name}
          </div>
          <div className="kpi-meta">
            {sprintScores.weeklyXP} weekly XP · {sprintScores.allTimeXP} total XP (demo cohort)
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Weakest Subject</span>
            <span className="kpi-icon warning">
              <AlertCircle size={16} />
            </span>
          </div>
          <div
            className="kpi-value"
            style={{ fontSize: weakestSubject.isTie ? 18 : 22 }}
            data-testid="kpi-weakest-subject"
          >
            {weakestSubject.hasData
              ? weakestSubject.isTie
                ? `Tie: ${weakestSubject.tiedSubjects.join(', ')}`
                : weakestSubject.subject
              : 'No ratings yet'}
          </div>
          <div className="kpi-meta">
            {weakestSubject.hasData
              ? `Avg confidence: ${weakestSubject.averageConfidence.toFixed(1)} / 5`
              : `${sessions.length} total sessions recorded`}
          </div>
        </div>
      </div>

      <SmartAlertsPanel alerts={alerts} onAction={onLogSubject} />

      <AICoachCard
        settings={settings}
        sessions={sessions}
        weeklyProgress={weeklyProgress}
        weakestSubject={weakestSubject}
        alerts={alerts}
        recoveryPlan={recoveryPlan}
      />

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
                onClick={() => onNavigate('sessions')}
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
                onClick={() => onNavigate('sessions')}
              >
                Add Session
              </button>
            }
          />
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Subject Confidence Snapshot</h2>
              <p className="card-subtitle">Average 1–5 ratings from your saved sessions</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('learning')}
            >
              <TrendingUp size={15} />
              My Learning
            </button>
          </div>
          <ConfidenceBySubjectChart subjectBreakdown={subjectBreakdown} />
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Competition & Weekly Quests</h2>
              <p className="card-subtitle">
                Illustrative demonstration rankings paired with your live XP
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('leaderboards')}
            >
              Full Standings
            </button>
          </div>

          <div className="stack" style={{ gap: 14 }}>
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  marginBottom: 6,
                }}
              >
                <span>Weekly Leaderboard Preview (Demo Peers)</span>
                <span className="demo-pill" style={{ padding: '2px 8px', fontSize: 11 }}>
                  Simulated peers
                </span>
              </div>
              {topLeaderboardPreview.map((entry) => (
                <div
                  key={entry.id}
                  className={`session-item ${entry.isCurrentUser ? 'row-highlight' : ''}`}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 8,
                    borderBottom: 'none',
                    marginBottom: 4,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <strong style={{ width: 22 }}>#{entry.rank}</strong>
                    <span
                      className="avatar-circle"
                      style={{ width: 28, height: 28, fontSize: 11, background: entry.avatarColor }}
                    >
                      {entry.initials}
                    </span>
                    <span style={{ fontWeight: entry.isCurrentUser ? 700 : 500, fontSize: 13.5 }}>
                      {entry.name} {entry.isCurrentUser ? '(You)' : ''}
                    </span>
                  </div>
                  <span className="badge badge-accent">{entry.displayXP} XP</span>
                </div>
              ))}
            </div>

            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 8,
                }}
              >
                <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
                  Active Weekly Challenges ({challenges.filter((c) => c.completed).length}/
                  {challenges.length})
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onNavigate('challenges')}
                >
                  <Flame size={14} />
                  All Challenges
                </button>
              </div>
              <div className="stack" style={{ gap: 8 }}>
                {activeChallenges.map((ch) => (
                  <div key={ch.id} style={{ fontSize: 13 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span>{ch.title}</span>
                      <span style={{ color: 'var(--text-muted)' }}>
                        {ch.current}/{ch.target} {ch.unit}
                      </span>
                    </div>
                    <div className="progress-track" style={{ height: 6 }}>
                      <div
                        className={`progress-fill ${ch.completed ? 'success' : ''}`}
                        style={{ width: `${ch.progressPercent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div
              style={{
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: 10,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                <Award size={14} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
                {unlockedAchievements.length}/{achievements.length} badges unlocked ·{' '}
                {friendPreview.length} demo friends tracked
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate('arena')}
              >
                Open Arena
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Recent Study Activity</h2>
            <p className="card-subtitle">
              Newest recorded sessions · <span data-testid="kpi-sessions-count">{weeklyProgress.sessionsCount}</span>{' '}
              in last 7 days
            </p>
          </div>
          {sessions.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('sessions')}
            >
              Manage all ({sessions.length})
            </button>
          )}
        </div>

        {recentSessions.length === 0 ? (
          <EmptyState
            icon={Activity}
            title="No personal study sessions recorded yet"
            description="Record your first study session to earn Sprint XP, unlock badges, and track your rolling 7-day target."
            action={
              <div className="header-actions" style={{ justifyContent: 'center' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onNavigate('sessions')}
                >
                  Log Study Session
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={onLoadSampleData}
                >
                  Load Demo Study Sessions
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
                    {session.topic} ·{' '}
                    <span style={{ color: 'var(--text-muted)' }}>{formatDisplayDate(session.date)}</span>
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
