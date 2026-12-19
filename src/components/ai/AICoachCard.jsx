import { useState } from 'react';
import { Bot, Send, Sparkles, Stethoscope } from 'lucide-react';
import { AI_BOTS, requestAICoach } from '../../services/aiCoach';

export function AICoachCard({
  settings,
  sessions,
  weeklyProgress,
  weakestSubject,
  alerts,
  recoveryPlan,
  tasks = [],
  diaryEntries = [],
  onQuickAddTask = null,
  onQuickStartSprint = null,
}) {
  const [selectedBotId, setSelectedBotId] = useState(AI_BOTS[0].id);
  const [loading, setLoading] = useState(false);
  const [question, setQuestion] = useState('');
  const [response, setResponse] = useState(null);

  const activeBot = AI_BOTS.find((b) => b.id === selectedBotId) || AI_BOTS[0];

  const runAction = async (action, customQuestion = '') => {
    setLoading(true);
    const result = await requestAICoach({
      botId: selectedBotId,
      action,
      settings,
      sessions,
      weeklyProgress,
      weakestSubject,
      alerts,
      recoveryPlan,
      tasks,
      diaryEntries,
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
            Personalised AI Bots — {activeBot.name}
          </h2>
          <p className="card-subtitle">
            {activeBot.role}: {activeBot.description}
          </p>
        </div>
        {response && (
          <span className="badge badge-accent">
            {response.source === 'gemini' ? 'Live Gemini AI' : 'Smart Study Engine'}
          </span>
        )}
      </div>

      <div className="preset-row" style={{ marginBottom: 12 }} role="tablist" aria-label="Select AI Bot">
        {AI_BOTS.map((bot) => (
          <button
            key={bot.id}
            type="button"
            role="tab"
            aria-selected={selectedBotId === bot.id}
            className={`preset-chip ${selectedBotId === bot.id ? 'active' : ''}`}
            onClick={() => {
              setSelectedBotId(bot.id);
              setResponse(null);
            }}
          >
            {bot.name}
          </button>
        ))}
      </div>

      <div className="header-actions" style={{ marginBottom: 14 }}>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={loading}
          onClick={() => runAction('study_plan')}
        >
          <Sparkles size={14} />
          {loading ? 'Processing...' : 'Generate 3-Day AI Plan'}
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
          aria-label={`Ask ${activeBot.name}`}
          placeholder={`Ask ${activeBot.name} about your tasks, diary, or ${weakestSubject?.hasData ? weakestSubject.subject : 'studies'}...`}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <button
          type="submit"
          className="btn btn-secondary"
          disabled={loading || !question.trim()}
          aria-label="Send question to AI bot"
        >
          <Send size={15} />
        </button>
      </form>

      {response && (
        <>
          {response.apiNotice && (
            <div className="banner warning" style={{ marginBottom: 10 }} role="status">
              {response.apiNotice}
            </div>
          )}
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
            {(onQuickAddTask || onQuickStartSprint) && (
              <div className="header-actions" style={{ marginTop: 10 }}>
                {onQuickAddTask && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      onQuickAddTask({
                        title: `Revise ${weakestSubject?.hasData ? weakestSubject.subject : settings.subjects[0] || 'Core Subject'}`,
                        subject: weakestSubject?.hasData ? weakestSubject.subject : settings.subjects[0] || 'Mathematics',
                        priority: 'High',
                      })
                    }
                  >
                    + Add to Tasks
                  </button>
                )}
                {onQuickStartSprint && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() =>
                      onQuickStartSprint(
                        weakestSubject?.hasData ? weakestSubject.subject : settings.subjects[0] || ''
                      )
                    }
                  >
                    Start 25m Sprint
                  </button>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
