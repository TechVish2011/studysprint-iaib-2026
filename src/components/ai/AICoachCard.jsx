import { useState } from 'react';
import { Bot, Send, Sparkles, Stethoscope } from 'lucide-react';
import { requestAICoach } from '../../services/aiCoach';

export function AICoachCard({
  settings,
  sessions,
  weeklyProgress,
  weakestSubject,
  alerts,
  recoveryPlan,
}) {
  const [loading, setLoading] = useState(false);
  const [question, setQuestion] = useState('');
  const [response, setResponse] = useState(null);

  const runAction = async (action, customQuestion = '') => {
    setLoading(true);
    const result = await requestAICoach({
      action,
      settings,
      sessions,
      weeklyProgress,
      weakestSubject,
      alerts,
      recoveryPlan,
      question: customQuestion,
    });
    setResponse(result);
    setLoading(false);
  };

  const handleAsk = (e) => {
    e.preventDefault();
    if (!question.trim() || loading) return;
    const q = question.trim();
    setQuestion('');
    runAction('chat', q);
  };

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bot size={18} color="var(--accent)" />
            AI Study Strategist
          </h2>
          <p className="card-subtitle">
            Processes your track ({settings.academicTrack || 'General'}), confidence scores, and
            rolling 7-day data into actionable guidance.
          </p>
        </div>
        {response && (
          <span className="badge badge-accent">
            {response.source === 'gemini' ? 'Live Gemini AI' : 'Smart Study Engine'}
          </span>
        )}
      </div>

      <div className="header-actions" style={{ marginBottom: 14 }}>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={loading}
          onClick={() => runAction('study_plan')}
        >
          <Sparkles size={14} />
          {loading ? 'Analyzing...' : 'Generate 3-Day AI Plan'}
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={loading}
          onClick={() => runAction('diagnose')}
        >
          <Stethoscope size={14} />
          Diagnose My Progress
        </button>
      </div>

      <form onSubmit={handleAsk} style={{ display: 'flex', gap: 8, marginBottom: response ? 14 : 0 }}>
        <input
          type="text"
          className="input"
          aria-label="Ask AI Study Strategist"
          placeholder="Ask about your weak subject, schedule, or revision strategy..."
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <button
          type="submit"
          className="btn btn-secondary"
          disabled={loading || !question.trim()}
          aria-label="Send question to AI coach"
        >
          <Send size={15} />
        </button>
      </form>

      {response && (
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 10,
            background: 'var(--bg-subtle)',
            border: '1px solid var(--border-subtle)',
            fontSize: 13.5,
            whiteSpace: 'pre-line',
            color: 'var(--text-primary)',
          }}
        >
          {response.reply}
        </div>
      )}
    </div>
  );
}
