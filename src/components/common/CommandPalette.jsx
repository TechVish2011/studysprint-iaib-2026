import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  BookHeart,
  Calculator,
  Compass,
  Flame,
  LayoutDashboard,
  LifeBuoy,
  NotebookPen,
  PlayCircle,
  Rocket,
  Search,
  Settings,
  Swords,
  Trophy,
  X,
} from 'lucide-react';

export function CommandPalette({
  isOpen,
  onClose,
  onNavigate,
  onOpenGuide,
  onToggleTheme,
  theme,
}) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) setQuery('');
  }, [isOpen]);

  const actions = useMemo(
    () => [
      { id: 'nav-overview', label: 'Go to Overview Command Centre', icon: LayoutDashboard, run: () => onNavigate('overview') },
      { id: 'nav-hub', label: 'Rescue & Doubts — Backlog Triage & Hinglish Doubt Tutor', icon: LifeBuoy, run: () => onNavigate('hub') },
      { id: 'nav-toolkit', label: 'Study Toolkit — Scientific Calculator, Formulas & Periodic Table', icon: Calculator, run: () => onNavigate('toolkit') },
      { id: 'nav-learning', label: 'Go to My Learning (AI Bots, Flashcards, What-If)', icon: Compass, run: () => onNavigate('learning') },
      { id: 'nav-sessions', label: 'Log a Study Session / Focus Studio', icon: NotebookPen, run: () => onNavigate('sessions') },
      { id: 'nav-diary', label: 'Open Diary & Kanban Task Manager', icon: BookHeart, run: () => onNavigate('diary') },
      { id: 'nav-analytics', label: 'View Study Analytics & 12-Week Heatmap', icon: BarChart3, run: () => onNavigate('analytics') },
      { id: 'nav-future', label: 'Plan Your Future (Career Guidance & AI Insights)', icon: Rocket, run: () => onNavigate('future') },
      { id: 'nav-arena', label: 'Open Competition Arena & Leagues', icon: Swords, run: () => onNavigate('arena') },
      { id: 'nav-leaderboards', label: 'View Real-User Leaderboards', icon: Trophy, run: () => onNavigate('leaderboards') },
      { id: 'nav-challenges', label: 'View Weekly Challenges', icon: Flame, run: () => onNavigate('challenges') },
      { id: 'nav-achievements', label: 'View Achievements & Badges', icon: Award, run: () => onNavigate('achievements') },
      { id: 'nav-settings', label: 'Open Settings & Backup Export', icon: Settings, run: () => onNavigate('settings') },
      { id: 'act-guide', label: 'Open Interactive Tutorial & Video Guide', icon: PlayCircle, run: onOpenGuide },
      {
        id: 'act-theme',
        label: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Theme`,
        icon: Search,
        run: onToggleTheme,
      },
    ],
    [onNavigate, onOpenGuide, onToggleTheme, theme]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter((a) => a.label.toLowerCase().includes(q));
  }, [actions, query]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={onClose}
    >
      <div
        className="modal-panel"
        style={{ maxWidth: 520, padding: 16 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <Search size={17} color="var(--text-muted)" />
          <input
            autoFocus
            type="text"
            className="input"
            aria-label="Search commands and pages"
            placeholder="Type a command or page name... (Esc to close)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'Enter' && filtered[0]) {
                filtered[0].run();
                onClose();
              }
            }}
          />
          <button type="button" className="icon-btn" aria-label="Close palette" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <div className="stack" style={{ gap: 4, maxHeight: 320, overflowY: 'auto' }}>
          {filtered.length === 0 ? (
            <div style={{ padding: 16, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13.5 }}>
              No matching commands.
            </div>
          ) : (
            filtered.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className="btn btn-ghost"
                  style={{ justifyContent: 'flex-start', width: '100%', padding: '10px 12px' }}
                  onClick={() => {
                    item.run();
                    onClose();
                  }}
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
