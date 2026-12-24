import { useEffect, useMemo, useState } from 'react';
import {
  History as HistoryIcon,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Search,
  Timer,
  Trash2,
  Volume2,
} from 'lucide-react';
import { startAmbientSound, stopAmbientSound } from '../services/ambientAudio';
import { ConfidenceBadge } from '../components/common/ConfidenceBadge';
import { EmptyState } from '../components/common/EmptyState';
import { FocusModePanel } from '../components/focus/FocusModePanel';
import { SessionForm } from '../components/forms/SessionForm';
import { formatDuration } from '../services/calculations';
import { addDaysISO, formatDisplayDate, getTodayISO } from '../utils/dates';

function formatTimer(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function StudySessions({
  subjects,
  sessions,
  prefillSubject,
  onAddSession,
  onAddSubject,
  onEditSession,
  onRequestDelete,
}) {
  // Focus timer & ambient audio state
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [appliedMinutes, setAppliedMinutes] = useState('');
  const [ambientMode, setAmbientMode] = useState('off');

  useEffect(() => {
    return () => stopAmbientSound();
  }, []);

  const handleAmbientChange = (mode) => {
    setAmbientMode(mode);
    if (mode === 'off') stopAmbientSound();
    else startAmbientSound(mode);
  };

  // History filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  useEffect(() => {
    if (!timerRunning) return undefined;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning]);

  const elapsedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));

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
          <div className="page-eyebrow">Log & History</div>
          <h1 className="page-title">Study Sessions</h1>
          <p className="page-description">
            Add validated study sessions, earn capped Sprint XP, and search, edit, or delete saved history.
          </p>
        </div>
      </div>

      <div className="grid-main-side">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Log New Study Session</h2>
              <p className="card-subtitle">
                Awards 20 XP per valid session (up to 4 rewarded sessions per day)
              </p>
            </div>
          </div>
          <SessionForm
            subjects={subjects}
            existingSessions={sessions}
            prefillSubject={prefillSubject}
            prefillMinutes={appliedMinutes}
            onSubmit={onAddSession}
          onAddSubject={onAddSubject}
            submitLabel="Save Study Session"
          />
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Focus Timer</h2>
              <p className="card-subtitle">Optional stopwatch that pre-fills minutes</p>
            </div>
            <span className="kpi-icon accent">
              <Timer size={16} />
            </span>
          </div>

          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 36,
              fontWeight: 700,
              letterSpacing: '0.02em',
              marginBottom: 14,
            }}
          >
            {formatTimer(elapsedSeconds)}
          </div>

          <div className="header-actions" style={{ marginBottom: 18 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setTimerRunning((prev) => !prev)}
            >
              {timerRunning ? <Pause size={15} /> : <Play size={15} />}
              {timerRunning ? 'Pause' : 'Start'}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setTimerRunning(false);
                setElapsedSeconds(0);
              }}
            >
              <RotateCcw size={15} />
              Reset
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={elapsedSeconds < 30}
              onClick={() => {
                setTimerRunning(false);
                setAppliedMinutes(String(elapsedMinutes));
              }}
            >
              Use {elapsedMinutes} min
            </button>
          </div>

          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 14, marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, marginBottom: 8 }}>
              <Volume2 size={15} color="var(--accent)" />
              Focus Studio Soundscape (Offline Web Audio)
            </div>
            <div className="preset-row">
              {[
                { id: 'off', label: 'Off' },
                { id: 'brown', label: 'Brown Noise' },
                { id: 'rain', label: 'Soft Rain' },
                { id: 'pulse', label: 'Focus Pulse' },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`preset-chip ${ambientMode === s.id ? 'active' : ''}`}
                  onClick={() => handleAmbientChange(s.id)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 14, fontSize: 13, color: 'var(--text-secondary)' }}>
            <strong>Validation & Fairness Rules</strong>
            <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
              <li>Impossible or future calendar dates are rejected.</li>
              <li>Duplicate identical sessions are prevented automatically.</li>
              <li>All dashboard charts, streaks, XP, and alerts update immediately on save, edit, or delete.</li>
            </ul>
          </div>
        </div>
      </div>

      <FocusModePanel
        subjectList={subjects}
        onSprintComplete={({ subject, minutes }) => {
          onAddSession({
            date: getTodayISO(),
            subject,
            topic: 'Focus Shield Locked Sprint',
            minutes,
            confidence: 4,
          });
        }}
      />

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Search & Filter History</h2>
            <p className="card-subtitle">Combine subject, date range, and topic search</p>
          </div>
        </div>

        <div className="filter-bar" style={{ marginBottom: 18 }}>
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

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12,
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <strong style={{ fontSize: 14 }}>
            Showing {filteredSessions.length} of {sessions.length}{' '}
            {sessions.length === 1 ? 'session' : 'sessions'}
          </strong>
          <span style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
            Total in current view: {formatDuration(filteredMinutes)}
          </span>
        </div>

        {sessions.length === 0 ? (
          <EmptyState
            icon={HistoryIcon}
            title="No saved study sessions"
            description="Use the form above to record your first study session."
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
