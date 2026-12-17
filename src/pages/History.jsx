import { useMemo, useState } from 'react';
import { History as HistoryIcon, Pencil, PlusCircle, RotateCcw, Search, Trash2 } from 'lucide-react';
import { ConfidenceBadge } from '../components/common/ConfidenceBadge';
import { EmptyState } from '../components/common/EmptyState';
import { formatDuration } from '../services/calculations';
import { addDaysISO, formatDisplayDate, getTodayISO } from '../utils/dates';

export function History({
  sessions,
  subjects,
  onEditSession,
  onRequestDelete,
  onNavigate,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const availableSubjects = useMemo(() => {
    const set = new Set(subjects);
    sessions.forEach((s) => set.add(s.subject));
    return Array.from(set);
  }, [subjects, sessions]);

  const filteredSessions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return sessions.filter((session) => {
      if (subjectFilter !== 'ALL' && session.subject !== subjectFilter) {
        return false;
      }
      if (dateFrom && session.date < dateFrom) {
        return false;
      }
      if (dateTo && session.date > dateTo) {
        return false;
      }
      if (query) {
        const matchSubject = session.subject.toLowerCase().includes(query);
        const matchTopic = session.topic.toLowerCase().includes(query);
        if (!matchSubject && !matchTopic) {
          return false;
        }
      }
      return true;
    });
  }, [sessions, subjectFilter, dateFrom, dateTo, searchQuery]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    subjectFilter !== 'ALL' ||
    dateFrom !== '' ||
    dateTo !== '';

  const filteredMinutes = filteredSessions.reduce((sum, s) => sum + s.minutes, 0);

  const clearFilters = () => {
    setSearchQuery('');
    setSubjectFilter('ALL');
    setDateFrom('');
    setDateTo('');
  };

  const applyLast7DaysFilter = () => {
    const today = getTodayISO();
    setDateFrom(addDaysISO(today, -6));
    setDateTo(today);
  };

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Records</div>
          <h1 className="page-title">Study History</h1>
          <p className="page-description">
            Search, filter, edit, or delete any saved study session. Newest records appear first.
          </p>
        </div>
        <div className="header-actions">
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

      <div className="card">
        <div className="filter-bar">
          <div className="field">
            <label className="field-label" htmlFor="history-search">
              Search subject or topic
            </label>
            <div style={{ position: 'relative' }}>
              <Search
                size={15}
                style={{
                  position: 'absolute',
                  left: 11,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                  pointerEvents: 'none',
                }}
              />
              <input
                id="history-search"
                type="search"
                className="input"
                style={{ paddingLeft: 34 }}
                placeholder="e.g., Algebra, Carbon, Science..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="history-subject-filter">
              Subject
            </label>
            <select
              id="history-subject-filter"
              className="select"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
            >
              <option value="ALL">All subjects</option>
              {availableSubjects.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="history-date-from">
              From date
            </label>
            <input
              id="history-date-from"
              type="date"
              className="input"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="history-date-to">
              To date
            </label>
            <input
              id="history-date-to"
              type="date"
              className="input"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={applyLast7DaysFilter}
            >
              Last 7 days
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={!hasActiveFilters}
              onClick={clearFilters}
            >
              <RotateCcw size={14} />
              Clear filters
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              Showing {filteredSessions.length} of {sessions.length}{' '}
              {sessions.length === 1 ? 'session' : 'sessions'}
            </h2>
            <p className="card-subtitle">
              Total in current view: {formatDuration(filteredMinutes)}
            </p>
          </div>
        </div>

        {sessions.length === 0 ? (
          <EmptyState
            icon={HistoryIcon}
            title="No saved study sessions"
            description="Add your first session in Study Logger to build your persistent study history."
            action={
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onNavigate('logger')}
              >
                Log Study Session
              </button>
            }
          />
        ) : filteredSessions.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No matching sessions"
            description="Try adjusting your search query, subject filter, or date range."
            action={
              <button type="button" className="btn btn-secondary" onClick={clearFilters}>
                Clear filters
              </button>
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Subject</th>
                    <th>Topic</th>
                    <th>Duration</th>
                    <th>Confidence</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSessions.map((session) => (
                    <tr key={session.id}>
                      <td style={{ whiteSpace: 'nowrap' }}>{formatDisplayDate(session.date)}</td>
                      <td>
                        <strong>{session.subject}</strong>
                      </td>
                      <td>{session.topic}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>{formatDuration(session.minutes)}</td>
                      <td>
                        <ConfidenceBadge confidence={session.confidence} />
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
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
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="session-cards-mobile">
              {filteredSessions.map((session) => (
                <div key={session.id} className="session-card-mobile">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <strong>{session.subject}</strong>
                    <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                      {formatDisplayDate(session.date)}
                    </span>
                  </div>
                  <div style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
                    {session.topic}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <span className="badge badge-neutral">{formatDuration(session.minutes)}</span>
                      <ConfidenceBadge confidence={session.confidence} />
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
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
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
