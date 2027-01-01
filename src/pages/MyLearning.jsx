import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  PlusCircle,
  Sliders,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AICoachCard } from '../components/ai/AICoachCard';
import { SmartAlertsPanel } from '../components/alerts/SmartAlertsPanel';
import { EmptyState } from '../components/common/EmptyState';
import { FlashcardsPanel } from '../components/learning/FlashcardsPanel';
import { formatDuration } from '../services/calculations';
import { runWhatIfSimulation } from '../services/intelligence';
import { formatDisplayDate } from '../utils/dates';

function getUrgencyBadgeClass(urgency) {
  if (urgency === 'High priority') return 'badge-danger';
  if (urgency === 'Needs review') return 'badge-warning';
  return 'badge-success';
}

export function MyLearning({
  sessions,
  settings,
  diaryEntries,
  tasks,
  flashcards,
  weeklyProgress,
  weakestSubject,
  alerts,
  revisionPriorities,
  subjectBreakdown,
  recoveryPlan,
  onLogSubject,
  onQuickAddTask,
  onAddFlashcard,
  onReviewFlashcard,
  onDeleteFlashcard,
  onNavigate,
}) {
  const [simSubject, setSimSubject] = useState(
    revisionPriorities[0]?.subject || settings.subjects[0] || 'Mathematics'
  );
  const [simMinutes, setSimMinutes] = useState(30);
  const [simDays, setSimDays] = useState(5);

  const simulation = useMemo(
    () =>
      runWhatIfSimulation({
        sessions,
        settings,
        scenarioSubject: simSubject,
        dailyMinutes: simMinutes,
        daysPerWeek: simDays,
      }),
    [sessions, settings, simSubject, simMinutes, simDays]
  );

  const unstudiedSubjects = subjectBreakdown.filter(
    (item) => item.sessionCount === 0 && item.subject !== 'Other'
  );

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Academic Intelligence</div>
          <h1 className="page-title">My Learning</h1>
          <p className="page-description">
            Weakness radar, realistic Recovery Mode planning, and an interactive What-If schedule simulator.
          </p>
        </div>
        <div className="header-actions">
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

      <SmartAlertsPanel alerts={alerts} onAction={onLogSubject} />

      <AICoachCard
        settings={settings}
        sessions={sessions}
        weeklyProgress={weeklyProgress}
        weakestSubject={weakestSubject}
        alerts={alerts}
        recoveryPlan={recoveryPlan}
        tasks={tasks}
        diaryEntries={diaryEntries}
        flashcards={flashcards}
        onQuickAddTask={onQuickAddTask}
        onQuickStartSprint={onLogSubject}
      />

      <FlashcardsPanel
        subjects={settings.subjects}
        flashcards={flashcards || []}
        onAddFlashcard={onAddFlashcard}
        onReviewFlashcard={onReviewFlashcard}
        onDeleteFlashcard={onDeleteFlashcard}
      />

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Recovery Mode</h2>
              <p className="card-subtitle">
                Practical, healthy schedule adjustment when behind your weekly target
              </p>
            </div>
            <span className={`badge ${recoveryPlan.needsRecovery ? 'badge-warning' : 'badge-success'}`}>
              {recoveryPlan.needsRecovery ? 'Catch-up suggested' : 'On track'}
            </span>
          </div>

          {!recoveryPlan.needsRecovery ? (
            <div className="banner success">
              <div className="banner-main">
                <CheckCircle2 size={18} />
                <span>
                  You have met your {settings.weeklyGoalHours}h weekly study target. Focus on light spaced revision!
                </span>
              </div>
            </div>
          ) : (
            <div className="stack" style={{ gap: 12 }}>
              <div className="banner warning">
                <div className="banner-main">
                  <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                  <div>
                    <strong>{formatDuration(recoveryPlan.remainingMinutes)}</strong> remaining this week.
                    Study <strong>{formatDuration(recoveryPlan.dailyMinutesNeeded)}/day</strong> across{' '}
                    <strong>{recoveryPlan.suggestedDays} days</strong> to catch up sustainably.
                    {!recoveryPlan.isHealthyPace &&
                      ` (Notice: exceeding ${recoveryPlan.healthyDailyCap}m/day — consider lowering your weekly target in Settings rather than cramming.)`}
                  </div>
                </div>
              </div>

              <div className="stack" style={{ gap: 8 }}>
                {recoveryPlan.recommendations.map((rec) => (
                  <div key={rec.subject} className="session-item" style={{ padding: '8px 0' }}>
                    <div>
                      <strong>{rec.subject}</strong>
                      <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{rec.reason}</div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="badge badge-accent">{rec.suggestedMinutesPerBlock}m block</span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onLogSubject(rec.subject)}
                      >
                        Study
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">What-If Schedule Simulator</h2>
              <p className="card-subtitle">
                Test hypothetical daily habits against your actual 7-day data
              </p>
            </div>
            <span className="kpi-icon accent">
              <Sliders size={16} />
            </span>
          </div>

          <div className="form-grid" style={{ marginBottom: 14 }}>
            <div className="field">
              <label className="field-label" htmlFor="sim-subject">
                Subject
              </label>
              <select
                id="sim-subject"
                className="select"
                value={simSubject}
                onChange={(e) => setSimSubject(e.target.value)}
              >
                {settings.subjects.map((subj) => (
                  <option key={subj} value={subj}>
                    {subj}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="sim-days">
                Days per week ({simDays}d)
              </label>
              <input
                id="sim-days"
                aria-label="Days per week"
                type="range"
                min={1}
                max={7}
                value={simDays}
                onChange={(e) => setSimDays(Number(e.target.value))}
              />
            </div>

            <div className="field full">
              <label className="field-label" htmlFor="sim-minutes">
                Minutes per session ({simMinutes} min/day)
              </label>
              <input
                id="sim-minutes"
                aria-label="Minutes per session"
                type="range"
                min={15}
                max={120}
                step={5}
                value={simMinutes}
                onChange={(e) => setSimMinutes(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="banner info" style={{ marginBottom: 14 }}>
            <div>
              <strong>
                &ldquo;What if I study {simSubject} for {simMinutes}m across {simDays} days?&rdquo;
              </strong>
              <div style={{ marginTop: 4, fontSize: 13 }}>
                Projected total: <strong>{formatDuration(simulation.projectedTotalMinutes)}</strong> (
                {simulation.projectedProgressPercent}% of {settings.weeklyGoalHours}h goal,{' '}
                {simulation.willMeetGoal
                  ? 'reaches goal'
                  : `${formatDuration(simulation.projectedRemainingMinutes)} remaining`}
                ).
              </div>
            </div>
          </div>

          {simulation.subjectChart.length > 0 && (
            <div style={{ width: '100%', height: 190 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={simulation.subjectChart} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="subject" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} unit="m" />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="currentMinutes" name="Current (7d)" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="projectedMinutes" name="Projected" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Weakness Radar & Revision Queue</h2>
            <p className="card-subtitle">
              Ranked from actual recorded confidence ratings and days since last study
            </p>
          </div>
        </div>

        {revisionPriorities.length === 0 ? (
          <EmptyState
            icon={Compass}
            title="No subjects analyzed yet"
            description="Record study sessions with 1–5 confidence ratings to activate the Weakness Radar."
            action={
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onNavigate('sessions')}
              >
                Log First Session
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Status</th>
                  <th>Avg Confidence</th>
                  <th>Last Studied</th>
                  <th>Total Time</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {revisionPriorities.map((item) => (
                  <tr key={item.subject}>
                    <td>
                      <strong>{item.subject}</strong>
                    </td>
                    <td>
                      <span className={`badge ${getUrgencyBadgeClass(item.urgency)}`}>
                        {item.urgency}
                      </span>
                    </td>
                    <td>
                      {item.averageConfidence !== null
                        ? `${item.averageConfidence.toFixed(1)} / 5`
                        : '—'}
                    </td>
                    <td>
                      {formatDisplayDate(item.lastStudiedDate)} ·{' '}
                      {item.daysSinceLastStudied === 0
                        ? 'Today'
                        : `${item.daysSinceLastStudied}d ago`}
                    </td>
                    <td>{formatDuration(item.totalMinutes)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onLogSubject(item.subject)}
                      >
                        Revise now
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {unstudiedSubjects.length > 0 && (
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Subjects Without Recorded History</h2>
              <p className="card-subtitle">Start a session in any unstudied subject</p>
            </div>
          </div>
          <div className="subject-list">
            {unstudiedSubjects.map((item) => (
              <button
                key={item.subject}
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onLogSubject(item.subject)}
              >
                + Start {item.subject}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
