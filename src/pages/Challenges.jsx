import { CheckCircle2, Flame, PlusCircle } from 'lucide-react';

export function Challenges({ challenges, onNavigate }) {
  const completedCount = challenges.filter((c) => c.completed).length;

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Weekly Quests</div>
          <h1 className="page-title">Challenges</h1>
          <p className="page-description">
            Computed dynamically from your rolling 7-day study sessions ({completedCount}/
            {challenges.length} completed).
          </p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate('sessions')}
          >
            <PlusCircle size={16} />
            Log Study Session
          </button>
        </div>
      </div>

      <div className="stack" style={{ gap: 14 }}>
        {challenges.map((ch) => (
          <div key={ch.id} className="card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 12,
                flexWrap: 'wrap',
                marginBottom: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <span className={`kpi-icon ${ch.completed ? 'success' : 'accent'}`}>
                  {ch.completed ? <CheckCircle2 size={16} /> : <Flame size={16} />}
                </span>
                <div>
                  <h2 className="card-title">{ch.title}</h2>
                  <p className="card-subtitle">{ch.description}</p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className={`badge ${ch.completed ? 'badge-success' : 'badge-accent'}`}>
                  {ch.completed ? `Completed · +${ch.rewardXP} XP` : `Reward: +${ch.rewardXP} XP`}
                </span>
              </div>
            </div>

            <div className="progress-track" style={{ marginBottom: 8 }}>
              <div
                className={`progress-fill ${ch.completed ? 'success' : ''}`}
                style={{ width: `${ch.progressPercent}%` }}
              />
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 12.5,
                color: 'var(--text-secondary)',
              }}
            >
              <span>
                Progress: {ch.current} / {ch.target} {ch.unit}
              </span>
              <span>{ch.progressPercent}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
