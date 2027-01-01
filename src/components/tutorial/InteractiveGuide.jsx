import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  PlayCircle,
  Sparkles,
  X,
} from 'lucide-react';

const TOUR_STEPS = [
  {
    page: 'overview',
    title: '1. Overview Command Centre',
    body: 'See your rolling 7-day study hours, remaining weekly target, real-account rank, weakest subject, smart alerts, and Personalised AI Bots all in one place.',
    buttonsExplained: [
      'Log Study Session: Jumps straight to the session form to record what you studied.',
      'Personalize Profile / Onboarding: Sets your school, academic track, and exam target.',
    ],
  },
  {
    page: 'sessions',
    title: '2. Study Sessions, Focus Shield & App Blocker',
    body: 'Log study sessions with date, subject, topic, minutes, and 1–5 confidence. Activate Focus Shield to block distracting apps and use the built-in stopwatch & Focus Studio soundscapes.',
    buttonsExplained: [
      'Activate Focus Shield: Locks selected distracting apps and tracks tab-switch integrity.',
      'Start / Pause / Use X min: Runs a live stopwatch and fills minutes into your session form.',
      'Last 7 days / Clear filters: Filters your history to the IAIB rolling 7-day window or resets filters.',
    ],
  },
  {
    page: 'diary',
    title: '3. Personal Diary & Kanban Task Manager',
    body: 'Manage daily study tasks with priorities, due dates, List/Kanban views, and write personal diary reflections with mood tags that your AI Bots read for context.',
    buttonsExplained: [
      'Add Task / Save Diary Entry: Saves directly to your private account storage.',
      'Kanban Board / List View: Switches between 3-column To Do / Doing / Done and list view.',
    ],
  },
  {
    page: 'learning',
    title: '4. My Learning, AI Bots & SM-2 Flashcards',
    body: 'Switch between Planner, Concept Tutor, Exam Strategist, and Diary & Habit Bots, review SM-2 flashcards, and run Recovery Mode or the What-If Simulator.',
    buttonsExplained: [
      'Generate 3-Day AI Plan: Processes your real sessions, tasks, and confidence into a concrete plan.',
      'What-If Sliders: Simulates how extra daily minutes change your weekly goal completion.',
    ],
  },
  {
    page: 'hub',
    title: '5. Rescue & Doubts (Backlog Triage & Hinglish Tutor)',
    body: 'Convert pending chapters into bite-sized daily rescue missions, upload photos to the 24/7 Hinglish Doubt Tutor (auto-compressed for fast AI replies), and log takeaways in your Mistake Notebook.',
    buttonsExplained: [
      'Add Backlog Chapter: Auto-schedules rescue slices by exam urgency and difficulty.',
      'Upload Photo / Hint 1–3: Gets step-by-step Hinglish or English mentor hints without spoiling the answer.',
    ],
  },
  {
    page: 'toolkit',
    title: '6. Study Toolkit (Class-Wise Formulas, Calc & Periodic Table)',
    body: 'Switch seamlessly between our Scientific Calculator, Gemini Neon-curated Class-wise Formula Sheets (Class 6–8, Class 9–10 Boards, Class 11–12 Boards, JEE/NEET) with Key Laws & Constants, and the complete 118-element Periodic Table.',
    buttonsExplained: [
      'Class-wise Packs / By Subject: Toggle between exam-tier formula sheets and subject-grouped references.',
      '+ Flashcard: Turn any formula, law, or element into an SM-2 flashcard in 1 tap.',
      'Tabs: Switch between Scientific Calculator, Formula Sheets, and Periodic Table.',
    ],
  },
  {
    page: 'overview',
    title: '7. Proof-of-Study Lock & Cloud Sync',
    body: 'Complete a timed sprint in TodayPlanCard and pass a quick AI Proof-of-Study quiz to lock in XP. Sign in with Firebase Auth to sync sessions, backlog, mistakes, and flashcards across devices.',
    buttonsExplained: [
      'Start Sprint: Launches the timer and Android Focus Shield if installed.',
      'Settings → Backup / Cloud Sync: Export or import JSON backups anytime.',
    ],
  },
  {
    page: 'leaderboards',
    title: '8. Real-User Leaderboards & Leagues',
    body: 'Compete fairly using daily-capped XP across Bronze → Master leagues. Rankings reflect real registered accounts on this platform — zero fictional bots.',
    buttonsExplained: [
      'Weekly XP / All-Time XP: Switches between 7-day sprint standings and cumulative league XP.',
      'Explain Buttons (?): Step through every button on screen one by one or tap/hover any button!',
    ],
  },
];

