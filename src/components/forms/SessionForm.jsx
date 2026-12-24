import { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Plus } from 'lucide-react';
import { ALL_SUBJECT_SUGGESTIONS } from '../../data/studyReferenceData';
import { getTodayISO } from '../../utils/dates';
import { validateSessionInput } from '../../utils/validation';

const CONFIDENCE_OPTIONS = [
  { value: 1, label: 'Very low' },
  { value: 2, label: 'Low' },
  { value: 3, label: 'Okay' },
  { value: 4, label: 'Good' },
  { value: 5, label: 'Strong' },
];

const MINUTE_PRESETS = [25, 45, 60, 90];

export function SessionForm({
  subjects,
  existingSessions,
  initialValues = null,
  editingId = null,
  prefillSubject = '',
  prefillMinutes = '',
  onSubmit,
  onCancel = null,
  onAddSubject = null,
  submitLabel = 'Save Study Session',
}) {
  const buildDefaultState = () => ({
    date: initialValues?.date || getTodayISO(),
    subject: initialValues?.subject || prefillSubject || subjects[0] || '',
    topic: initialValues?.topic || '',
    minutes:
      initialValues?.minutes !== undefined
        ? String(initialValues.minutes)
        : prefillMinutes
          ? String(prefillMinutes)
          : '',
    confidence: initialValues?.confidence ?? 3,
  });

  const [form, setForm] = useState(buildDefaultState);
  const [errors, setErrors] = useState({});
  const [successMsg, setSuccessMsg] = useState('');
  const [addingCustom, setAddingCustom] = useState(false);
  const [customSubject, setCustomSubject] = useState('');

  useEffect(() => {
    if (initialValues) {
      setForm({
        date: initialValues.date,
        subject: initialValues.subject,
        topic: initialValues.topic,
        minutes: String(initialValues.minutes),
        confidence: initialValues.confidence,
      });
      setErrors({});
      setSuccessMsg('');
    }
  }, [initialValues]);

  useEffect(() => {
    if (!initialValues && prefillSubject) {
      setForm((prev) => ({ ...prev, subject: prefillSubject }));
    }
  }, [prefillSubject, initialValues]);

  useEffect(() => {
    if (!initialValues && prefillMinutes) {
      setForm((prev) => ({ ...prev, minutes: String(prefillMinutes) }));
    }
  }, [prefillMinutes, initialValues]);

  // Ensure selected subject stays valid if subject list updates
  const mergedSubjects = Array.from(new Set([...subjects, ...ALL_SUBJECT_SUGGESTIONS]));
  const subjectOptions = mergedSubjects.includes(form.subject) || !form.subject
    ? mergedSubjects
    : [form.subject, ...mergedSubjects];

  const handleConfirmCustomSubject = () => {
    const clean = customSubject.trim();
    if (!clean) return;
    if (onAddSubject && !subjects.includes(clean)) {
      onAddSubject(clean);
    }
    handleChange('subject', clean);
    setCustomSubject('');
    setAddingCustom(false);
  };

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field] || errors.form) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        delete next.form;
        return next;
      });
    }
    if (successMsg) setSuccessMsg('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const result = validateSessionInput(form, existingSessions, editingId);
    if (!result.isValid) {
      setErrors(result.errors);
      setSuccessMsg('');
      return;
    }

    onSubmit(result.cleaned);
    setErrors({});

    if (!editingId) {
      setForm({
        date: getTodayISO(),
        subject: subjects[0] || '',
        topic: '',
        minutes: '',
        confidence: 3,
      });
      setSuccessMsg(
        `Logged ${result.cleaned.minutes}m for ${result.cleaned.subject} (${result.cleaned.topic}).`
      );
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      {errors.form && (
        <div className="banner danger" style={{ marginBottom: 16 }} role="alert">
          <div className="banner-main">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{errors.form}</span>
          </div>
        </div>
      )}

      {successMsg && (
        <div className="banner success" style={{ marginBottom: 16 }} role="status">
          <div className="banner-main">
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{successMsg}</span>
          </div>
        </div>
      )}

      <div className="form-grid">
        <div className="field">
          <label className="field-label" htmlFor={editingId ? `edit-date-${editingId}` : 'session-date'}>
            Study Date
          </label>
          <input
            id={editingId ? `edit-date-${editingId}` : 'session-date'}
            name="date"
            type="date"
            className={`input ${errors.date ? 'has-error' : ''}`}
            max={getTodayISO()}
            value={form.date}
            onChange={(e) => handleChange('date', e.target.value)}
            required
          />
          {errors.date && <span className="field-error">{errors.date}</span>}
        </div>

        <div className="field">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label className="field-label" htmlFor={editingId ? `edit-subject-${editingId}` : 'session-subject'}>
              Subject
            </label>
            {!editingId && (
              <button
                type="button"
                onClick={() => setAddingCustom((v) => !v)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--accent)',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  padding: 0,
                }}
              >
                <Plus size={12} /> {addingCustom ? 'Cancel' : 'Custom'}
              </button>
            )}
          </div>
          {addingCustom && (
            <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
              <input
                type="text"
                className="input"
                placeholder="e.g., Sanskrit, Fine Arts, Robotics"
                value={customSubject}
                onChange={(e) => setCustomSubject(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleConfirmCustomSubject();
                  }
                }}
              />
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleConfirmCustomSubject}
              >
                Add
              </button>
            </div>
          )}
          <select
            id={editingId ? `edit-subject-${editingId}` : 'session-subject'}
            name="subject"
            className={`select ${errors.subject ? 'has-error' : ''}`}
            value={form.subject}
            onChange={(e) => handleChange('subject', e.target.value)}
            required
          >
            {subjectOptions.map((subject) => (
              <option key={subject} value={subject}>
                {subject}
              </option>
            ))}
          </select>
          {errors.subject && <span className="field-error">{errors.subject}</span>}
        </div>

        <div className="field full">
          <label className="field-label" htmlFor={editingId ? `edit-topic-${editingId}` : 'session-topic'}>
            Topic Studied
          </label>
          <input
            id={editingId ? `edit-topic-${editingId}` : 'session-topic'}
            name="topic"
            type="text"
            className={`input ${errors.topic ? 'has-error' : ''}`}
            placeholder="e.g., Quadratic Equations — Word Problems"
            value={form.topic}
            onChange={(e) => handleChange('topic', e.target.value)}
            maxLength={120}
            required
          />
          {errors.topic && <span className="field-error">{errors.topic}</span>}
        </div>

        <div className="field full">
          <label className="field-label" htmlFor={editingId ? `edit-minutes-${editingId}` : 'session-minutes'}>
            Minutes Studied
          </label>
          <input
            id={editingId ? `edit-minutes-${editingId}` : 'session-minutes'}
            name="minutes"
            type="number"
            min={1}
            max={1440}
            step={1}
            className={`input ${errors.minutes ? 'has-error' : ''}`}
            placeholder="e.g., 45"
            value={form.minutes}
            onChange={(e) => handleChange('minutes', e.target.value)}
            required
          />
          <div className="preset-row" aria-label="Quick duration presets">
            {MINUTE_PRESETS.map((mins) => (
              <button
                key={mins}
                type="button"
                className={`preset-chip ${Number(form.minutes) === mins ? 'active' : ''}`}
                onClick={() => handleChange('minutes', String(mins))}
              >
                {mins} min
              </button>
            ))}
          </div>
          {errors.minutes && <span className="field-error">{errors.minutes}</span>}
        </div>

        <div className="field full">
          <span className="field-label">Confidence Rating (1–5)</span>
          <div className="confidence-picker" role="radiogroup" aria-label="Confidence Rating">
            {CONFIDENCE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={Number(form.confidence) === opt.value}
                className={`confidence-btn ${Number(form.confidence) === opt.value ? 'selected' : ''}`}
                onClick={() => handleChange('confidence', opt.value)}
              >
                <strong>{opt.value}</strong>
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
          {errors.confidence && <span className="field-error">{errors.confidence}</span>}
        </div>
      </div>

      <div className="modal-actions" style={{ justifyContent: onCancel ? 'flex-end' : 'flex-start' }}>
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn-primary">
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
