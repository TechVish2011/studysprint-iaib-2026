import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Layers,
  Lock,
  Pause,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Square,
} from 'lucide-react';
import { generateProofQuiz } from '../../services/proofQuiz';
import { getTodayISO } from '../../utils/dates';

function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function TodayPlanCard({
  todayPlan,
  academicTrack = 'High School',
  onStartFlashcards,
  onAutoLogSession,
  onAutoCreateFlashcard,
  onLogBacklogProgress,
  onOpenOnboarding,
}) {
  const [activeBlock, setActiveBlock] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [running, setRunning] = useState(false);
  const [proofLockEnabled, setProofLockEnabled] = useState(true);

  // Proof-of-Study quiz state
  const [stage, setStage] = useState('idle'); // 'idle' | 'running' | 'quiz_loading' | 'quiz' | 'confidence'
  const [quizData, setQuizData] = useState(null);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState([]);
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    if (!running || !activeBlock || stage !== 'running') return undefined;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, activeBlock, stage]);

  const triggerCompletionFlow = async (block) => {
    setRunning(false);
    if (!proofLockEnabled) {
      setStage('confidence');
      return;
    }
    setStage('quiz_loading');
    const result = await generateProofQuiz({
      subject: block.subject,
      topic: block.topic,
      academicTrack,
    });
    setQuizData(result);
    setQuizIndex(0);
    setQuizAnswers([]);
    setStage('quiz');
  };

  useEffect(() => {
    if (stage === 'running' && activeBlock && secondsLeft === 0 && !running) {
      triggerCompletionFlow(activeBlock);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, running, stage, activeBlock]);

  const startBlock = (block) => {
    if (block.actionTarget === 'learning') {
      onStartFlashcards?.();
      return;
    }
    setSavedNotice('');
    setQuizData(null);
    setQuizAnswers([]);
    setQuizIndex(0);
    setActiveBlock(block);
    setSecondsLeft(block.minutes * 60);
    setRunning(true);
    setStage('running');
    try {
      window.StudySprintAndroid?.startFocusShield(
        JSON.stringify(['com.instagram.android', 'com.zhiliaoapp.musically', 'com.google.android.youtube']),
        block.minutes
      );
    } catch {
      // Standard browser
    }
  };

  const handleCancel = () => {
    setRunning(false);
    setActiveBlock(null);
    setStage('idle');
    setQuizData(null);
    try {
      window.StudySprintAndroid?.stopFocusShield?.();
    } catch {
      // Standard browser
    }
  };

  const finalizeSession = (confidence, extraSummary = '') => {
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
    if (activeBlock.backlogChapterId && onLogBacklogProgress) {
      onLogBacklogProgress(activeBlock.backlogChapterId, elapsedMinutes);
    }
    setSavedNotice(
      `Logged ${elapsedMinutes}m in ${activeBlock.subject} (confidence ${confidence}/5).${extraSummary}`
    );
    setActiveBlock(null);
    setStage('idle');
    setRunning(false);
    setQuizData(null);
  };

  const handleQuizPick = (optionIdx) => {
    if (!quizData?.questions) return;
    const currentQ = quizData.questions[quizIndex];
    const isCorrect = optionIdx === currentQ.answerIndex;
    const nextAnswers = [...quizAnswers, { question: currentQ, chosen: optionIdx, isCorrect }];
    setQuizAnswers(nextAnswers);

    if (quizIndex + 1 < quizData.questions.length) {
      setQuizIndex(quizIndex + 1);
      return;
    }

    // Completed Proof-of-Study quiz!
    const correctCount = nextAnswers.filter((a) => a.isCorrect).length;
    const totalCount = nextAnswers.length;
    const wrongItems = nextAnswers.filter((a) => !a.isCorrect);

    // Auto-create SM-2 flashcards for every missed question
    let createdCards = 0;
    if (onAutoCreateFlashcard && wrongItems.length > 0 && activeBlock) {
      wrongItems.forEach((item) => {
        const correctText = item.question.options[item.question.answerIndex];
        onAutoCreateFlashcard({
          subject: activeBlock.subject,
          front: item.question.question,
          back: `${correctText} — ${item.question.explanation || ''}`.trim(),
        });
        createdCards += 1;
      });
    }

    const derivedConfidence =
      correctCount === totalCount ? 5 : correctCount >= Math.ceil(totalCount * 0.66) ? 4 : correctCount >= 1 ? 3 : 2;

    const cardMsg =
      createdCards > 0
        ? ` Auto-created ${createdCards} SM-2 ${createdCards === 1 ? 'flashcard' : 'flashcards'} from missed questions.`
        : ' Proof-of-Study verified (100%)!';

    finalizeSession(derivedConfidence, cardMsg);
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
        <div className="header-actions">
          <button
            type="button"
            className={`preset-chip ${proofLockEnabled ? 'active' : ''}`}
            onClick={() => setProofLockEnabled((v) => !v)}
            title="Require a 60-second 3-question recall quiz before completing a sprint"
          >
            {proofLockEnabled ? <ShieldCheck size={13} /> : <Lock size={13} />}
            Proof-of-Study: {proofLockEnabled ? 'ON' : 'OFF'}
          </button>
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
                {stage === 'quiz' ? 'Proof-of-Study Lock' : 'Active Sprint'} · {activeBlock.subject}
              </span>
              <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--text-primary)' }}>
                {activeBlock.topic}
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
                {activeBlock.reason}
              </div>
            </div>

            {stage === 'running' && (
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

          {stage === 'quiz_loading' && (
            <div style={{ marginTop: 14, fontSize: 13.5, color: 'var(--text-secondary)' }}>
              Generating your 60-second Proof-of-Study micro-quiz...
            </div>
          )}

          {stage === 'quiz' && quizData?.questions?.[quizIndex] && (
            <div style={{ marginTop: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--accent)' }}>
                  Question {quizIndex + 1} of {quizData.questions.length} (missed answers auto-create flashcards)
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setStage('confidence')}
                >
                  Skip Quiz
                </button>
              </div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 10 }}>
                {quizData.questions[quizIndex].question}
              </div>
              <div className="stack" style={{ gap: 8 }}>
                {quizData.questions[quizIndex].options.map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    className="btn btn-secondary"
                    style={{ justifyContent: 'flex-start', textAlign: 'left', padding: '10px 12px' }}
                    onClick={() => handleQuizPick(idx)}
                  >
                    <strong>{String.fromCharCode(65 + idx)}.</strong> {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {stage === 'confidence' && (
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
                    onClick={() => finalizeSession(score)}
                  >
                    {score}/5
                  </button>
                ))}
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleCancel}>
                  Discard
                </button>
              </div>
            </div>
          )}

          {stage === 'running' && (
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
                onClick={() => triggerCompletionFlow(activeBlock)}
              >
                {proofLockEnabled ? <ShieldCheck size={14} /> : <CheckCircle2 size={14} />}
                {proofLockEnabled ? 'Finish & Prove It' : 'Finish & Auto-Log'}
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
                  <span className="badge badge-accent">
                    {block.type === 'backlog' ? 'Backlog Rescue' : `Step ${idx + 1}`}
                  </span>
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
