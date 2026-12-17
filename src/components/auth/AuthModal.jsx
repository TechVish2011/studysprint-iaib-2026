import { useEffect, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { ACADEMIC_TRACKS } from '../../services/auth';
import { StudySprintLogo } from '../common/StudySprintLogo';

export function AuthModal({
  isOpen,
  currentSettings,
  onCompleteOnboarding,
  onClose,
}) {
  const [name, setName] = useState(currentSettings?.studentName || '');
  const [schoolName, setSchoolName] = useState(currentSettings?.schoolName || '');
  const [trackId, setTrackId] = useState(ACADEMIC_TRACKS[0].id);
  const [weeklyGoalHours, setWeeklyGoalHours] = useState(
    String(currentSettings?.weeklyGoalHours || 14)
  );
  const [examTitle, setExamTitle] = useState(currentSettings?.examCountdown?.title || '');
  const [examDate, setExamDate] = useState(currentSettings?.examCountdown?.date || '');

  useEffect(() => {
    if (isOpen) {
      setName(currentSettings?.studentName && currentSettings.studentName !== 'Student' ? currentSettings.studentName : '');
      setSchoolName(currentSettings?.schoolName || '');
      setWeeklyGoalHours(String(currentSettings?.weeklyGoalHours || 14));
    }
  }, [isOpen, currentSettings?.studentName, currentSettings?.schoolName, currentSettings?.weeklyGoalHours]);

  if (!isOpen) return null;

  const selectedTrack =
    ACADEMIC_TRACKS.find((t) => t.id === trackId) || ACADEMIC_TRACKS[0];

  const handleSaveOnboarding = (e) => {
    e.preventDefault();
    const goalNum = Math.min(
      100,
      Math.max(1, Number(weeklyGoalHours) || selectedTrack.defaultGoalHours)
    );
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
      aria-labelledby="onboarding-modal-title"
    >
      <div className="modal-panel" style={{ maxWidth: 490 }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <StudySprintLogo size={32} showText={false} />
            <div>
              <h2 id="onboarding-modal-title" className="card-title">
                Personalize Your Study Profile
              </h2>
              <p className="card-subtitle">
                Tailors subjects, weekly targets, and Personalised AI Bots to your track.
              </p>
            </div>
          </div>
          <button type="button" className="icon-btn" aria-label="Close modal" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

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
              Save Profile &amp; Continue
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
