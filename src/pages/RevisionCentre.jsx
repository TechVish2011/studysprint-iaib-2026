import { Flame, PlusCircle } from 'lucide-react';
import { SmartAlertsPanel } from '../components/alerts/SmartAlertsPanel';
import { EmptyState } from '../components/common/EmptyState';
import { formatDuration } from '../services/calculations';
import { formatDisplayDate } from '../utils/dates';

function getUrgencyBadgeClass(urgency) {
  if (urgency === 'High priority') return 'badge-danger';
  if (urgency === 'Needs review') return 'badge-warning';
  return 'badge-success';
}

export function RevisionCentre({
  alerts,
  revisionPriorities,
  subjectBreakdown,
  onLogSubject,
  onNavigate,
}) {
  const unstudiedSubjects = subjectBreakdown.filter(
    (item) => item.sessionCount === 0 && item.subject !== 'Other'
  );

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Focus & Review</div>
          <h1 className="page-title">Revision Centre</h1>
          <p className="page-description">
            Subjects prioritized by lowest confidence rating and days since your last session.
          </p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate('logger')}
          >
            <PlusCircle size={16} />
            Log Revision Session
          </button>
        </div>
      </div>

      <SmartAlertsPanel alerts={alerts} onAction={onLogSubject} />

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Revision Priority Queue</h2>
            <p className="card-subtitle">
              Ranked using recorded confidence ratings and elapsed days since last study
            </p>
          </div>
        </div>

        {revisionPriorities.length === 0 ? (
          <EmptyState
            icon={Flame}
            title="No subjects to prioritize yet"
            description="Log study sessions with confidence ratings to automatically rank which subjects need revision first."
            action={
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onNavigate('logger')}
              >
                Log First Session
              </button>
            }
          />
        ) : (
          <>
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
                          : `${item.daysSinceLastStudied} ${
                              item.daysSinceLastStudied === 1 ? 'day' : 'days'
                            } ago`}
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

            <div className="session-cards-mobile">
              {revisionPriorities.map((item) => (
                <div key={item.subject} className="session-card-mobile">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <strong>{item.subject}</strong>
                    <span className={`badge ${getUrgencyBadgeClass(item.urgency)}`}>
                      {item.urgency}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    Confidence:{' '}
                    {item.averageConfidence !== null
                      ? `${item.averageConfidence.toFixed(1)}/5`
                      : '—'}{' '}
                    · Last studied:{' '}
                    {item.daysSinceLastStudied === 0
                      ? 'Today'
                      : `${item.daysSinceLastStudied}d ago`}
                  </div>
                  <div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onLogSubject(item.subject)}
                    >
                      Revise now
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {unstudiedSubjects.length > 0 && (
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Subjects Without Recorded History</h2>
              <p className="card-subtitle">
                These configured subjects have 0 logged sessions so far.
              </p>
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
