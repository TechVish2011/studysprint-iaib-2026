import { useMemo, useState } from 'react';
import { Search, Trophy, Users } from 'lucide-react';
import { EmptyState } from '../components/common/EmptyState';
import { MotivationalClipsStrip } from '../components/media/MotivationalClipsStrip';
import { formatDuration } from '../services/calculations';
import { LEAGUES } from '../services/scoring';

export function Leaderboards({ weeklyStandings, allTimeStandings, status, onOpenSettings }) {
  const [period, setPeriod] = useState('weekly');
  const [search, setSearch] = useState('');
  const [leagueFilter, setLeagueFilter] = useState('ALL');

  const sourceList = period === 'weekly' ? weeklyStandings : allTimeStandings;
  const podium = sourceList.slice(0, 3);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sourceList.filter((entry) => {
      if (leagueFilter !== 'ALL' && entry.league.id !== leagueFilter) {
        return false;
      }
      if (q) {
        const matchName = entry.name.toLowerCase().includes(q);
        const matchSchool = entry.school.toLowerCase().includes(q);
        if (!matchName && !matchSchool) return false;
      }
      return true;
    });
  }, [sourceList, search, leagueFilter]);

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Real User Standings</div>
          <h1 className="page-title">Leaderboards</h1>
          <p className="page-description">
            Rankings show StudySprint accounts that choose to share their scores, across devices.
          </p>
        </div>
        <div className="header-actions">
          <div className="tabs-bar" role="tablist" aria-label="Leaderboard timeframe">
            <button
              type="button"
              role="tab"
              aria-selected={period === 'weekly'}
              className={`tab-btn ${period === 'weekly' ? 'active' : ''}`}
              onClick={() => setPeriod('weekly')}
            >
              Weekly XP
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={period === 'alltime'}
              className={`tab-btn ${period === 'alltime' ? 'active' : ''}`}
              onClick={() => setPeriod('alltime')}
            >
              All-Time XP
            </button>
          </div>
        </div>
      </div>

      <div className="banner info">
        <div className="banner-main">
          <Users size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <span role="status">
            {status === 'loading' ? 'Loading shared standings…'
              : status === 'offline' ? 'Offline. Standings may be out of date.'
                : status !== 'ready' ? 'Live standings are unavailable.'
                  : `${sourceList.length} ${sourceList.length === 1 ? 'student shares' : 'students share'} scores.`}
          </span>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenSettings}>
          Manage sharing
        </button>
      </div>

      <MotivationalClipsStrip compact />

      <div className="podium-grid" aria-label="Top three podium">
        {podium.map((entry, idx) => (
          <div
            key={entry.id}
            className={`podium-card ${idx === 0 ? 'first' : ''} ${
              entry.isCurrentUser ? 'is-user' : ''
            }`}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="badge badge-neutral">#{entry.rank} Place</span>
              <span
                className="badge"
                style={{
                  background: entry.league.bg,
                  color: entry.league.color,
                  border: `1px solid ${entry.league.border}`,
                }}
              >
                {entry.league.name}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="avatar-circle" style={{ background: entry.avatarColor }}>
                {entry.initials}
              </span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>
                  {entry.name} {entry.isCurrentUser ? '(You)' : ''}
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                  {entry.school}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
              <strong style={{ fontSize: 18 }}>{entry.displayXP} XP</strong>
              <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                {formatDuration(entry.weeklyMinutes)} this week
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Full Standings</h2>
            <p className="card-subtitle">Search by student or school, or filter by league tier</p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative' }}>
              <Search
                size={15}
                style={{
                  position: 'absolute',
                  left: 11,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                  pointerEvents: 'none',
                }}
              />
              <input
                type="search"
                aria-label="Search leaderboard"
                className="input"
                style={{ paddingLeft: 34, width: 220 }}
                placeholder="Search student or school..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              aria-label="Filter by league"
              className="select"
              style={{ width: 150 }}
              value={leagueFilter}
              onChange={(e) => setLeagueFilter(e.target.value)}
            >
              <option value="ALL">All leagues</option>
              {LEAGUES.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredList.length === 0 ? (
          <EmptyState
            icon={Trophy}
            title={sourceList.length ? 'No matching leaderboard entries' : 'No shared scores to display'}
            description={sourceList.length ? 'Try clearing your search or selecting All leagues.' : 'Profiles appear after students opt in from Settings.'}
            action={
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setSearch('');
                  setLeagueFilter('ALL');
                }}
              >
                Reset Leaderboard Filters
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Student</th>
                  <th>School</th>
                  <th>League</th>
                  <th>Weekly Study</th>
                  <th style={{ textAlign: 'right' }}>
                    {period === 'weekly' ? 'Weekly XP' : 'All-Time XP'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredList.map((entry) => (
                  <tr key={entry.id} className={entry.isCurrentUser ? 'row-highlight' : ''}>
                    <td>
                      <strong>#{entry.rank}</strong>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span className="avatar-circle" style={{ background: entry.avatarColor }}>
                          {entry.initials}
                        </span>
                        <div>
                          <div style={{ fontWeight: entry.isCurrentUser ? 700 : 600 }}>
                            {entry.name} {entry.isCurrentUser ? '(You)' : ''}
                          </div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            {entry.streakDays}d streak
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>{entry.school}</td>
                    <td>
                      <span
                        className="badge"
                        style={{
                          background: entry.league.bg,
                          color: entry.league.color,
                          border: `1px solid ${entry.league.border}`,
                        }}
                      >
                        {entry.league.name}
                      </span>
                    </td>
                    <td>{formatDuration(entry.weeklyMinutes)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <strong>{entry.displayXP} XP</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
