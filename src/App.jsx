import { useState } from 'react';
import { AlertTriangle, Award, X } from 'lucide-react';
import { AuthModal } from './components/auth/AuthModal';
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
import { Settings } from './pages/Settings';
import { StudySessions } from './pages/StudySessions';
import { getActiveUser, logoutAccount } from './services/auth';

export function App() {
  const [activeUser, setActiveUser] = useState(() => getActiveUser());
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [explainMode, setExplainMode] = useState(false);

  const {
    sessions,
    settings,
    diaryEntries,
    tasks,
    corruptionNotice,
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
    deleteTask,
    addDiaryEntry,
    deleteDiaryEntry,
    clearAllData,
  } = useStudySprint(activeUser);

  const [activePage, setActivePage] = useState('overview');
  const [prefillSubject, setPrefillSubject] = useState('');
  const [editingSession, setEditingSession] = useState(null);
  const [deletingSession, setDeletingSession] = useState(null);

  // Strict login gate: deny dashboard access until authenticated
  if (!activeUser) {
    return (
      <LandingPage
        onAuthSuccess={(user, isNew) => {
          setActiveUser(user);
          setActivePage('overview');
          if (isNew) {
            setOnboardingOpen(true);
          }
        }}
      />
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
      onLogout={() => {
        logoutAccount();
        setActiveUser(null);
        setExplainMode(false);
        setGuideOpen(false);
      }}
    >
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
        />
      )}

      {activePage === 'learning' && (
        <MyLearning
          sessions={sessions}
          settings={settings}
          diaryEntries={diaryEntries}
          tasks={tasks}
          weeklyProgress={weeklyProgress}
          weakestSubject={weakestSubject}
          alerts={alerts}
          revisionPriorities={revisionPriorities}
          subjectBreakdown={subjectBreakdown}
          recoveryPlan={recoveryPlan}
          onLogSubject={handleLogSubject}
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
          onDeleteTask={deleteTask}
          onAddDiaryEntry={addDiaryEntry}
          onDeleteDiaryEntry={deleteDiaryEntry}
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
    </AppShell>
  );
}

export default App;
