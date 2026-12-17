import { Shield, Swords, Users, School, Info } from 'lucide-react';
import { formatDuration } from '../services/calculations';
import { LEAGUES } from '../services/scoring';

export function CompetitionArena({
  sprintScores,
  weeklyStandings,
  schoolStandings,
  onNavigate,
}) {
  const friendsStandings = weeklyStandings.filter((s) => s.isFriend);
  const { current, next, xpToNext, progressPercent } = sprintScores.league;

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Compete & Progress</div>
          <h1 className="page-title">Competition Arena</h1>
          <p className="page-description">
            Ranked leagues, fair capped XP mechanics, Friends Arena, and School team standings.
          </p>
        </div>
        <div className="header-actions">
          <span className="demo-pill">
            <Info size={14} />
            Demonstration Mode · Fictional Competitors
          </span>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate('leaderboards')}
          >
            View Full Leaderboards
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Ranked League Progression</h2>
            <p className="card-subtitle">
              Your all-time Sprint XP ({sprintScores.allTimeXP} XP) places you in{' '}
              <strong>{current.name} League</strong>
              {next ? ` · ${xpToNext} XP to reach ${next.name}` : ' · Highest tier reached!'}
            </p>
          </div>
          <span
            className="badge"
            style={{
              background: current.bg,
              color: current.color,
              border: `1px solid ${current.border}`,
              fontSize: 13,
              padding: '5px 12px',
            }}
          >
            <Shield size={14} />
            {current.name} League
          </span>
        </div>

        <div className="progress-track" style={{ marginBottom: 14 }}>
          <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
        </div>

        <div className="league-track">
          {LEAGUES.map((tier) => {
            const isCurrent = tier.id === current.id;
            const isUnlocked = sprintScores.allTimeXP >= tier.minXP;
            return (
              <div
                key={tier.id}
                className={`league-step ${isUnlocked ? 'unlocked' : ''} ${isCurrent ? 'current' : ''}`}
                style={{
                  borderColor: isCurrent ? tier.color : undefined,
                  background: isCurrent ? tier.bg : undefined,
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 13, color: tier.color }}>{tier.name}</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                  {tier.minXP}+ XP
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Friends Arena (Demo Cohort)</h2>
              <p className="card-subtitle">
                Compare weekly XP and streaks against fictional study friends
              </p>
            </div>
            <span className="kpi-icon accent">
              <Users size={16} />
            </span>
          </div>

          <div className="stack" style={{ gap: 8 }}>
            {friendsStandings.map((entry, idx) => (
              <div
                key={entry.id}
                className={`session-item ${entry.isCurrentUser ? 'row-highlight' : ''}`}
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  borderBottom: 'none',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <strong style={{ width: 22 }}>#{idx + 1}</strong>
                  <span className="avatar-circle" style={{ background: entry.avatarColor }}>
                    {entry.initials}
                  </span>
                  <div>
                    <div style={{ fontWeight: entry.isCurrentUser ? 700 : 600, fontSize: 14 }}>
                      {entry.name} {entry.isCurrentUser ? '(You)' : ''}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {formatDuration(entry.weeklyMinutes)} this week · {entry.streakDays}d streak
                      {entry.isDemo ? ' · Demo profile' : ''}
                    </div>
                  </div>
                </div>
                <span className="badge badge-accent">{entry.weeklyXP} XP</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">School Competitions (Demo Teams)</h2>
              <p className="card-subtitle">
                Collective weekly XP toward school team goals
              </p>
            </div>
            <span className="kpi-icon">
              <School size={16} />
            </span>
          </div>

          <div className="stack" style={{ gap: 12 }}>
            {schoolStandings.map((school) => (
              <div
                key={school.school}
                style={{
                  padding: 12,
                  borderRadius: 10,
                  border: `1px solid ${
                    school.containsCurrentUser ? 'var(--accent-border)' : 'var(--border-subtle)'
                  }`,
                  background: school.containsCurrentUser ? 'var(--accent-soft)' : 'var(--bg-surface)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 6,
                  }}
                >
                  <div>
                    <strong>
                      #{school.rank} {school.school}
                    </strong>{' '}
                    {school.containsCurrentUser && (
                      <span className="badge badge-accent" style={{ marginLeft: 6 }}>
                        Your School
                      </span>
                    )}
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {school.members.length} members · {formatDuration(school.weeklyMinutes)} combined
                    </div>
                  </div>
                  <strong>{school.totalWeeklyXP} XP</strong>
                </div>
                <div className="progress-track" style={{ height: 6 }}>
                  <div
                    className="progress-fill"
                    style={{ width: `${school.goalProgressPercent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Fair Scoring Engine Breakdown</h2>
            <p className="card-subtitle">
              XP is capped daily to reward healthy consistency rather than unhealthy study marathons
            </p>
          </div>
          <span className="kpi-icon">
            <Swords size={16} />
          </span>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Scoring Rule</th>
                <th>Current Progress</th>
                <th>Weekly XP</th>
                <th>All-Time XP</th>
              </tr>
            </thead>
            <tbody>
              {sprintScores.breakdown.map((row) => (
                <tr key={row.label}>
                  <td>
                    <strong>{row.label}</strong>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{row.detail}</td>
                  <td>{row.weekly} XP</td>
                  <td>{row.allTime} XP</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
