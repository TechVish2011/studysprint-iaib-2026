import { useEffect, useState } from 'react';
import { CheckCircle2, Download, Plus, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { validateSubjectName, validateWeeklyGoal } from '../utils/validation';

export function Settings({
  settings,
  sessionsCount,
  onUpdateWeeklyGoal,
  onUpdateProfile,
  onAddSubject,
  onRemoveSubject,
  onResetSubjects,
  onUpdateExamCountdown,
  onExportBackup,
  onImportBackup,
  onClearAllData,
}) {
  const [importError, setImportError] = useState('');
  const [studentName, setStudentName] = useState(settings.studentName || 'Alex Morgan');
  const [schoolName, setSchoolName] = useState(settings.schoolName || 'Summit Prep');
  const [shareOnLeaderboard, setShareOnLeaderboard] = useState(
    Boolean(settings.shareOnLeaderboard)
  );
  const [profileSaved, setProfileSaved] = useState(false);

  const [goalInput, setGoalInput] = useState(String(settings.weeklyGoalHours));
  const [goalError, setGoalError] = useState('');
  const [goalSaved, setGoalSaved] = useState(false);

  const [newSubject, setNewSubject] = useState('');
  const [subjectError, setSubjectError] = useState('');

  const [examTitle, setExamTitle] = useState(settings.examCountdown?.title || '');
  const [examDate, setExamDate] = useState(settings.examCountdown?.date || '');
  const [examSaved, setExamSaved] = useState(false);

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  useEffect(() => {
    setGoalInput(String(settings.weeklyGoalHours));
    setStudentName(settings.studentName || 'Alex Morgan');
    setSchoolName(settings.schoolName || 'Summit Prep');
    setShareOnLeaderboard(Boolean(settings.shareOnLeaderboard));
  }, [
    settings.weeklyGoalHours,
    settings.studentName,
    settings.schoolName,
    settings.shareOnLeaderboard,
  ]);

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    onUpdateProfile({
      studentName: studentName.trim() || 'Alex Morgan',
      schoolName: schoolName.trim() || 'Summit Prep',
      shareOnLeaderboard,
    });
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
            Customize your profile, privacy, weekly goal, and study preferences.
          </p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Student Profile &amp; Privacy</h2>
              <p className="card-subtitle">
                Your profile stays private unless you choose to appear on the shared leaderboard.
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
                maxLength={40}
                value={studentName}
                onChange={(e) => {
                  setStudentName(e.target.value);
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
                maxLength={50}
                value={schoolName}
                onChange={(e) => {
                  setSchoolName(e.target.value);
                  setProfileSaved(false);
                }}
              />
            </div>
            <label className="field-hint" style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
              <input
                type="checkbox"
                checked={shareOnLeaderboard}
                onChange={(e) => {
                  setShareOnLeaderboard(e.target.checked);
                  setProfileSaved(false);
                }}
              />
              <span>
                Share my display name, school label, and study scores with signed-in StudySprint
                users. My email and study notes are not shared.
              </span>
            </label>
            <div>
              <button type="submit" className="btn btn-primary">
                Save Profile
              </button>
            </div>
          </form>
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
                <button type="submit" className="btn btn-primary">
                  <Plus size={16} />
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

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Account Storage</h2>
            <p className="card-subtitle">
              {sessionsCount} saved sessions. Account data syncs through your private Firebase account;
              this browser also keeps a local copy for offline use.
            </p>
          </div>
        </div>

        <div className="header-actions">
          {onExportBackup && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onExportBackup}
            >
              <Download size={16} />
              Export JSON Backup
            </button>
          )}
          {onImportBackup && (
            <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
              <Upload size={16} />
              Import JSON Backup
              <input
                type="file"
                accept="application/json,.json"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    try {
                      const parsed = JSON.parse(String(reader.result || '{}'));
                      const ok = onImportBackup(parsed);
                      if (!ok) setImportError('Invalid StudySprint JSON backup file.');
                    } catch {
                      setImportError('Could not parse JSON backup file.');
                    }
                  };
                  reader.readAsText(file);
                }}
              />
            </label>
          )}
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => setConfirmClearOpen(true)}
          >
            <Trash2 size={16} />
            Reset Account Data
          </button>
        </div>
        {importError && (
          <p className="field-error" style={{ marginTop: 10 }}>{importError}</p>
        )}
      </div>

      <ConfirmModal
        isOpen={confirmClearOpen}
        title="Reset all saved data?"
        message="This will permanently remove all recorded study sessions and restore default settings in this browser."
        confirmLabel="Reset Everything"
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          onClearAllData();
          setConfirmClearOpen(false);
        }}
      />
    </div>
  );
}
