import { useEffect, useState } from 'react';
import { CheckCircle2, Plus, RotateCcw, X } from 'lucide-react';
import { validateSubjectName, validateWeeklyGoal } from '../utils/validation';

export function Settings({
  settings,
  leaderboardStatus,
  sharingLeaderboard,
  canPublish,
  sharingBusy,
  sharingError,
  onChangeLeaderboardSharing,
  onUpdateWeeklyGoal,
  onUpdateProfile,
  onAddSubject,
  onRemoveSubject,
  onResetSubjects,
  onUpdateExamCountdown,
}) {
  const [studentName, setStudentName] = useState(
    settings.studentName && settings.studentName !== 'Student' ? settings.studentName : ''
  );
  const [schoolName, setSchoolName] = useState(settings.schoolName || '');
  const [profileDirty, setProfileDirty] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  const [goalInput, setGoalInput] = useState(String(settings.weeklyGoalHours));
  const [goalDirty, setGoalDirty] = useState(false);
  const [goalError, setGoalError] = useState('');
  const [goalSaved, setGoalSaved] = useState(false);

  const [newSubject, setNewSubject] = useState('');
  const [subjectError, setSubjectError] = useState('');

  const [examTitle, setExamTitle] = useState(settings.examCountdown?.title || '');
  const [examDate, setExamDate] = useState(settings.examCountdown?.date || '');
  const [examSaved, setExamSaved] = useState(false);

  const sharingStatus = sharingError || (sharingBusy ? 'Saving sharing preference…'
    : leaderboardStatus === 'loading' ? 'Loading sharing preference…'
      : leaderboardStatus === 'offline' ? 'Connect to the internet to change sharing.'
        : leaderboardStatus !== 'ready' ? 'Leaderboard sharing is unavailable.'
          : sharingLeaderboard ? 'Your profile is visible to signed-in students.'
            : canPublish ? 'Your profile is private.' : 'Your profile is private. Waiting for account sync.');

  useEffect(() => {
    if (!goalDirty) {
      setGoalInput(String(settings.weeklyGoalHours));
    }
  }, [settings.weeklyGoalHours, goalDirty]);

  useEffect(() => {
    if (!profileDirty) {
      setStudentName(
        settings.studentName && settings.studentName !== 'Student' ? settings.studentName : ''
      );
      setSchoolName(settings.schoolName || '');
    }
  }, [settings.studentName, settings.schoolName, profileDirty]);

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    onUpdateProfile({
      studentName: studentName.trim() || 'Student',
      schoolName: schoolName.trim(),
    });
    setProfileDirty(false);
    setProfileSaved(true);
  };

  const handleGoalSubmit = (e) => {
    e.preventDefault();
    const res = validateWeeklyGoal(goalInput);
    if (!res.isValid) {
      setGoalError(res.error);
      setGoalSaved(false);
      return;
    }
    onUpdateWeeklyGoal(res.value);
    setGoalDirty(false);
    setGoalError('');
    setGoalSaved(true);
  };

  const handleAddSubject = (e) => {
    e.preventDefault();
    const res = validateSubjectName(newSubject, settings.subjects);
    if (!res.isValid) {
      setSubjectError(res.error);
      return;
    }
    onAddSubject(res.value);
    setNewSubject('');
    setSubjectError('');
  };

  const handleSaveExam = (e) => {
    e.preventDefault();
    onUpdateExamCountdown({
      title: examTitle.trim(),
      date: examDate,
    });
    setExamSaved(true);
  };

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Preferences</div>
          <h1 className="page-title">Settings</h1>
          <p className="page-description">
            Customize your profile, leaderboard sharing, weekly goal, subjects, and exam countdown.
          </p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Student Profile</h2>
              <p className="card-subtitle">
                Use a nickname and leave the school or team label blank if you prefer not to share it.
              </p>
            </div>
          </div>

          {profileSaved && (
            <div className="banner success" style={{ marginBottom: 14 }} role="status">
              <div className="banner-main">
                <CheckCircle2 size={17} />
                <span>Profile preferences saved.</span>
              </div>
            </div>
          )}

          <form onSubmit={handleProfileSubmit} className="stack" style={{ gap: 12 }}>
            <div className="field">
              <label className="field-label" htmlFor="student-name-input">
                Display name
              </label>
              <input
                id="student-name-input"
                type="text"
                className="input"
                placeholder="Your display name"
                maxLength={40}
                value={studentName}
                onChange={(e) => {
                  setStudentName(e.target.value);
                  setProfileDirty(true);
                  setProfileSaved(false);
                }}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="school-name-input">
                School or team label
              </label>
              <input
                id="school-name-input"
                type="text"
                className="input"
                placeholder="e.g., Delhi Public School"
                maxLength={50}
                value={schoolName}
                onChange={(e) => {
                  setSchoolName(e.target.value);
                  setProfileDirty(true);
                  setProfileSaved(false);
                }}
              />
            </div>
            <div>
              <button type="submit" className="btn btn-primary">
                Save Profile
              </button>
            </div>
          </form>
          <div className="field" style={{ marginTop: 16 }}>
            <label className="field-label">
              <input
                type="checkbox"
                checked={sharingLeaderboard}
                disabled={sharingBusy || leaderboardStatus !== 'ready' || (!sharingLeaderboard && !canPublish)}
                onChange={(event) => onChangeLeaderboardSharing(event.target.checked)}
                aria-describedby="leaderboard-sharing-description leaderboard-sharing-status"
              />{' '}
              Share my leaderboard profile
            </label>
            <span id="leaderboard-sharing-description" className="field-hint">
              Shares your saved display name, school or team label, XP, study minutes, and streak with signed-in students. Never shares your notes, email, or study history.
            </span>
            <span id="leaderboard-sharing-status" role="status" className={sharingError ? 'field-error' : 'field-hint'}>
              {sharingStatus}
            </span>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Weekly Study Goal</h2>
              <p className="card-subtitle">
                Applied across the rolling 7-day dashboard, Recovery Mode, and target alerts.
              </p>
            </div>
          </div>

          {goalSaved && (
            <div className="banner success" style={{ marginBottom: 14 }} role="status">
              <div className="banner-main">
                <CheckCircle2 size={17} />
                <span>Weekly study goal updated to {settings.weeklyGoalHours} hours.</span>
              </div>
            </div>
          )}

          <form onSubmit={handleGoalSubmit} noValidate>
            <div className="field">
              <label className="field-label" htmlFor="weekly-goal-hours">
                Weekly target (hours)
              </label>
              <div style={{ display: 'flex', gap: 10 }}>
                <input
                  id="weekly-goal-hours"
                  type="number"
                  min={1}
                  max={100}
                  step={0.5}
                  className={`input ${goalError ? 'has-error' : ''}`}
                  value={goalInput}
                  onChange={(e) => {
                    setGoalInput(e.target.value);
                    setGoalDirty(true);
                    setGoalError('');
                    setGoalSaved(false);
                  }}
                />
                <button type="submit" className="btn btn-primary">
                  Save Goal
                </button>
              </div>
              {goalError && <span className="field-error">{goalError}</span>}
              <span className="field-hint">Recommended: 10–25 hours depending on exam load.</span>
            </div>
          </form>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Subject Management</h2>
              <p className="card-subtitle">
                Add custom subjects or remove subjects you do not study.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onResetSubjects}
            >
              <RotateCcw size={14} />
              Reset defaults
            </button>
          </div>

          <form onSubmit={handleAddSubject} style={{ marginBottom: 16 }} noValidate>
            <div className="field">
              <label className="field-label" htmlFor="new-subject-input">
                Add custom subject
              </label>
              <div style={{ display: 'flex', gap: 10 }}>
                <input
                  id="new-subject-input"
                  type="text"
                  className={`input ${subjectError ? 'has-error' : ''}`}
                  placeholder="e.g., Physics, Economics, Coding"
                  value={newSubject}
                  onChange={(e) => {
                    setNewSubject(e.target.value);
                    setSubjectError('');
                  }}
                />
                <button type="submit" className="btn btn-primary" style={{ flexShrink: 0 }}>
                  <Plus size={16} strokeWidth={2.5} aria-hidden="true" style={{ flexShrink: 0 }} />
                  Add
                </button>
              </div>
              {subjectError && <span className="field-error">{subjectError}</span>}
            </div>
          </form>

          <div className="subject-list">
            {settings.subjects.map((subj) => (
              <span key={subj} className="subject-chip">
                <span>{subj}</span>
                {settings.subjects.length > 1 && (
                  <button
                    type="button"
                    className="subject-chip-remove"
                    aria-label={`Remove ${subj}`}
                    onClick={() => onRemoveSubject(subj)}
                  >
                    <X size={14} />
                  </button>
                )}
              </span>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Exam Countdown (Optional)</h2>
              <p className="card-subtitle">
                Display a lightweight countdown banner on your Overview dashboard.
              </p>
            </div>
          </div>

          {examSaved && (
            <div className="banner success" style={{ marginBottom: 14 }} role="status">
              <div className="banner-main">
                <CheckCircle2 size={17} />
                <span>Exam countdown saved.</span>
              </div>
            </div>
          )}

          <form onSubmit={handleSaveExam} className="stack" style={{ gap: 12 }}>
            <div className="field">
              <label className="field-label" htmlFor="exam-title">
                Exam or milestone name
              </label>
              <input
                id="exam-title"
                type="text"
                className="input"
                placeholder="e.g., Term Finals"
                value={examTitle}
                onChange={(e) => {
                  setExamTitle(e.target.value);
                  setExamSaved(false);
                }}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="exam-date">
                Target date
              </label>
              <input
                id="exam-date"
                type="date"
                className="input"
                value={examDate}
                onChange={(e) => {
                  setExamDate(e.target.value);
                  setExamSaved(false);
                }}
              />
            </div>
            <div className="header-actions">
              <button type="submit" className="btn btn-secondary">
                Save Countdown
              </button>
              {(examTitle || examDate) && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setExamTitle('');
                    setExamDate('');
                    onUpdateExamCountdown({ title: '', date: '' });
                    setExamSaved(false);
                  }}
                >
                  Clear
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

    </div>
  );
}
