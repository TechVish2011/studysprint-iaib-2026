import { useEffect, useState } from 'react';
import { AlertTriangle, Award, X } from 'lucide-react';
import { AuthModal } from './components/auth/AuthModal';
import { CommandPalette } from './components/common/CommandPalette';
import { ConfirmModal } from './components/common/ConfirmModal';
import { SessionEditModal } from './components/history/SessionEditModal';
import { AppShell } from './components/layout/AppShell';
import { InteractiveGuide } from './components/tutorial/InteractiveGuide';
import { useStudySprint } from './hooks/useStudySprint';
import { Achievements } from './pages/Achievements';
import { Analytics } from './pages/Analytics';
import { Challenges } from './pages/Challenges';
import { CompetitionArena } from './pages/CompetitionArena';
import { DiaryAndTasks } from './pages/DiaryAndTasks';
import { LandingPage } from './pages/LandingPage';
import { Leaderboards } from './pages/Leaderboards';
import { MyLearning } from './pages/MyLearning';
import { Overview } from './pages/Overview';
import { PlanYourFuture } from './pages/PlanYourFuture';
import { Settings } from './pages/Settings';
import { StudySessions } from './pages/StudySessions';
import { logoutAccount, subscribeToAuth } from './services/auth';
import { getStorageKeys } from './services/storage';
import { getTodayISO } from './utils/dates';

