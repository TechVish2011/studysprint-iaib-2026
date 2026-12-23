import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Layers,
  Pause,
  Play,
  SlidersHorizontal,
  Sparkles,
  Square,
} from 'lucide-react';
import { getTodayISO } from '../../utils/dates';

function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function TodayPlanCard({
  todayPlan,
  onStartFlashcards,
  onAutoLogSession,
  onOpenOnboarding,
}) {
  const [activeBlock, setActiveBlock] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [running, setRunning] = useState(false);
  const [confidenceStep, setConfidenceStep] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    if (!running || !activeBlock || confidenceStep) return undefined;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setConfidenceStep(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, activeBlock, confidenceStep]);

  const startBlock = (block) => {
    if (block.actionTarget === 'learning') {
      onStartFlashcards?.();
      return;
    }
    setSavedNotice('');
    setConfidenceStep(false);
    setActiveBlock(block);
    setSecondsLeft(block.minutes * 60);
    setRunning(true);
  };

  const handleFinishEarly = () => {
    setRunning(false);
    setConfidenceStep(true);
  };

  const handleCancel = () => {
    setRunning(false);
    setActiveBlock(null);
    setConfidenceStep(false);
  };

  const handleLogWithConfidence = (confidence) => {
    if (!activeBlock || !onAutoLogSession) return;
    const elapsedMinutes = Math.max(
      1,
      Math.round((activeBlock.minutes * 60 - secondsLeft) / 60) || activeBlock.minutes
    );
    onAutoLogSession({
      date: getTodayISO(),
      subject: activeBlock.subject,
      topic: activeBlock.topic,
      minutes: elapsedMinutes,
      confidence,
    });
    setSavedNotice(`Logged ${elapsedMinutes}m in ${activeBlock.subject} (confidence ${confidence}/5).`);
    setActiveBlock(null);
    setConfidenceStep(false);
    setRunning(false);
  };

  if (!todayPlan) return null;

  return (
    <div className="card" style={{ borderColor: 'var(--accent)', borderWidth: 1 }}>
      <div className="card-header">
        <div>
          <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={18} color="var(--accent)" />
            Today’s Personalized Plan
          </h2>
          <p className="card-subtitle">
            {todayPlan.goalLabel} · Best window: {todayPlan.timeWindowLabel} ·{' '}
            {todayPlan.todayMinutes}m / {todayPlan.targetDailyMinutes}m done today
          </p>
        </div>
        {onOpenOnboarding && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onOpenOnboarding}
          >
            <SlidersHorizontal size={14} />
            Tune Plan
          </button>
        )}
      </div>

      {savedNotice && (
        <div
          className="banner success"
          style={{ marginBottom: 12, padding: '10px 12px', fontSize: 13 }}
          role="status"
        >
          <div className="banner-main">
            <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
            <span>{savedNotice}</span>
          </div>
        </div>
      )}

      {activeBlock ? (
        <div
          style={{
            padding: '16px 18px',
            borderRadius: 12,
            background: 'var(--bg-subtle)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <span className="badge badge-accent" style={{ marginBottom: 6 }}>
                Active Sprint · {activeBlock.subject}
              </span>
              <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--text-primary)' }}>
                {activeBlock.topic}
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
                {activeBlock.reason}
              </div>
            </div>

            {!confidenceStep && (
              <div
                style={{
                  fontSize: 32,
                  fontWeight: 700,
                  fontVariantNumeric: 'tabular-nums',
                  color: 'var(--accent)',
                }}
              >
                {formatClock(secondsLeft)}
              </div>
            )}
          </div>

          {confidenceStep ? (
            <div style={{ marginTop: 14 }}>
              <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 8, color: 'var(--text-primary)' }}>
                How confident do you feel? Tap to auto-log this sprint:
              </div>
              <div className="preset-row" style={{ flexWrap: 'wrap', gap: 8 }}>
                {[1, 2, 3, 4, 5].map((score) => (
                  <button
                    key={score}
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => handleLogWithConfidence(score)}
                  >
                    {score}/5
                  </button>
                ))}
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleCancel}>
                  Discard
                </button>
              </div>
            </div>
          ) : (
            <div className="header-actions" style={{ marginTop: 14 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setRunning((r) => !r)}
              >
                {running ? <Pause size={14} /> : <Play size={14} />}
                {running ? 'Pause' : 'Resume'}
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleFinishEarly}
              >
                <CheckCircle2 size={14} />
                Finish &amp; Auto-Log
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleCancel}
              >
                <Square size={14} />
                Cancel
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="stack" style={{ gap: 10 }}>
          {todayPlan.blocks.map((block, idx) => (
            <div
              key={block.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
                padding: '12px 14px',
                borderRadius: 10,
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ minWidth: 200, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                  <span className="badge badge-accent">Step {idx + 1}</span>
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
                    {block.subject}
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={12} /> {block.minutes}m
                  </span>
                </div>
                <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>
                  {block.topic}
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
                  {block.reason}
                </div>
              </div>

              <button
                type="button"
                className={idx === 0 ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
                onClick={() => startBlock(block)}
              >
                {block.actionTarget === 'learning' ? <Layers size={14} /> : <Play size={14} />}
                {block.actionLabel}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
