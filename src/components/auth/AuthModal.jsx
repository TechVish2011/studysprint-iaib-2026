import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Sparkles, X } from 'lucide-react';
import { ACADEMIC_TRACKS } from '../../services/auth';
import { StudySprintLogo } from '../common/StudySprintLogo';

const DAILY_TIME_OPTIONS = [45, 60, 90, 120, 180];

const PREFERRED_TIME_OPTIONS = [
  { id: 'morning', label: 'Morning', sub: '6–10 AM' },
  { id: 'afternoon', label: 'Afternoon', sub: '12–4 PM' },
  { id: 'evening', label: 'Evening', sub: '5–9 PM' },
  { id: 'night', label: 'Late Night', sub: '9 PM+' },
];

const GOAL_OPTIONS = [
  { id: 'exams', label: 'Ace Exams' },
  { id: 'consistency', label: 'Daily Habit' },
  { id: 'catchup', label: 'Catch Up Backlog' },
  { id: 'deep', label: 'Deep Mastery' },
];

export function AuthModal({
  isOpen,
  currentSettings,
  onCompleteOnboarding,
  onClose,
}) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState(currentSettings?.studentName || '');
  const [schoolName, setSchoolName] = useState(currentSettings?.schoolName || '');
  const [trackId, setTrackId] = useState(ACADEMIC_TRACKS[0].id);
  const [weeklyGoalHours, setWeeklyGoalHours] = useState(
    String(currentSettings?.weeklyGoalHours || 14)
  );
  const [examTitle, setExamTitle] = useState(currentSettings?.examCountdown?.title || '');
  const [examDate, setExamDate] = useState(currentSettings?.examCountdown?.date || '');

  const [weakSubjects, setWeakSubjects] = useState(currentSettings?.weakSubjects || []);
  const [dailyStudyMinutes, setDailyStudyMinutes] = useState(
    currentSettings?.dailyStudyMinutes || 90
  );
  const [preferredTime, setPreferredTime] = useState(
    currentSettings?.preferredTime || 'evening'
  );
  const [studyGoal, setStudyGoal] = useState(currentSettings?.studyGoal || 'exams');

  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setStep(1);
      setName(
        currentSettings?.studentName && currentSettings.studentName !== 'Student'
          ? currentSettings.studentName
          : ''
      );
      setSchoolName(currentSettings?.schoolName || '');
      const matchedTrack = ACADEMIC_TRACKS.find(
        (t) => t.label === currentSettings?.academicTrack
      );
      if (matchedTrack) setTrackId(matchedTrack.id);
      setWeeklyGoalHours(String(currentSettings?.weeklyGoalHours || 14));
      setExamTitle(currentSettings?.examCountdown?.title || '');
      setExamDate(currentSettings?.examCountdown?.date || '');
      setWeakSubjects(Array.isArray(currentSettings?.weakSubjects) ? currentSettings.weakSubjects : []);
      setDailyStudyMinutes(currentSettings?.dailyStudyMinutes || 90);
      setPreferredTime(currentSettings?.preferredTime || 'evening');
      setStudyGoal(currentSettings?.studyGoal || 'exams');
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, currentSettings]);

  if (!isOpen) return null;

  const selectedTrack =
    ACADEMIC_TRACKS.find((t) => t.id === trackId) || ACADEMIC_TRACKS[0];
  const selectableSubjects = selectedTrack.subjects.filter((s) => s !== 'Other');

  const toggleWeakSubject = (subject) => {
    setWeakSubjects((prev) =>
      prev.includes(subject)
        ? prev.filter((s) => s !== subject)
        : prev.length < 3
          ? [...prev, subject]
          : prev
    );
  };

  const handleSaveOnboarding = (e) => {
    e.preventDefault();
    const goalNum = Math.min(
      100,
      Math.max(1, Number(weeklyGoalHours) || selectedTrack.defaultGoalHours)
    );
    const validWeak = weakSubjects.filter((s) => selectedTrack.subjects.includes(s));

    onCompleteOnboarding({
      studentName: name.trim() || currentSettings?.studentName || 'Student',
      schoolName: schoolName.trim(),
      academicTrack: selectedTrack.label,
      subjects: [...selectedTrack.subjects],
      weakSubjects: validWeak,
      dailyStudyMinutes,
      preferredTime,
      studyGoal,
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
      <div className="modal-panel" style={{ maxWidth: 510 }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <StudySprintLogo size={32} showText={false} />
            <div>
              <h2 id="onboarding-modal-title" className="card-title">
                Personalize StudySprint ({step}/2)
              </h2>
              <p className="card-subtitle">
                {step === 1
                  ? 'Tell us your track and target exam to tailor your dashboard.'
                  : 'Pick your toughest subjects and daily routine so we build Today’s Plan for you.'}
              </p>
            </div>
          </div>
          <button type="button" className="icon-btn" aria-label="Close modal" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSaveOnboarding} className="stack" style={{ gap: 14 }}>
          {step === 1 ? (
            <>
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
                    if (found) {
                      setWeeklyGoalHours(String(found.defaultGoalHours));
                      setWeakSubjects((prev) => prev.filter((s) => found.subjects.includes(s)));
                    }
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
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setStep(2)}
                >
                  Next: Customize Plan
                  <ArrowRight size={15} />
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="field">
                <span className="field-label">
                  Which subjects feel toughest right now? (Pick up to 3)
                </span>
                <div className="preset-row" style={{ flexWrap: 'wrap', gap: 6 }}>
                  {selectableSubjects.map((subject) => {
                    const active = weakSubjects.includes(subject);
                    return (
                      <button
                        key={subject}
                        type="button"
                        className={`preset-chip ${active ? 'active' : ''}`}
                        onClick={() => toggleWeakSubject(subject)}
                      >
                        {subject}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="field">
                <span className="field-label">
                  Realistic daily study time
                </span>
                <div className="preset-row" style={{ flexWrap: 'wrap', gap: 6 }}>
                  {DAILY_TIME_OPTIONS.map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      className={`preset-chip ${dailyStudyMinutes === mins ? 'active' : ''}`}
                      onClick={() => {
                        setDailyStudyMinutes(mins);
                        setWeeklyGoalHours(String(Math.round(((mins * 6) / 60) * 2) / 2));
                      }}
                    >
                      {mins >= 60 ? `${mins / 60}h` : `${mins}m`} / day
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <span className="field-label">Best time for you to study</span>
                <div className="preset-row" style={{ flexWrap: 'wrap', gap: 6 }}>
                  {PREFERRED_TIME_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`preset-chip ${preferredTime === opt.id ? 'active' : ''}`}
                      onClick={() => setPreferredTime(opt.id)}
                    >
                      {opt.label} ({opt.sub})
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <span className="field-label">Main goal right now</span>
                <div className="preset-row" style={{ flexWrap: 'wrap', gap: 6 }}>
                  {GOAL_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`preset-chip ${studyGoal === opt.id ? 'active' : ''}`}
                      onClick={() => setStudyGoal(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="modal-actions" style={{ justifyContent: 'space-between' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setStep(1)}
                >
                  <ArrowLeft size={15} />
                  Back
                </button>
                <button type="submit" className="btn btn-primary">
                  <Sparkles size={15} />
                  Build My Daily Plan
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
