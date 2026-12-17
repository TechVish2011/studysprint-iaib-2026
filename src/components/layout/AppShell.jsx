import {
  BarChart3,
  BookOpen,
  Clock,
  Flame,
  History,
  LayoutDashboard,
  PlusCircle,
  Settings,
} from 'lucide-react';
import { formatDuration } from '../../services/calculations';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'logger', label: 'Study Logger', shortLabel: 'Log', icon: PlusCircle },
  { id: 'analytics', label: 'Analytics', shortLabel: 'Stats', icon: BarChart3 },
  { id: 'revision', label: 'Revision Centre', shortLabel: 'Revise', icon: Flame },
  { id: 'history', label: 'History', shortLabel: 'History', icon: History },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

export function AppShell({
  activePage,
  onNavigate,
  weeklyProgress,
  neglectedCount,
  children,
}) {
  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Primary navigation">
        <div className="brand">
          <div className="brand-mark">
            <BookOpen size={18} />
          </div>
          <div>
            <div className="brand-title">StudySprint</div>
            <div className="brand-subtitle">Smarter study decisions</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? 'active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onNavigate(item.id)}
              >
                <span className="nav-item-main">
                  <Icon size={17} />
                  <span>{item.label}</span>
                </span>
                {item.id === 'revision' && neglectedCount > 0 && (
                  <span className="nav-badge" aria-label={`${neglectedCount} revision alerts`}>
                    {neglectedCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#cbd5e1' }}>
            <Clock size={14} />
            <span>
              {formatDuration(weeklyProgress.totalMinutes)} / {weeklyProgress.targetHours}h
            </span>
          </div>
        </header>

        <main className="content-container">{children}</main>

        <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`mobile-nav-btn ${isActive ? 'active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onNavigate(item.id)}
              >
                <Icon size={18} />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
