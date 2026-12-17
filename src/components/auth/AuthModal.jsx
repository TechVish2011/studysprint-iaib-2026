import { useState } from 'react';
import { BookOpen, GraduationCap, Sparkles, UserCheck, X } from 'lucide-react';
import {
  ACADEMIC_TRACKS,
  continueAsGuest,
  loginAccount,
  registerAccount,
} from '../../services/auth';

export function AuthModal({
  isOpen,
  initialMode = 'login',
  currentSettings,
  onAuthSuccess,
  onCompleteOnboarding,
  onClose,
}) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'signup' | 'onboarding'
  const [name, setName] = useState(currentSettings?.studentName || '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  // Onboarding fields
  const [schoolName, setSchoolName] = useState(currentSettings?.schoolName || '');
  const [trackId, setTrackId] = useState(ACADEMIC_TRACKS[0].id);
  const [weeklyGoalHours, setWeeklyGoalHours] = useState(
    String(currentSettings?.weeklyGoalHours || 14)
  );
  const [examTitle, setExamTitle] = useState(currentSettings?.examCountdown?.title || '');
  const [examDate, setExamDate] = useState(currentSettings?.examCountdown?.date || '');

  if (!isOpen) return null;

  const selectedTrack =
    ACADEMIC_TRACKS.find((t) => t.id === trackId) || ACADEMIC_TRACKS[0];

  const handleLogin = (e) => {
    e.preventDefault();
    const res = loginAccount({ email, password });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError('');
    onAuthSuccess(res.user);
    onClose();
  };

  const handleSignup = (e) => {
    e.preventDefault();
    const res = registerAccount({ name, email, password });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError('');
    onAuthSuccess(res.user);
    setMode('onboarding');
  };

  const handleGuest = () => {
    const guest = continueAsGuest(name.trim() || 'Student');
    onAuthSuccess(guest);
    setMode('onboarding');
  };

  const handleSaveOnboarding = (e) => {
    e.preventDefault();
    const goalNum = Math.min(100, Math.max(1, Number(weeklyGoalHours) || selectedTrack.defaultGoalHours));
    onCompleteOnboarding({
      studentName: name.trim() || currentSettings?.studentName || 'Student',
      schoolName: schoolName.trim() || 'Independent',
      academicTrack: selectedTrack.label,
      subjects: [...selectedTrack.subjects],
      weeklyGoalHours: goalNum,
      examCountdown: {
        title: examTitle.trim(),
        date: examDate,
      },
      onboardingCompleted: true,
    });
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="modal-panel" style={{ maxWidth: 480 }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="brand-mark" style={{ width: 32, height: 32 }}>
              {mode === 'onboarding' ? <GraduationCap size={17} /> : <BookOpen size={17} />}
            </div>
            <div>
              <h2 id="auth-modal-title" className="card-title">
                {mode === 'login'
                  ? 'Sign in to StudySprint'
                  : mode === 'signup'
                    ? 'Create Student Account'
                    : 'Personalize Your Study Profile'}
              </h2>
              <p className="card-subtitle">
                {mode === 'onboarding'
                  ? 'Tell StudySprint AI about your goals so plans & subjects fit you.'
                  : 'Sync your personal study logs locally per account, or continue as Guest.'}
              </p>
            </div>
          </div>
          <button type="button" className="icon-btn" aria-label="Close modal" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {mode !== 'onboarding' && (
          <div className="tabs-bar" style={{ marginBottom: 16 }}>
            <button
              type="button"
              className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`tab-btn ${mode === 'signup' ? 'active' : ''}`}
              onClick={() => {
                setMode('signup');
                setError('');
              }}
            >
              Create Account
            </button>
            <button
              type="button"
              className="tab-btn"
              onClick={() => {
                setMode('onboarding');
                setError('');
              }}
            >
              Customize Profile
            </button>
          </div>
        )}

        {error && (
          <div className="banner danger" style={{ marginBottom: 14 }} role="alert">
            <span>{error}</span>
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="stack" style={{ gap: 12 }}>
            <div className="field">
              <label className="field-label" htmlFor="auth-login-email">
                Email address
              </label>
              <input
                id="auth-login-email"
                type="email"
                className="input"
                placeholder="student@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="auth-login-password">
                Password
              </label>
              <input
                id="auth-login-password"
                type="password"
                className="input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <div className="modal-actions" style={{ justifyContent: 'space-between', marginTop: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={handleGuest}>
                <UserCheck size={15} />
                Continue as Guest
              </button>
              <button type="submit" className="btn btn-primary">
                Sign In
              </button>
            </div>
          </form>
        )}

        {mode === 'signup' && (
          <form onSubmit={handleSignup} className="stack" style={{ gap: 12 }}>
            <div className="field">
              <label className="field-label" htmlFor="auth-signup-name">
                Full name
              </label>
              <input
                id="auth-signup-name"
                type="text"
                className="input"
                placeholder="e.g., Vishnu Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="auth-signup-email">
                Email address
              </label>
              <input
                id="auth-signup-email"
                type="email"
                className="input"
                placeholder="student@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="auth-signup-password">
                Password (min 6 characters)
              </label>
              <input
                id="auth-signup-password"
                type="password"
                className="input"
                placeholder="Create a password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <div className="modal-actions" style={{ justifyContent: 'space-between', marginTop: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={handleGuest}>
                Continue as Guest
              </button>
              <button type="submit" className="btn btn-primary">
                Create & Personalize
              </button>
            </div>
          </form>
        )}

        {mode === 'onboarding' && (
          <form onSubmit={handleSaveOnboarding} className="stack" style={{ gap: 12 }}>
            <div className="form-grid">
              <div className="field">
                <label className="field-label" htmlFor="onb-name">
                  Your Name
                </label>
                <input
                  id="onb-name"
                  type="text"
                  className="input"
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="onb-school">
                  School / Institute
                </label>
                <input
                  id="onb-school"
                  type="text"
                  className="input"
                  placeholder="e.g., Delhi Public School"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="onb-track">
                Academic Track (auto-sets your subjects)
              </label>
              <select
                id="onb-track"
                className="select"
                value={trackId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setTrackId(nextId);
                  const found = ACADEMIC_TRACKS.find((t) => t.id === nextId);
                  if (found) setWeeklyGoalHours(String(found.defaultGoalHours));
                }}
              >
                {ACADEMIC_TRACKS.map((track) => (
                  <option key={track.id} value={track.id}>
                    {track.label}
                  </option>
                ))}
              </select>
              <span className="field-hint">
                Subjects: {selectedTrack.subjects.join(', ')}
              </span>
            </div>

            <div className="form-grid">
              <div className="field">
                <label className="field-label" htmlFor="onb-goal">
                  Weekly Goal (hours)
                </label>
                <input
                  id="onb-goal"
                  type="number"
                  min={1}
                  max={100}
                  step={0.5}
                  className="input"
                  value={weeklyGoalHours}
                  onChange={(e) => setWeeklyGoalHours(e.target.value)}
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="onb-exam-date">
                  Target Exam Date (optional)
                </label>
                <input
                  id="onb-exam-date"
                  type="date"
                  className="input"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="onb-exam-title">
                Target Exam Name (optional)
              </label>
              <input
                id="onb-exam-title"
                type="text"
                className="input"
                placeholder="e.g., Board Exams 2027, JEE Main"
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
              />
            </div>

            <div className="modal-actions">
              <button type="submit" className="btn btn-primary">
                <Sparkles size={15} />
                Save Profile & Start Studying
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
