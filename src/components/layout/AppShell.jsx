import { useState } from 'react';
import {
  Award,
  BarChart3,
  BookHeart,
  Calculator,
  Compass,
  Flame,
  HelpCircle,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Moon,
  NotebookPen,
  PlayCircle,
  Rocket,
  Search,
  Settings,
  Sun,
  Swords,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { formatDuration } from '../../services/calculations';
import { StudySprintLogo } from '../common/StudySprintLogo';
import { ParticleBackground } from '../landing/ParticleBackground';

const NAV_GROUPS = [
  {
    title: 'Study',
    items: [
      { id: 'overview', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard },
      { id: 'hub', label: 'Rescue & Doubts', shortLabel: 'Rescue', icon: LifeBuoy },
      { id: 'toolkit', label: 'Study Toolkit', shortLabel: 'Tools', icon: Calculator },
      { id: 'learning', label: 'My Learning', shortLabel: 'Learn', icon: Compass },
      { id: 'sessions', label: 'Study Sessions', shortLabel: 'Sessions', icon: NotebookPen },
      { id: 'diary', label: 'Diary & Tasks', shortLabel: 'Diary', icon: BookHeart },
      { id: 'analytics', label: 'Analytics', shortLabel: 'Stats', icon: BarChart3 },
      { id: 'future', label: 'Plan Your Future', shortLabel: 'Future', icon: Rocket },
    ],
  },
  {
    title: 'Compete',
    items: [
      { id: 'arena', label: 'Competition Arena', shortLabel: 'Arena', icon: Swords },
      { id: 'rooms', label: 'Study Rooms', shortLabel: 'Rooms', icon: Users },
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
const MOBILE_PRIMARY_IDS = ['overview', 'hub', 'sessions', 'learning'];

export function AppShell({
  activePage,
  onNavigate,
  weeklyProgress,
  sprintScores,
  neglectedCount,
  studentName,
  explainMode,
  onToggleExplainMode,
  onOpenGuide,
  onOpenCommandPalette,
  theme,
  onToggleTheme,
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
          <StudySprintLogo size={34} lightText subtitle="Learn. Compete. Improve." />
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
          <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
            <button
              type="button"
              className="nav-item"
              style={{ padding: '7px 9px', fontSize: 12, background: 'rgba(255,255,255,0.08)', color: '#e2e8f0' }}
              onClick={onOpenCommandPalette}
              title="Command Palette (Ctrl+K)"
            >
              <span className="nav-item-main">
                <Search size={14} />
                <span>Quick Jump</span>
              </span>
              <span style={{ fontSize: 10.5, color: '#94a3b8' }}>⌘K</span>
            </button>
            <button
              type="button"
              aria-label="Toggle Light/Dark Theme"
              className="nav-item"
              style={{ width: 36, padding: '7px', justifyContent: 'center', background: 'rgba(255,255,255,0.08)', color: '#ffffff', flexShrink: 0 }}
              onClick={onToggleTheme}
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>

          <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
            <button
              type="button"
              className="nav-item"
              style={{
                padding: '7px 9px',
                fontSize: 12,
                background: 'rgba(37, 99, 235, 0.24)',
                border: '1px solid rgba(96, 165, 250, 0.35)',
                color: '#dbeafe',
              }}
              onClick={onOpenGuide}
            >
              <span className="nav-item-main">
                <PlayCircle size={14} />
                <span>Tutorial &amp; Video</span>
              </span>
            </button>
            <button
              type="button"
              title="Hover any button to explain what it does"
              aria-label="Toggle Explain Buttons mode"
              className="nav-item"
              style={{
                width: 36,
                padding: '7px',
                justifyContent: 'center',
                background: explainMode ? '#2563eb' : 'rgba(255,255,255,0.06)',
                color: '#ffffff',
                flexShrink: 0,
              }}
              onClick={onToggleExplainMode}
            >
              <HelpCircle size={15} />
            </button>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 8,
            }}
          >
            <span style={{ color: '#e2e8f0', fontWeight: 600, fontSize: 12.5 }}>
              {studentName || 'Student'}
            </span>
            <span
              className="badge"
              style={{
                background: 'rgba(250, 204, 21, 0.16)',
                border: '1px solid rgba(250, 204, 21, 0.38)',
                color: '#fde047',
                fontSize: 10.5,
                fontFamily: 'var(--font-mono)',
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

          <div style={{ marginTop: 10 }}>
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
          </div>
        </div>
      </aside>

      <div className="main-area">
        <ParticleBackground variant="app" />
        <header className="topbar-mobile">
          <StudySprintLogo size={28} lightText />
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="mobile-menu-trigger"
              aria-label="Open tutorial and video guide"
              onClick={onOpenGuide}
            >
              <PlayCircle size={17} />
            </button>
            <button
              type="button"
              className="mobile-menu-trigger"
              aria-label="Toggle Explain Buttons mode"
              style={{ background: explainMode ? '#2563eb' : undefined }}
              onClick={onToggleExplainMode}
            >
              <HelpCircle size={17} />
            </button>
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
              <button
                type="button"
                className="mobile-drawer-item"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onLogout();
                }}
              >
                <LogOut size={17} />
                <span>Sign Out</span>
              </button>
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