export function App() {
  const [activeUser, setActiveUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [explainMode, setExplainMode] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [theme, setTheme] = useState(() => window.localStorage.getItem('studysprint_theme') || 'light');

  useEffect(
    () =>
      subscribeToAuth(
        (user) => {
          setActiveUser(user);
          setAuthLoading(false);
          setAuthError('');
        },
        (error) => {
          setAuthError(error.message || 'Could not restore your sign-in session.');
          setAuthLoading(false);
        }
      ),
    []
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem('studysprint_theme', theme);
  }, [theme]);

  useEffect(() => {
    const handleKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const {
    sessions,
    settings,
    localDataReady,
    diaryEntries,
    tasks,
    flashcards,
    corruptionNotice,
    syncNotice,
    dismissCorruptionNotice,
    unlockedToast,
    dismissUnlockedToast,
    weeklyProgress,
    subjectBreakdown,
    weakestSubject,
    dailyTrend7,
    dailyTrend14,
    revisionPriorities,
    alerts,
    weekOverWeek,
    streaks,
    recoveryPlan,
    challenges,
    achievements,
    sprintScores,
    weeklyStandings,
    allTimeStandings,
    schoolStandings,
    addSession,
    updateSession,
    deleteSession,
    updateWeeklyGoal,
    updateProfile,
    addSubject,
    removeSubject,
    resetSubjects,
    updateExamCountdown,
    addTask,
    toggleTask,
    updateTaskStatus,
    deleteTask,
    addDiaryEntry,
    deleteDiaryEntry,
    addFlashcard,
    reviewFlashcardById,
    deleteFlashcard,
    clearAllData,
  } = useStudySprint(activeUser);

  const [activePage, setActivePage] = useState('overview');
  const [prefillSubject, setPrefillSubject] = useState('');
  const [editingSession, setEditingSession] = useState(null);
  const [deletingSession, setDeletingSession] = useState(null);

  if (authLoading) {
    return (
      <main className="landing-root" role="status" aria-live="polite">
        <p>Checking your StudySprint account…</p>
      </main>
    );
  }

  // Strict login gate: deny dashboard access until authenticated
  if (!activeUser) {
    return (
      <LandingPage
        authError={authError}
        onAuthSuccess={(user, isNew) => {
          setActiveUser((current) => (current?.id === user.id ? current : user));
          setActivePage('overview');
          if (isNew) {
            setOnboardingOpen(true);
          }
        }}
      />
    );
  }

  if (!localDataReady) {
    return (
      <main className="landing-root" role="status" aria-live="polite">
        <p>Loading your StudySprint data…</p>
      </main>
    );
  }

  const handleLogSubject = (subjectName) => {
    setPrefillSubject(subjectName || '');
    setActivePage('sessions');
  };

  const handleNavigate = (page) => {
    if (page !== 'sessions') {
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
      sprintScores={sprintScores}
      neglectedCount={neglectedAlertCount}
      studentName={settings.studentName}
      explainMode={explainMode}
      onToggleExplainMode={() => setExplainMode((prev) => !prev)}
      onOpenGuide={() => setGuideOpen(true)}
      onOpenCommandPalette={() => setPaletteOpen(true)}
      theme={theme}
      onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      onLogout={async () => {
        await logoutAccount();
        setActiveUser(null);
        setExplainMode(false);
        setGuideOpen(false);
      }}
    >
      {syncNotice && (
        <div className="banner warning" style={{ marginBottom: 18 }} role="status">
          {syncNotice}
        </div>
      )}
      {corruptionNotice && (
        <div className="banner warning" style={{ marginBottom: 18 }} role="status">
          <div className="banner-main">
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>
              Some corrupted or unreadable data in browser storage was safely ignored so StudySprint
              could continue running cleanly.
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

      {unlockedToast && (
        <div className="banner success" style={{ marginBottom: 18 }} role="status">
          <div className="banner-main">
            <Award size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>
              <strong>Achievement Unlocked:</strong> {unlockedToast.title} (+
              {unlockedToast.xpReward} XP) — {unlockedToast.description}
            </span>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Dismiss achievement notification"
            onClick={dismissUnlockedToast}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {activePage === 'overview' && (
        <Overview
          sessions={sessions}
          settings={settings}
          diaryEntries={diaryEntries}
          tasks={tasks}
          weeklyProgress={weeklyProgress}
          subjectBreakdown={subjectBreakdown}
          weakestSubject={weakestSubject}
          dailyTrend7={dailyTrend7}
          alerts={alerts}
          weekOverWeek={weekOverWeek}
          streaks={streaks}
          recoveryPlan={recoveryPlan}
          sprintScores={sprintScores}
          weeklyStandings={weeklyStandings}
          challenges={challenges}
          achievements={achievements}
          onNavigate={handleNavigate}
          onLogSubject={handleLogSubject}
          onEditSession={setEditingSession}
          onRequestDelete={setDeletingSession}
          onOpenOnboarding={() => setOnboardingOpen(true)}
          onOpenGuide={() => setGuideOpen(true)}
          onQuickAddTask={(taskObj) => addTask({ ...taskObj, dueDate: getTodayISO() })}
        />
      )}

      {activePage === 'learning' && (
        <MyLearning
          sessions={sessions}
          settings={settings}
          diaryEntries={diaryEntries}
          tasks={tasks}
          flashcards={flashcards}
          weeklyProgress={weeklyProgress}
          weakestSubject={weakestSubject}
          alerts={alerts}
          revisionPriorities={revisionPriorities}
          subjectBreakdown={subjectBreakdown}
          recoveryPlan={recoveryPlan}
          onLogSubject={handleLogSubject}
          onQuickAddTask={(taskObj) => addTask({ ...taskObj, dueDate: getTodayISO() })}
          onAddFlashcard={addFlashcard}
          onReviewFlashcard={reviewFlashcardById}
          onDeleteFlashcard={deleteFlashcard}
          onNavigate={handleNavigate}
        />
      )}

      {activePage === 'sessions' && (
        <StudySessions
          subjects={settings.subjects}
          sessions={sessions}
          prefillSubject={prefillSubject}
          onAddSession={addSession}
          onEditSession={setEditingSession}
          onRequestDelete={setDeletingSession}
        />
      )}

      {activePage === 'diary' && (
        <DiaryAndTasks
          subjects={settings.subjects}
          tasks={tasks}
          diaryEntries={diaryEntries}
          onAddTask={addTask}
          onToggleTask={toggleTask}
          onUpdateTaskStatus={updateTaskStatus}
          onDeleteTask={deleteTask}
          onAddDiaryEntry={addDiaryEntry}
          onDeleteDiaryEntry={deleteDiaryEntry}
          onStartSprintFromTask={handleLogSubject}
        />
      )}

      {activePage === 'analytics' && (
        <Analytics
          sessions={sessions}
          weeklyProgress={weeklyProgress}
          subjectBreakdown={subjectBreakdown}
          dailyTrend7={dailyTrend7}
          dailyTrend14={dailyTrend14}
          weekOverWeek={weekOverWeek}
          streaks={streaks}
          onNavigate={handleNavigate}
        />
      )}

      {activePage === 'future' && (
        <PlanYourFuture
          settings={settings}
          sessions={sessions}
          weeklyProgress={weeklyProgress}
          subjectBreakdown={subjectBreakdown}
          weakestSubject={weakestSubject}
          tasks={tasks}
          diaryEntries={diaryEntries}
          onStartSprint={() => handleNavigate('sessions')}
        />
      )}

      {activePage === 'arena' && (
        <CompetitionArena
          sprintScores={sprintScores}
          weeklyStandings={weeklyStandings}
          schoolStandings={schoolStandings}
          onNavigate={handleNavigate}
        />
      )}

      {activePage === 'leaderboards' && (
        <Leaderboards
          weeklyStandings={weeklyStandings}
          allTimeStandings={allTimeStandings}
        />
      )}

      {activePage === 'challenges' && (
        <Challenges challenges={challenges} onNavigate={handleNavigate} />
      )}

      {activePage === 'achievements' && (
        <Achievements achievements={achievements} sprintScores={sprintScores} />
      )}

      {activePage === 'settings' && (
        <Settings
          settings={settings}
          sessionsCount={sessions.length}
          onUpdateWeeklyGoal={updateWeeklyGoal}
          onUpdateProfile={updateProfile}
          onAddSubject={addSubject}
          onRemoveSubject={removeSubject}
          onResetSubjects={resetSubjects}
          onUpdateExamCountdown={updateExamCountdown}
          onExportBackup={() => {
            const payload = {
              schemaVersion: 3,
              exportedAt: new Date().toISOString(),
              settings,
              sessions,
              tasks,
              diaryEntries,
              flashcards,
            };
            const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `studysprint-backup-${getTodayISO()}.json`;
            a.click();
            URL.revokeObjectURL(url);
          }}
          onImportBackup={(payload) => {
            if (!payload || typeof payload !== 'object' || !Array.isArray(payload.sessions)) {
              return false;
            }
            const uid = activeUser?.id;
            if (!uid) return false;
            const keys = getStorageKeys(uid);
            window.localStorage.setItem(keys.sessionsKey, JSON.stringify(payload.sessions));
            if (payload.settings) {
              window.localStorage.setItem(keys.settingsKey, JSON.stringify(payload.settings));
            }
            if (Array.isArray(payload.tasks)) {
              window.localStorage.setItem(keys.tasksKey, JSON.stringify(payload.tasks));
            }
            if (Array.isArray(payload.diaryEntries)) {
              window.localStorage.setItem(keys.diaryKey, JSON.stringify(payload.diaryEntries));
            }
            if (Array.isArray(payload.flashcards)) {
              window.localStorage.setItem(`studysprint_flashcards_${uid}`, JSON.stringify(payload.flashcards));
            }
            window.location.reload();
            return true;
          }}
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
            ? `Delete "${deletingSession.topic}" (${deletingSession.subject}, ${deletingSession.minutes} min)? Dashboard stats, XP, challenges, and alerts will update immediately.`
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

      <AuthModal
        isOpen={onboardingOpen}
        currentSettings={settings}
        onCompleteOnboarding={(profilePatch) => updateProfile(profilePatch)}
        onClose={() => setOnboardingOpen(false)}
      />

      <InteractiveGuide
        isOpen={guideOpen}
        explainMode={explainMode}
        onToggleExplainMode={() => setExplainMode((prev) => !prev)}
        onNavigate={handleNavigate}
        onClose={() => setGuideOpen(false)}
      />

      <CommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={handleNavigate}
        onOpenGuide={() => setGuideOpen(true)}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        theme={theme}
      />
    </AppShell>
  );
}

export default App;
