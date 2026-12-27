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
import { StudyHub } from './pages/StudyHub';
import { StudyRooms } from './pages/StudyRooms';
import { StudySessions } from './pages/StudySessions';
import { StudyToolkit } from './pages/StudyToolkit';
import { getActiveUser, isAuthAvailable, logoutAccount, subscribeToAuth } from './services/auth';
import { generateStarterTasks } from './services/dailyPlan';
import { importAndroidFocusSessions } from './services/cloudSync';
import { getTodayISO } from './utils/dates';
import { parseAndroidFocusSessions } from './utils/validation';

export function App() {
  const [activeUser, setActiveUser] = useState(() => isAuthAvailable() ? undefined : getActiveUser());
  const [onboardingUserId, setOnboardingUserId] = useState(null);
  const [signupSharingUserId, setSignupSharingUserId] = useState(null);

  useEffect(() => subscribeToAuth(setActiveUser, () => setActiveUser(null)), []);

  if (activeUser === undefined) return <main role="status">Restoring your session…</main>;

  if (!activeUser) {
    return (
      <LandingPage
        onAuthSuccess={(user, isNew, shareOnSignup) => {
          setActiveUser(user);
          setOnboardingUserId(isNew ? user.id : null);
          setSignupSharingUserId(isNew && shareOnSignup ? user.id : null);
        }}
      />
    );
  }

  return (
    <StudySprintDashboard
      key={activeUser.id}
      activeUser={activeUser}
      onboardingOpen={onboardingUserId === activeUser.id}
      shareOnSignup={signupSharingUserId === activeUser.id}
      onOpenOnboarding={() => setOnboardingUserId(activeUser.id)}
      onCloseOnboarding={() => setOnboardingUserId(null)}
      onLogout={async () => {
        await logoutAccount();
        setActiveUser((user) => user?.id === activeUser.id ? null : user);
        setOnboardingUserId(null);
        setSignupSharingUserId(null);
      }}
    />
  );
}

