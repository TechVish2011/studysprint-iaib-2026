import { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { ConfirmModal } from './components/common/ConfirmModal';
import { SessionEditModal } from './components/history/SessionEditModal';
import { AppShell } from './components/layout/AppShell';
import { useStudySprint } from './hooks/useStudySprint';
import { Analytics } from './pages/Analytics';
import { History } from './pages/History';
import { Overview } from './pages/Overview';
import { RevisionCentre } from './pages/RevisionCentre';
import { Settings } from './pages/Settings';
import { StudyLogger } from './pages/StudyLogger';

export function App() {
  const {
    sessions,
    settings,
    corruptionNotice,
    dismissCorruptionNotice,
    weeklyProgress,
    subjectBreakdown,
    weakestSubject,
    dailyTrend7,
    dailyTrend14,
    revisionPriorities,
    alerts,
    addSession,
    updateSession,
    deleteSession,
    updateWeeklyGoal,
    addSubject,
    removeSubject,
    resetSubjects,
    updateExamCountdown,
    loadSampleData,
    clearAllData,
  } = useStudySprint();

  const [activePage, setActivePage] = useState('overview');
  const [prefillSubject, setPrefillSubject] = useState('');
  const [editingSession, setEditingSession] = useState(null);
  const [deletingSession, setDeletingSession] = useState(null);

  const handleLogSubject = (subjectName) => {
    setPrefillSubject(subjectName || '');
    setActivePage('logger');
  };

  const handleNavigate = (page) => {
    if (page !== 'logger') {
      setPrefillSubject('');
    }
    setActivePage(page);
  };

  const neglectedAlertCount = alerts.filter(
    (a) => a.type === 'neglected' && a.daysSince !== null
  ).length;

  return (
    <AppShell
      activePage={activePage}
      onNavigate={handleNavigate}
      weeklyProgress={weeklyProgress}
      neglectedCount={neglectedAlertCount}
    >
      {corruptionNotice && (
        <div className="banner warning" style={{ marginBottom: 18 }} role="status">
          <div className="banner-main">
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>
              Some corrupted or unreadable data in browser storage was safely ignored so StudySprint could continue running cleanly.
            </span>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Dismiss storage notice"
            onClick={dismissCorruptionNotice}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {activePage === 'overview' && (
        <Overview
          sessions={sessions}
          settings={settings}
          weeklyProgress={weeklyProgress}
          subjectBreakdown={subjectBreakdown}
          weakestSubject={weakestSubject}
          dailyTrend7={dailyTrend7}
          alerts={alerts}
          onNavigate={handleNavigate}
          onLogSubject={handleLogSubject}
          onEditSession={setEditingSession}
          onRequestDelete={setDeletingSession}
          onLoadSampleData={loadSampleData}
        />
      )}

      {activePage === 'logger' && (
        <StudyLogger
          subjects={settings.subjects}
          sessions={sessions}
          prefillSubject={prefillSubject}
          onAddSession={addSession}
          onNavigate={handleNavigate}
        />
      )}

      {activePage === 'analytics' && (
        <Analytics
          sessions={sessions}
          weeklyProgress={weeklyProgress}
          subjectBreakdown={subjectBreakdown}
          dailyTrend7={dailyTrend7}
          dailyTrend14={dailyTrend14}
          onNavigate={handleNavigate}
        />
      )}

      {activePage === 'revision' && (
        <RevisionCentre
          alerts={alerts}
          revisionPriorities={revisionPriorities}
          subjectBreakdown={subjectBreakdown}
          onLogSubject={handleLogSubject}
          onNavigate={handleNavigate}
        />
      )}

      {activePage === 'history' && (
        <History
          sessions={sessions}
          subjects={settings.subjects}
          onEditSession={setEditingSession}
          onRequestDelete={setDeletingSession}
          onNavigate={handleNavigate}
        />
      )}

      {activePage === 'settings' && (
        <Settings
          settings={settings}
          sessionsCount={sessions.length}
          onUpdateWeeklyGoal={updateWeeklyGoal}
          onAddSubject={addSubject}
          onRemoveSubject={removeSubject}
          onResetSubjects={resetSubjects}
          onUpdateExamCountdown={updateExamCountdown}
          onLoadSampleData={loadSampleData}
          onClearAllData={clearAllData}
        />
      )}

      <SessionEditModal
        session={editingSession}
        subjects={settings.subjects}
        existingSessions={sessions}
        onSave={updateSession}
        onClose={() => setEditingSession(null)}
      />

      <ConfirmModal
        isOpen={Boolean(deletingSession)}
        title="Delete study session?"
        message={
          deletingSession
            ? `Delete "${deletingSession.topic}" (${deletingSession.subject}, ${deletingSession.minutes} min)? Dashboard stats and alerts will update immediately.`
            : ''
        }
        confirmLabel="Delete Session"
        onCancel={() => setDeletingSession(null)}
        onConfirm={() => {
          if (deletingSession) {
            deleteSession(deletingSession.id);
          }
          setDeletingSession(null);
        }}
      />
    </AppShell>
  );
}

export default App;
