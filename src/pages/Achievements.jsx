import { Award, Lock, CheckCircle2 } from 'lucide-react';

export function Achievements({ achievements, sprintScores }) {
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const earnedAchievementXP = achievements
    .filter((a) => a.unlocked)
    .reduce((sum, a) => sum + a.xpReward, 0);

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Milestones & Badges</div>
          <h1 className="page-title">Achievements</h1>
          <p className="page-description">
            Earned strictly from verified study actions ({unlockedCount}/{achievements.length}{' '}
            unlocked · +{earnedAchievementXP} bonus XP).
          </p>
        </div>
        <div className="header-actions">
          <span className="badge badge-accent" style={{ padding: '6px 12px', fontSize: 13 }}>
            <Award size={15} />
            {sprintScores.allTimeXP} Total Sprint XP
          </span>
        </div>
      </div>

      <div className="achievement-grid">
        {achievements.map((badge) => (
          <div
            key={badge.id}
            className={`achievement-card ${badge.unlocked ? 'unlocked' : 'locked'}`}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className={`kpi-icon ${badge.unlocked ? 'success' : ''}`}>
                {badge.unlocked ? <CheckCircle2 size={16} /> : <Lock size={15} />}
              </span>
              <span className={`badge ${badge.unlocked ? 'badge-success' : 'badge-neutral'}`}>
                {badge.unlocked ? `Unlocked · +${badge.xpReward} XP` : `+${badge.xpReward} XP`}
              </span>
            </div>

            <div>
              <h2 className="card-title">{badge.title}</h2>
              <p className="card-subtitle" style={{ marginTop: 4 }}>
                {badge.description}
              </p>
            </div>

            <div>
              <div className="progress-track" style={{ height: 6, marginBottom: 6 }}>
                <div
                  className={`progress-fill ${badge.unlocked ? 'success' : ''}`}
                  style={{ width: `${badge.progressPercent}%` }}
                />
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                {badge.current} / {badge.target} {badge.unit} ({badge.progressPercent}%)
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