function inferButtonExplanation(el) {
  const explicit = el.getAttribute('data-explain');
  if (explicit) return explicit;
  const label = (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ');
  if (!label) return 'Interactive control.';

  const lower = label.toLowerCase();
  if (lower.includes('overview')) return 'Navigates to the main Overview Command Centre.';
  if (lower.includes('my learning')) return 'Opens AI Bots, SM-2 Flashcards, Recovery Mode, and the What-If Simulator.';
  if (lower.includes('study sessions')) return 'Opens the Study Session Logger, Focus Shield App Blocker, Focus Timer, and History.';
  if (lower.includes('diary')) return 'Opens your Personal Study Diary and List/Kanban Task Manager.';
  if (lower.includes('analytics')) return 'Shows 7d/14d charts, 12-week Focus Heatmap, Learning DNA, and streaks.';
  if (lower.includes('plan your future') || lower.includes('future')) return 'Opens Career Guidance, AI Student Insights, Forecasts, and 12-month roadmaps.';
  if (lower.includes('competition')) return 'Displays Ranked Leagues, School Teams, and Fair XP Scoring rules.';
  if (lower.includes('leaderboard')) return 'Shows real-account Weekly & All-Time rankings and podium.';
  if (lower.includes('challenge')) return 'Tracks rolling 7-day challenges computed from your real sessions.';
  if (lower.includes('achievement')) return 'Displays unlockable study badges and bonus XP milestones.';
  if (lower.includes('settings')) return 'Manage your profile, weekly study target, custom subjects, and JSON backup.';
  if (lower.includes('save study session')) return 'Validates your entry, awards 20 XP (max 4/day), and updates all charts.';
  if (lower.includes('activate focus shield')) return 'Starts Focus Shield to block distracting apps and detect tab switches.';
  if (lower.includes('install mobile app') || lower.includes('download apk')) return 'Installs StudySprint on Android or downloads the Focus Shield APK.';
  if (lower.includes('kanban')) return 'Toggles between List View and 3-column Kanban Board (To Do / Doing / Done).';
  if (lower.includes('quick jump')) return 'Opens the ⌘K / Ctrl+K Command Palette to jump anywhere fast.';
  if (lower.includes('sign out')) return 'Logs out of your current account and returns to the Login Gate.';
  if (lower.includes('edit')) return 'Opens the Edit Modal to modify this session and recalculate stats.';
  if (lower.includes('delete')) return 'Prompts for confirmation before permanently removing this record.';
  if (lower.includes('generate 3-day')) return 'Runs your selected AI Bot to build a personalized 3-day study plan.';
  if (lower.includes('diagnose')) return 'Analyzes your logged sessions, confidence, and diary to spot risks.';
  return `Button "${label}" — triggers this action inside your current StudySprint workspace.`;
}

function getVisibleExplainTargets() {
  return Array.from(document.querySelectorAll('main button, main a, .sidebar button')).filter((el) => {
    if (el.closest('.explain-dock') || el.closest('.modal-backdrop')) return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && !el.disabled;
  });
}

export function InteractiveGuide({
  isOpen,
  explainMode,
  onToggleExplainMode,
  onNavigate,
  onClose,
}) {
  const [stepIndex, setStepIndex] = useState(0);
  const [showVideo, setShowVideo] = useState(false);
  const [hoveredExplanation, setHoveredExplanation] = useState(
    'Hover, tap, or use Next → to step through every button on this screen.'
  );
  const [targetIdx, setTargetIdx] = useState(-1);
  const [targetCount, setTargetCount] = useState(0);

  useEffect(() => {
    if (!explainMode) {
      document.querySelectorAll('[data-explain-highlight="true"]').forEach((el) => {
        el.removeAttribute('data-explain-highlight');
      });
      setTargetIdx(-1);
      return undefined;
    }

    const targets = getVisibleExplainTargets();
    setTargetCount(targets.length);

    const highlightEl = (el) => {
      document.querySelectorAll('[data-explain-highlight="true"]').forEach((prev) => {
        prev.removeAttribute('data-explain-highlight');
      });
      if (el) {
        el.setAttribute('data-explain-highlight', 'true');
        setHoveredExplanation(inferButtonExplanation(el));
      }
    };

    const handleOver = (e) => {
      const btn = e.target?.closest?.('button, a');
      if (!btn || btn.closest('.explain-dock') || btn.closest('.modal-backdrop')) return;
      highlightEl(btn);
    };

    // Capture-phase click handler so tapping any button in Explain Mode explains it instead of navigating away
    const handleClickCapture = (e) => {
      const btn = e.target?.closest?.('button, a');
      if (!btn || btn.closest('.explain-dock') || btn.closest('.modal-backdrop')) return;
      e.preventDefault();
      e.stopPropagation();
      highlightEl(btn);
    };

    document.addEventListener('mouseover', handleOver);
    document.addEventListener('focusin', handleOver);
    document.addEventListener('click', handleClickCapture, true);
    return () => {
      document.removeEventListener('mouseover', handleOver);
      document.removeEventListener('focusin', handleOver);
      document.removeEventListener('click', handleClickCapture, true);
      document.querySelectorAll('[data-explain-highlight="true"]').forEach((el) => {
        el.removeAttribute('data-explain-highlight');
      });
    };
  }, [explainMode]);

  const stepButtonTarget = (delta) => {
    const targets = getVisibleExplainTargets();
    setTargetCount(targets.length);
    if (!targets.length) return;
    const nextIdx =
      targetIdx < 0
        ? 0
        : (targetIdx + delta + targets.length) % targets.length;
    setTargetIdx(nextIdx);
    const el = targets[nextIdx];
    document.querySelectorAll('[data-explain-highlight="true"]').forEach((prev) => {
      prev.removeAttribute('data-explain-highlight');
    });
    el.setAttribute('data-explain-highlight', 'true');
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHoveredExplanation(
      `[${nextIdx + 1}/${targets.length}] ${inferButtonExplanation(el)}`
    );
  };

  const step = TOUR_STEPS[stepIndex];

  const goToStep = (idx) => {
    setStepIndex(idx);
    onNavigate(TOUR_STEPS[idx].page);
  };

  return (
    <>
      {explainMode && (
        <div className="explain-dock" role="status" aria-live="polite">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1 }}>
            <HelpCircle size={17} color="#60a5fa" style={{ flexShrink: 0 }} />
            <span style={{ fontSize: 13, color: '#f8fafc' }}>
              <strong>Button Explainer:</strong> {hoveredExplanation}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => stepButtonTarget(-1)}
              aria-label="Previous button"
            >
              <ChevronLeft size={14} />
              Prev
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => stepButtonTarget(1)}
              aria-label="Next button"
            >
              Next{targetCount ? ` (${targetIdx >= 0 ? targetIdx + 1 : 0}/${targetCount})` : ''}
              <ChevronRight size={14} />
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onToggleExplainMode}
            >
              Exit Explain Mode
            </button>
          </div>
        </div>
      )}

      {isOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="guide-modal-title"
        >
          <div className="modal-panel" style={{ maxWidth: 640 }}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="kpi-icon accent">
                  <Sparkles size={16} />
                </span>
                <div>
                  <h2 id="guide-modal-title" className="card-title">
                    StudySprint Interactive Tutorial &amp; Video Guide
                  </h2>
                  <p className="card-subtitle">
                    Step {stepIndex + 1} of {TOUR_STEPS.length} · Learn every section and button
                  </p>
                </div>
              </div>
              <button type="button" className="icon-btn" aria-label="Close tutorial" onClick={onClose}>
                <X size={16} />
              </button>
            </div>

            <div className="tabs-bar" style={{ marginBottom: 14 }}>
              <button
                type="button"
                className={`tab-btn ${!showVideo ? 'active' : ''}`}
                onClick={() => setShowVideo(false)}
              >
                Interactive Walkthrough
              </button>
              <button
                type="button"
                className={`tab-btn ${showVideo ? 'active' : ''}`}
                onClick={() => setShowVideo(true)}
              >
                <PlayCircle size={14} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
                How-To-Use Video
              </button>
            </div>

            {showVideo ? (
              <div>
                <video
                  controls
                  playsInline
                  style={{ width: '100%', borderRadius: 10, background: '#0b1630' }}
                  src="./studysprint-tutorial.mp4"
                >
                  Your browser does not support embedded video.
                </video>
                <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 8 }}>
                  Video walkthrough covering login, onboarding, logging sessions, diary &amp; tasks,
                  AI Bots, and real-user leaderboards.
                </p>
              </div>
            ) : (
              <div className="stack" style={{ gap: 12 }}>
                <div
                  style={{
                    padding: 14,
                    borderRadius: 10,
                    background: 'var(--bg-subtle)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>{step.title}</h3>
                  <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 10 }}>
                    {step.body}
                  </p>
                  <strong style={{ fontSize: 12.5 }}>Key Buttons Explained:</strong>
                  <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 13, color: 'var(--text-secondary)' }}>
                    {step.buttonsExplained.map((item) => (
                      <li key={item} style={{ marginBottom: 4 }}>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${explainMode ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => {
                      onToggleExplainMode();
                      onClose();
                    }}
                  >
                    <HelpCircle size={15} />
                    {explainMode ? 'Turn Off Button Explainer' : 'Activate Hover Button Explainer'}
                  </button>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={stepIndex === 0}
                      onClick={() => goToStep(stepIndex - 1)}
                    >
                      <ChevronLeft size={15} />
                      Back
                    </button>
                    {stepIndex < TOUR_STEPS.length - 1 ? (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => goToStep(stepIndex + 1)}
                      >
                        Next
                        <ChevronRight size={15} />
                      </button>
                    ) : (
                      <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>
                        Finish Tour
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
