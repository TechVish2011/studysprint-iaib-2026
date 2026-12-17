import { useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, Timer, Clock } from 'lucide-react';
import { ConfidenceBadge } from '../components/common/ConfidenceBadge';
import { SessionForm } from '../components/forms/SessionForm';
import { formatDuration } from '../services/calculations';
import { formatDisplayDate } from '../utils/dates';

function formatTimer(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function StudyLogger({
  subjects,
  sessions,
  prefillSubject,
  onAddSession,
  onNavigate,
}) {
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [appliedMinutes, setAppliedMinutes] = useState('');

  useEffect(() => {
    if (!timerRunning) return undefined;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning]);

  const elapsedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
  const recentThree = sessions.slice(0, 4);

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Log Session</div>
          <h1 className="page-title">Study Logger</h1>
          <p className="page-description">
            Record what you studied, how long it took, and your confidence rating.
          </p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onNavigate('history')}
          >
            View History ({sessions.length})
          </button>
        </div>
      </div>

      <div className="grid-main-side">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">New Study Entry</h2>
              <p className="card-subtitle">
                Saved directly to your browser — no account required.
              </p>
            </div>
          </div>
          <SessionForm
            subjects={subjects}
            existingSessions={sessions}
            prefillSubject={prefillSubject}
            prefillMinutes={appliedMinutes}
            onSubmit={onAddSession}
            submitLabel="Save Study Session"
          />
        </div>

        <div className="stack">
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
                fontSize: 34,
                fontWeight: 700,
                letterSpacing: '0.02em',
                marginBottom: 14,
              }}
            >
              {formatTimer(elapsedSeconds)}
            </div>

            <div className="header-actions">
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
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Latest Logged</h2>
                <p className="card-subtitle">Most recent entries</p>
              </div>
              <Clock size={16} color="var(--text-muted)" />
            </div>

            {recentThree.length === 0 ? (
              <p style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
                Your logged sessions will appear here immediately after saving.
              </p>
            ) : (
              <div>
                {recentThree.map((item) => (
                  <div key={item.id} className="session-item">
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>{item.subject}</div>
                      <div
                        style={{
                          fontSize: 12.5,
                          color: 'var(--text-secondary)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {item.topic}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {formatDisplayDate(item.date)} · {formatDuration(item.minutes)}
                      </div>
                    </div>
                    <ConfidenceBadge confidence={item.confidence} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