function StudySprintDashboard({ activeUser, onboardingOpen, shareOnSignup, onOpenOnboarding, onCloseOnboarding, onLogout }) {
  const [guideOpen, setGuideOpen] = useState(false);
  const [explainMode, setExplainMode] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [theme, setTheme] = useState(() => window.localStorage.getItem('studysprint_theme') || 'light');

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
    diaryEntries,
    tasks,
    flashcards,
    backlogChapters,
    backlogRescuePlan,
    mistakes,
    corruptionNotice,
    dismissCorruptionNotice,
    syncNotice,
    cloudReady,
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
    todayPlan,
    recoveryPlan,
    challenges,
    achievements,
    sprintScores,
    weeklyStandings,
    allTimeStandings,
    schoolStandings,
    leaderboardStatus,
    sharingLeaderboard,
    canPublish,
    sharingBusy,
    sharingError,
    setLeaderboardSharing,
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
    addBacklogChapter,
    toggleBacklogChapter,
    logBacklogProgress,
    deleteBacklogChapter,
    addMistake,
    toggleMistakeMastered,
    deleteMistake,
  } = useStudySprint(activeUser, shareOnSignup);

  const [activePage, setActivePage] = useState('overview');
  const [prefillSubject, setPrefillSubject] = useState('');
  const [editingSession, setEditingSession] = useState(null);
  const [deletingSession, setDeletingSession] = useState(null);
  const [androidSprints, setAndroidSprints] = useState([]);
  const [androidSyncBusy, setAndroidSyncBusy] = useState(false);
  const [androidSyncNotice, setAndroidSyncNotice] = useState('');

  useEffect(() => {
    const bridge = window.StudySprintSprints;
    if (!bridge) return undefined;
    const requestSprints = () => {
      if (!document.hidden) bridge.postMessage(JSON.stringify({ action: 'list' }));
    };
    bridge.onmessage = (event) => setAndroidSprints(parseAndroidFocusSessions(event.data));
    requestSprints();
    document.addEventListener('visibilitychange', requestSprints);
    return () => {
      bridge.onmessage = null;
      document.removeEventListener('visibilitychange', requestSprints);
    };
  }, []);

  const syncAndroidSprints = async () => {
    if (!cloudReady || androidSyncBusy || !androidSprints.length) return;
    setAndroidSyncBusy(true);
    setAndroidSyncNotice('');
    try {
      await importAndroidFocusSessions(activeUser.id, androidSprints);
      window.StudySprintSprints.postMessage(JSON.stringify({
        action: 'acknowledge',
        ids: androidSprints.map((session) => session.id),
      }));
      setAndroidSyncNotice('Android focus sessions synced to this account.');
    } catch {
      setAndroidSyncNotice('Could not finish syncing. Your Android focus sessions are safe to retry.');
    } finally {
      setAndroidSyncBusy(false);
    }
  };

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
      onLogout={onLogout}
    >
      {syncNotice && (
        <div className="banner warning" style={{ marginBottom: 18 }} role="status">
          {syncNotice}
        </div>
      )}

      {(androidSprints.length > 0 || androidSyncNotice) && (
        <div className="banner info" style={{ marginBottom: 18 }}>
          <div className="banner-main" role="status">
            {androidSyncNotice || `${androidSprints.length} offline Android focus sessions ready to sync to this account.`}
          </div>
          {androidSprints.length > 0 && (
            <button type="button" className="btn btn-secondary btn-sm" disabled={!cloudReady || androidSyncBusy} onClick={syncAndroidSprints}>
              {androidSyncBusy ? 'Syncing…' : 'Sync Android sessions'}
            </button>
          )}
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
          flashcards={flashcards}
          todayPlan={todayPlan}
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
          onOpenOnboarding={onOpenOnboarding}
          onOpenGuide={() => setGuideOpen(true)}
          onQuickAddTask={(taskObj) => addTask({ ...taskObj, dueDate: getTodayISO() })}
          onAutoLogSession={addSession}
          onAutoCreateFlashcard={addFlashcard}
          onLogBacklogProgress={logBacklogProgress}
        />
      )}

      {activePage === 'hub' && (
        <StudyHub
          settings={settings}
          backlogChapters={backlogChapters}
          backlogRescuePlan={backlogRescuePlan}
          mistakes={mistakes}
          onAddBacklogChapter={addBacklogChapter}
          onToggleBacklogChapter={toggleBacklogChapter}
          onDeleteBacklogChapter={deleteBacklogChapter}
          onAddMistake={addMistake}
          onToggleMistakeMastered={toggleMistakeMastered}
          onDeleteMistake={deleteMistake}
          onAddFlashcard={addFlashcard}
          onStartSprint={handleLogSubject}
        />
      )}

      {activePage === 'toolkit' && (
        <StudyToolkit onAddFlashcard={addFlashcard} />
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
          onAddSubject={addSubject}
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

      {activePage === 'rooms' && (
        <StudyRooms
          studentName={settings.studentName}
          subjects={settings.subjects}
        />
      )}

      {activePage === 'leaderboards' && (
        <Leaderboards
          weeklyStandings={weeklyStandings}
          allTimeStandings={allTimeStandings}
          status={leaderboardStatus}
          onOpenSettings={() => handleNavigate('settings')}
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
          leaderboardStatus={leaderboardStatus}
          sharingLeaderboard={sharingLeaderboard}
          canPublish={canPublish}
          sharingBusy={sharingBusy}
          sharingError={sharingError}
          onChangeLeaderboardSharing={setLeaderboardSharing}
          onUpdateWeeklyGoal={updateWeeklyGoal}
          onUpdateProfile={updateProfile}
          onAddSubject={addSubject}
          onRemoveSubject={removeSubject}
          onResetSubjects={resetSubjects}
          onUpdateExamCountdown={updateExamCountdown}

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
        onCompleteOnboarding={(profilePatch) => {
          updateProfile(profilePatch);
          if (tasks.length === 0) {
            generateStarterTasks(profilePatch, getTodayISO()).forEach((starter) => addTask(starter));
          }
        }}
        onClose={onCloseOnboarding}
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
