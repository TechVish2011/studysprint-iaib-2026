import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Compass,
  KeyRound,
  Lightbulb,
  Loader2,
  Send,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  askCareerMentor,
  CAREER_INTEREST_TAGS,
  computeCareerMatches,
  extractStudentInsights,
  getGeminiApiKey,
  hasEnvGeminiKey,
  setGeminiApiKey,
} from '../services/aiAdvisor';

const QUICK_QUESTIONS = [
  'Which career or stream fits my strengths best?',
  'What happens if my weakest subject stays low?',
  'Give me a realistic 12-month roadmap.',
  'How do I balance board/school prep with future skills?',
];

export function PlanYourFuture({
  settings,
  sessions,
  weeklyProgress,
  subjectBreakdown,
  weakestSubject,
  tasks,
  diaryEntries,
  onStartSprint,
}) {
  const [interests, setInterests] = useState(() => {
    try {
      return JSON.parse(window.localStorage.getItem('studysprint_career_interests') || '["Coding & AI"]');
    } catch {
      return ['Coding & AI'];
    }
  });
  const [goalNote, setGoalNote] = useState(() => window.localStorage.getItem('studysprint_career_goal') || '');
  const [apiKeyInput, setApiKeyInput] = useState(() => (hasEnvGeminiKey() ? '' : getGeminiApiKey()));
  const [keySavedMsg, setKeySavedMsg] = useState('');
  const [usingKey, setUsingKey] = useState(() => Boolean(getGeminiApiKey()));

  const [insights, setInsights] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);

  const [question, setQuestion] = useState('');
  const [mentorLoading, setMentorLoading] = useState(false);
  const [mentorReplies, setMentorReplies] = useState([]);

  const careerProfile = useMemo(() => ({ interests, goalNote }), [interests, goalNote]);

  const careerMatches = useMemo(
    () => computeCareerMatches({ subjectBreakdown, interests }),
    [subjectBreakdown, interests]
  );

  const toggleInterest = (tag) => {
    setInterests((prev) => {
      const next = prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag];
      window.localStorage.setItem('studysprint_career_interests', JSON.stringify(next));
      return next;
    });
  };

  const handleGoalChange = (val) => {
    setGoalNote(val);
    window.localStorage.setItem('studysprint_career_goal', val);
  };

  const handleSaveApiKey = (e) => {
    e.preventDefault();
    setGeminiApiKey(apiKeyInput);
    const active = Boolean(getGeminiApiKey());
    setUsingKey(active);
    setKeySavedMsg(
      active
        ? 'Gemini API key saved privately in this browser. Live AI insights enabled!'
        : 'API key cleared. Switched to transparent Local Analysis Mode.'
    );
    setTimeout(() => setKeySavedMsg(''), 3500);
  };

  const handleExtractInsights = async () => {
    setAnalyzing(true);
    try {
      const res = await extractStudentInsights({
        settings,
        sessions,
        weeklyProgress,
        subjectBreakdown,
        weakestSubject,
        tasks,
        diaryEntries,
        careerProfile,
      });
      setInsights(res);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAskMentor = async (customPrompt) => {
    const q = (customPrompt ?? question).trim();
    if (!q) return;
    setMentorLoading(true);
    setQuestion('');
    try {
      const res = await askCareerMentor({
        question: q,
        settings,
        weeklyProgress,
        subjectBreakdown,
        weakestSubject,
        tasks,
        diaryEntries,
        careerProfile,
      });
      setMentorReplies((prev) => [{ q, ...res }, ...prev].slice(0, 6));
    } finally {
      setMentorLoading(false);
    }
  };

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="page-header">
        <div>
          <span className="page-eyebrow">CAREER GUIDANCE &amp; AI INTELLIGENCE</span>
          <h1 className="page-title">Plan Your Future</h1>
          <p className="page-subtitle">
            Extract meaningful insights from your real study data, see what could happen next, and explore personalized career roadmaps.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={handleExtractInsights}
          disabled={analyzing}
        >
          {analyzing ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
          {analyzing ? 'Analyzing Profile...' : 'Extract Insights & Forecast'}
        </button>
      </div>

      {/* API Key + Student Interest Profile */}
      <div className="grid-2">
        <div className="card stack" style={{ gap: 12 }}>
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div>
              <h2 className="card-title">Your Interests &amp; Dream Direction</h2>
              <p className="card-subtitle">Used alongside your real subject confidence &amp; study hours</p>
            </div>
            <Compass size={18} color="var(--accent)" />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {CAREER_INTEREST_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                className={`pill-btn ${interests.includes(tag) ? 'active' : ''}`}
                onClick={() => toggleInterest(tag)}
              >
                {tag}
              </button>
            ))}
          </div>

          <div className="field">
            <label className="field-label" htmlFor="career-goal-input">
              Dream career, college, or question (optional)
            </label>
            <input
              id="career-goal-input"
              type="text"
              className="input"
              placeholder="e.g., Crack JEE / build AI startups / pursue medicine"
              value={goalNote}
              onChange={(e) => handleGoalChange(e.target.value)}
            />
          </div>
        </div>

        <div className="card stack" style={{ gap: 12 }}>
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div>
              <h2 className="card-title">AI Engine (Gemini API Key)</h2>
              <p className="card-subtitle">
                {usingKey
                  ? 'Live Gemini 2.5 Flash reasoning is ACTIVE for insights & career Q&A.'
                  : 'Currently using Local Analysis Mode. Add an optional Gemini API key for live AI reasoning.'}
              </p>
            </div>
            <KeyRound size={18} color={usingKey ? 'var(--green)' : 'var(--amber)'} />
          </div>

          {hasEnvGeminiKey() ? (
            <div className="banner info">
              <Sparkles size={15} />
              <span>Managed Gemini API key is configured on this deployment.</span>
            </div>
          ) : (
            <form onSubmit={handleSaveApiKey} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input
                type="password"
                className="input"
                style={{ flex: 1, minWidth: 180 }}
                placeholder="Paste your Gemini API key (stored locally only)"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
              />
              <button type="submit" className="btn btn-secondary btn-sm">
                Save Key
              </button>
            </form>
          )}
          {keySavedMsg && (
            <span style={{ fontSize: 12.5, color: 'var(--green)' }}>{keySavedMsg}</span>
          )}
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            Your key stays strictly in your own browser storage — it is never committed or sent to any third-party server.
          </span>
        </div>
      </div>

      {/* Extracted Insights & What Can Happen */}
      {insights && (
        <div className="card stack" style={{ gap: 14, borderColor: 'var(--accent)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <span className="badge">
                <Sparkles size={12} color="var(--accent)" />
                {insights.source === 'gemini' ? 'Live Gemini 2.5 Flash Analysis' : 'Local Student Intelligence Engine'}
              </span>
              <h2 className="card-title" style={{ marginTop: 8 }}>{insights.headline}</h2>
            </div>
          </div>

          {insights.apiNotice && (
            <div className="banner warning">{insights.apiNotice}</div>
          )}

          <div className="grid-2">
            <div style={{ padding: 14, borderRadius: 12, background: 'var(--bg-subtle)', border: '1px solid var(--border-subtle)' }}>
              <strong style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13.5, color: 'var(--green)' }}>
                <TrendingUp size={15} />
                What&apos;s Going Right (Strengths)
              </strong>
              <ul style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: 13.5, lineHeight: 1.55 }}>
                {insights.strengths.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div style={{ padding: 14, borderRadius: 12, background: 'var(--bg-subtle)', border: '1px solid var(--border-subtle)' }}>
              <strong style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13.5, color: 'var(--amber)' }}>
                <AlertTriangle size={15} />
                Blind Spots &amp; Risks
              </strong>
              <ul style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: 13.5, lineHeight: 1.55 }}>
                {insights.risks.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid-2">
            <div style={{ padding: 14, borderRadius: 12, background: 'rgba(239, 68, 68, 0.06)', border: '1px solid rgba(239, 68, 68, 0.25)' }}>
              <strong style={{ fontSize: 13 }}>What happens if you keep this exact pace (4–8 weeks)</strong>
              <p style={{ margin: '6px 0 0', fontSize: 13.5, lineHeight: 1.55 }}>{insights.ifYouContinue}</p>
            </div>
            <div style={{ padding: 14, borderRadius: 12, background: 'rgba(34, 197, 94, 0.06)', border: '1px solid rgba(34, 197, 94, 0.25)' }}>
              <strong style={{ fontSize: 13 }}>What happens if you adjust now (4–8 weeks)</strong>
              <p style={{ margin: '6px 0 0', fontSize: 13.5, lineHeight: 1.55 }}>{insights.ifYouAdjust}</p>
            </div>
          </div>

          <div>
            <strong style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13.5 }}>
              <Target size={15} color="var(--accent)" />
              Next 72-Hour Action Plan
            </strong>
            <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 13.5, lineHeight: 1.55 }}>
              {insights.nextActions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Ask AI Career Mentor */}
      <div className="card stack" style={{ gap: 12 }}>
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div>
            <h2 className="card-title">Ask AI Career &amp; Future Mentor</h2>
            <p className="card-subtitle">Get guidance on streams, exams, colleges, skills, and what to do next</p>
          </div>
          <Lightbulb size={18} color="var(--amber)" />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {QUICK_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              className="preset-chip"
              onClick={() => handleAskMentor(q)}
              disabled={mentorLoading}
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAskMentor();
          }}
          style={{ display: 'flex', gap: 8 }}
        >
          <input
            type="text"
            className="input"
            style={{ flex: 1 }}
            placeholder="Ask anything about your subjects, stream choice, or future career..."
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={mentorLoading || !question.trim()}>
            {mentorLoading ? <Loader2 size={15} /> : <Send size={15} />}
            Ask
          </button>
        </form>

        {mentorReplies.map((item, idx) => (
          <div
            key={`${item.q}-${idx}`}
            style={{
              padding: 14,
              borderRadius: 12,
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8 }}>
              <strong style={{ fontSize: 13.5 }}>{item.q}</strong>
              <span className="badge">{item.source === 'gemini' ? 'Gemini AI' : 'Local Guidance'}</span>
            </div>
            <p style={{ margin: 0, fontSize: 13.5, whiteSpace: 'pre-line', lineHeight: 1.6, color: 'var(--text-secondary)' }}>
              {item.answer}
            </p>
          </div>
        ))}
      </div>

      {/* Career Matches & 12-Month Roadmaps */}
      <div>
        <h2 className="card-title" style={{ marginBottom: 12 }}>Recommended Career Pathways &amp; 12-Month Roadmaps</h2>
        <div className="grid-2">
          {careerMatches.map((track) => (
            <div key={track.id} className="card stack" style={{ gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{track.title}</h3>
                  <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>{track.tagline}</p>
                </div>
                <span className="badge" style={{ color: 'var(--accent)', fontWeight: 800 }}>
                  {track.matchScore}% match
                </span>
              </div>

              <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                <strong>Key Exams:</strong> {track.exams}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {track.skills.map((skill) => (
                  <span key={skill} className="badge">{skill}</span>
                ))}
              </div>

              <ul style={{ margin: '4px 0 0', paddingLeft: 18, fontSize: 12.5, lineHeight: 1.5, color: 'var(--text-secondary)' }}>
                {track.roadmap.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>

              {onStartSprint && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ width: 'fit-content', marginTop: 4 }}
                  onClick={() => onStartSprint(track.title)}
                >
                  Start Focus Sprint for This Track
                  <ArrowUpRight size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
