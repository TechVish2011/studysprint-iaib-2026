import { useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Compass,
  Flame,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  NotebookPen,
  Settings,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { formatDuration } from '../../services/calculations';

const NAV_GROUPS = [
  {
    title: 'Study',
    items: [
      { id: 'overview', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard },
      { id: 'learning', label: 'My Learning', shortLabel: 'Learn', icon: Compass },
      { id: 'sessions', label: 'Study Sessions', shortLabel: 'Sessions', icon: NotebookPen },
      { id: 'analytics', label: 'Analytics', shortLabel: 'Stats', icon: BarChart3 },
    ],
  },
  {
    title: 'Compete',
    items: [
      { id: 'arena', label: 'Competition Arena', shortLabel: 'Arena', icon: Swords },
      { id: 'leaderboards', label: 'Leaderboards', shortLabel: 'Ranks', icon: Trophy },
      { id: 'challenges', label: 'Challenges', shortLabel: 'Quests', icon: Flame },
      { id: 'achievements', label: 'Achievements', shortLabel: 'Badges', icon: Award },
    ],
  },
  {
    title: 'System',
    items: [{ id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings }],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

const MOBILE_PRIMARY_IDS = ['overview', 'learning', 'sessions', 'arena'];

export function AppShell({
  activePage,
  onNavigate,
  weeklyProgress,
  sprintScores,
  neglectedCount,
  studentName,
  activeUser,
  onOpenAuth,
  onLogout,
  children,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (id) => {
    setMobileMenuOpen(false);
    onNavigate(id);
  };

  const primaryMobileItems = ALL_NAV_ITEMS.filter((item) =>
    MOBILE_PRIMARY_IDS.includes(item.id)
  );
  const isSecondaryMobileActive = !MOBILE_PRIMARY_IDS.includes(activePage);

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Primary navigation">
        <div className="brand">
          <div className="brand-mark">
            <BookOpen size={18} />
          </div>
          <div>
            <div className="brand-title">StudySprint</div>
            <div className="brand-subtitle">Learn. Compete. Improve.</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="nav-group">
              <div className="nav-group-label">{group.title}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`nav-item ${isActive ? 'active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => handleNav(item.id)}
                  >
                    <span className="nav-item-main">
                      <Icon size={17} />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'learning' && neglectedCount > 0 && (
                      <span className="nav-badge" aria-label={`${neglectedCount} attention alerts`}>
                        {neglectedCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 10,
            }}
          >
            <span style={{ color: '#e2e8f0', fontWeight: 600, fontSize: 12.5 }}>
              {studentName || 'Student'}
            </span>
            <span
              className="badge"
              style={{
                background: 'rgba(99, 102, 241, 0.25)',
                color: '#c7d2fe',
                fontSize: 11,
              }}
            >
              {sprintScores.league.current.name} · {sprintScores.weeklyXP} XP
            </span>
          </div>

          <div className="sidebar-goal-label">
            <span>Last 7 days</span>
            <span>
              {formatDuration(weeklyProgress.totalMinutes)} / {weeklyProgress.targetHours}h
            </span>
          </div>
          <div className="sidebar-progress-track">
            <div
              className="sidebar-progress-fill"
              style={{ width: `${weeklyProgress.progressPercent}%` }}
            />
          </div>

          <div style={{ marginTop: 12, display: 'flex', gap: 6 }}>
            {activeUser && !activeUser.isGuest ? (
              <button
                type="button"
                className="nav-item"
                style={{ padding: '7px 10px', fontSize: 12.5, background: 'rgba(255,255,255,0.06)' }}
                onClick={onLogout}
              >
                <span className="nav-item-main">
                  <LogOut size={14} />
                  <span>Sign Out</span>
                </span>
              </button>
            ) : (
              <button
                type="button"
                className="nav-item"
                style={{ padding: '7px 10px', fontSize: 12.5, background: 'rgba(99, 102, 241, 0.22)', color: '#ffffff' }}
                onClick={onOpenAuth}
              >
                <span className="nav-item-main">
                  <LogIn size={14} />
                  <span>Sign In / Profile</span>
                </span>
              </button>
            )}
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar-mobile">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="brand-mark" style={{ width: 28, height: 28, borderRadius: 7 }}>
              <BookOpen size={15} />
            </div>
            <span className="brand-title">StudySprint</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 12, color: '#c7d2fe', fontWeight: 600 }}>
              {sprintScores.league.current.name} · {sprintScores.weeklyXP} XP
            </span>
            <button
              type="button"
              className="mobile-menu-trigger"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </header>

        {mobileMenuOpen && (
          <div className="mobile-drawer" role="dialog" aria-label="All sections">
            <div className="mobile-drawer-grid">
              {ALL_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`mobile-drawer-item ${isActive ? 'active' : ''}`}
                    onClick={() => handleNav(item.id)}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <main className="content-container">{children}</main>

        <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
          {primaryMobileItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`mobile-nav-btn ${isActive ? 'active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleNav(item.id)}
              >
                <Icon size={18} />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
          <button
            type="button"
            className={`mobile-nav-btn ${isSecondaryMobileActive || mobileMenuOpen ? 'active' : ''}`}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            <Menu size={18} />
            <span>More</span>
          </button>
        </nav>
      </div>
    </div>
  );
}
