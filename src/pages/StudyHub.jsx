import { useState } from 'react';
import {
  BookOpenCheck,
  CheckCircle2,
  Flame,
  ImagePlus,
  Layers,
  Lightbulb,
  MessageSquareHeart,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { MISTAKE_TYPES, requestDoubtHint } from '../services/doubtTutor';
import { formatDisplayDate } from '../utils/dates';

export function StudyHub({
  settings,
  backlogChapters = [],
  backlogRescuePlan,
  mistakes = [],
  onAddBacklogChapter,
  onToggleBacklogChapter,
  onDeleteBacklogChapter,
  onAddMistake,
  onToggleMistakeMastered,
  onDeleteMistake,
  onAddFlashcard,
  onStartSprint,
}) {
  const [activeTab, setActiveTab] = useState('backlog'); // 'backlog' | 'tutor' | 'mistakes'
  const subjects = (settings?.subjects || ['Mathematics', 'Science']).filter((s) => s !== 'Other');
  const defaultSubject = settings?.weakSubjects?.[0] || subjects[0] || 'Mathematics';

  // Backlog form state
  const [bSubject, setBSubject] = useState(defaultSubject);
  const [bChapter, setBChapter] = useState('');
  const [bDifficulty, setBDifficulty] = useState('Medium');
  const [bExamDate, setBExamDate] = useState(settings?.examCountdown?.date || '');

  // Doubt Tutor state
  const [dSubject, setDSubject] = useState(defaultSubject);
  const [dLanguage, setDLanguage] = useState('hinglish');
  const [dQuestion, setDQuestion] = useState('');
  const [dImagePreview, setDImagePreview] = useState('');
  const [dImageBase64, setDImageBase64] = useState('');
  const [dImageMime, setDImageMime] = useState('image/jpeg');
  const [dError, setDError] = useState('');
  const [dLoading, setDLoading] = useState(false);
  const [dStep, setDStep] = useState(0);
  const [dReplies, setDReplies] = useState([]);
  const [dSource, setDSource] = useState('');

  // Quick save to Mistake Notebook
  const [mistakeType, setMistakeType] = useState(MISTAKE_TYPES[0]);
  const [takeaway, setTakeaway] = useState('');
  const [toast, setToast] = useState('');

  // Mistake filter
  const [filterSubject, setFilterSubject] = useState('All');

  const handleAddChapter = (e) => {
    e.preventDefault();
    if (!bChapter.trim()) return;
    onAddBacklogChapter({
      subject: bSubject,
      chapter: bChapter.trim(),
      difficulty: bDifficulty,
      examDate: bExamDate,
    });
    setBChapter('');
    setToast(`Added "${bChapter.trim()}" to Backlog Triage — daily rescue plan recalculated!`);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type || !file.type.startsWith('image/')) {
      setDError('Please select a valid image file (JPEG, PNG, or WebP).');
      return;
    }
    setDError('');
    const reader = new FileReader();
    reader.onerror = () => {
      setDError('Could not read the selected image file. Please try another photo.');
    };
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => {
        setDError('This image appears to be invalid or corrupted. Please try another photo.');
      };
      img.onload = () => {
        try {
          const maxDim = 1280;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const scale = maxDim / Math.max(width, height);
            width = Math.round(width * scale);
            height = Math.round(height * scale);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', 0.78);
          setDImagePreview(compressed);
          const commaIdx = compressed.indexOf(',');
          if (commaIdx !== -1) {
            setDImageBase64(compressed.slice(commaIdx + 1));
            setDImageMime('image/jpeg');
          }
        } catch {
          setDError('Could not compress the image. Please try a smaller photo.');
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const askStep = async (nextStep) => {
    if (!dQuestion.trim() && !dImageBase64) return;
    setDLoading(true);
    const res = await requestDoubtHint({
      subject: dSubject,
      question: dQuestion.trim(),
      imageBase64: dImageBase64,
      imageMimeType: dImageMime,
      language: dLanguage,
      step: nextStep,
      academicTrack: settings?.academicTrack || 'High School',
    });
    setDSource(res.source);
    setDStep(nextStep);
    setDReplies((prev) => [
      ...prev.filter((r) => r.step !== nextStep),
      { step: nextStep, reply: res.reply },
    ]);
    setDLoading(false);
  };

  const handleSaveMistake = (alsoFlashcard = false) => {
    const qText = dQuestion.trim() || `${dSubject} photo problem`;
    const noteText =
      takeaway.trim() ||
      dReplies[dReplies.length - 1]?.reply?.slice(0, 200) ||
      'Review formula and re-attempt without peeking.';

    onAddMistake({
      subject: dSubject,
      topic: qText.slice(0, 70),
      question: qText,
      mistakeType,
      takeaway: noteText,
    });

    if (alsoFlashcard && onAddFlashcard) {
      onAddFlashcard({
        subject: dSubject,
        front: `Mistake Trap (${mistakeType}): ${qText.slice(0, 140)}`,
        back: noteText,
      });
    }

    setTakeaway('');
    setToast(
      alsoFlashcard
        ? 'Saved to Mistake Notebook + created an SM-2 Flashcard!'
        : 'Saved to Mistake Notebook!'
    );
  };

  const filteredMistakes =
    filterSubject === 'All'
      ? mistakes
      : mistakes.filter((m) => m.subject === filterSubject);

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Active Painkillers · Backlog &amp; 24/7 AI Saarthi</div>
          <h1 className="page-title">Rescue &amp; Doubts Hub</h1>
          <p className="page-description">
            Slice pending chapters into guilt-free daily missions, get step-by-step Hinglish hints, and lock every mistake into memory.
          </p>
        </div>
      </div>

      {toast && (
        <div className="banner success" role="status">
          <div className="banner-main">
            <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
            <span>{toast}</span>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setToast('')}>
            Dismiss
          </button>
        </div>
      )}

      <div className="preset-row" role="tablist" aria-label="Rescue and Doubts sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'backlog'}
          className={`preset-chip ${activeTab === 'backlog' ? 'active' : ''}`}
          onClick={() => setActiveTab('backlog')}
        >
          <Flame size={14} />
          Backlog Triage ({backlogRescuePlan?.pendingCount || 0})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'tutor'}
          className={`preset-chip ${activeTab === 'tutor' ? 'active' : ''}`}
          onClick={() => setActiveTab('tutor')}
        >
          <MessageSquareHeart size={14} />
          24/7 Hinglish Doubt Tutor
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'mistakes'}
          className={`preset-chip ${activeTab === 'mistakes' ? 'active' : ''}`}
          onClick={() => setActiveTab('mistakes')}
        >
          <BookOpenCheck size={14} />
          Mistake Notebook ({mistakes.filter((m) => !m.mastered).length})
        </button>
      </div>

      {activeTab === 'backlog' && (
        <div className="stack">
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">Pending Chapters</span>
              </div>
              <div className="kpi-value">{backlogRescuePlan?.pendingCount || 0}</div>
              <div className="kpi-meta">{backlogRescuePlan?.clearedCount || 0} cleared so far</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">Daily Rescue Slice</span>
              </div>
              <div className="kpi-value">
                {backlogRescuePlan?.recommendedDailyRescueMinutes || 0}m / day
              </div>
              <div className="kpi-meta">Auto-recalculates if you skip a day</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">Estimated Backlog-Free Date</span>
              </div>
              <div className="kpi-value" style={{ fontSize: 20 }}>
                {backlogRescuePlan?.pendingCount > 0
                  ? formatDisplayDate(backlogRescuePlan.estimatedClearDate)
                  : 'All clear!'}
              </div>
              <div className="kpi-meta">
                {backlogRescuePlan?.totalRemainingMinutes || 0}m total remaining
              </div>
            </div>
          </div>

          {backlogRescuePlan?.todayMissions?.length > 0 && (
            <div className="card" style={{ borderColor: 'var(--accent)', borderWidth: 1 }}>
              <div className="card-header">
                <div>
                  <h2 className="card-title">Today’s Auto-Sliced Rescue Missions</h2>
                  <p className="card-subtitle">
                    Small, doable chunks so backlog never feels overwhelming.
                  </p>
                </div>
              </div>
              <div className="stack" style={{ gap: 10 }}>
                {backlogRescuePlan.todayMissions.map((m) => (
                  <div
                    key={m.chapterId}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 12,
                      padding: '12px 14px',
                      borderRadius: 10,
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}>
                        <span className="badge badge-accent">{m.subject}</span>
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {m.urgencyLabel} · {m.sliceMinutes}m today ({m.remainingMinutes}m left)
                        </span>
                      </div>
                      <div style={{ fontWeight: 600, fontSize: 14.5 }}>{m.chapter}</div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onStartSprint?.(m.subject)}
                    >
                      <Play size={14} />
                      Start {m.sliceMinutes}m Rescue
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Add Pending Chapter to Triage</h2>
                <p className="card-subtitle">
                  List the chapters you are behind on — StudySprint slices them into your daily plan automatically.
                </p>
              </div>
            </div>
            <form onSubmit={handleAddChapter} className="stack" style={{ gap: 12 }}>
              <div className="form-grid">
                <div className="field">
                  <label className="field-label" htmlFor="bkl-subject">Subject</label>
                  <select
                    id="bkl-subject"
                    className="select"
                    value={bSubject}
                    onChange={(e) => setBSubject(e.target.value)}
                  >
                    {subjects.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="bkl-chapter">Chapter / Topic Name</label>
                  <input
                    id="bkl-chapter"
                    type="text"
                    className="input"
                    placeholder="e.g., Rotational Motion, Quadratic Equations"
                    value={bChapter}
                    onChange={(e) => setBChapter(e.target.value)}
                  />
                </div>
              </div>
              <div className="form-grid">
                <div className="field">
                  <label className="field-label" htmlFor="bkl-diff">Difficulty</label>
                  <select
                    id="bkl-diff"
                    className="select"
                    value={bDifficulty}
                    onChange={(e) => setBDifficulty(e.target.value)}
                  >
                    <option value="Easy">Easy (~45m total)</option>
                    <option value="Medium">Medium (~75m total)</option>
                    <option value="Hard">Hard (~120m total)</option>
                  </select>
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="bkl-date">Target Test / Exam Date (optional)</label>
                  <input
                    id="bkl-date"
                    type="date"
                    className="input"
                    value={bExamDate}
                    onChange={(e) => setBExamDate(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <button type="submit" className="btn btn-primary btn-sm" disabled={!bChapter.trim()}>
                  <Plus size={14} />
                  Add to Backlog Triage
                </button>
              </div>
            </form>
          </div>

          {backlogChapters.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">All Backlog Chapters</h2>
              </div>
              <div className="stack" style={{ gap: 8 }}>
                {backlogChapters.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '10px 12px',
                      borderRadius: 10,
                      background: 'var(--bg-subtle)',
                      opacity: item.cleared ? 0.65 : 1,
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, textDecoration: item.cleared ? 'line-through' : 'none' }}>
                        {item.chapter}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {item.subject} · {item.difficulty} · {item.completedMinutes || 0}/{item.estimatedMinutes}m done
                        {item.examDate ? ` · Target ${formatDisplayDate(item.examDate)}` : ''}
                      </div>
                    </div>
                    <div className="header-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onToggleBacklogChapter(item.id)}
                      >
                        {item.cleared ? 'Reopen' : 'Mark Cleared'}
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label="Delete chapter"
                        onClick={() => onDeleteBacklogChapter(item.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'tutor' && (
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Lightbulb size={18} color="var(--accent)" />
                24/7 Step-by-Step Doubt Tutor
              </h2>
              <p className="card-subtitle">
                Gives 1 hint at a time instead of spoiling the answer — works with typed doubts or photos of handwritten questions.
              </p>
            </div>
            <div className="preset-row">
              <button
                type="button"
                className={`preset-chip ${dLanguage === 'hinglish' ? 'active' : ''}`}
                onClick={() => setDLanguage('hinglish')}
              >
                Hinglish
              </button>
              <button
                type="button"
                className={`preset-chip ${dLanguage === 'english' ? 'active' : ''}`}
                onClick={() => setDLanguage('english')}
              >
                English
              </button>
            </div>
          </div>

          <div className="stack" style={{ gap: 12 }}>
            <div className="form-grid">
              <div className="field">
                <label className="field-label" htmlFor="dt-subject">Subject</label>
                <select
                  id="dt-subject"
                  className="select"
                  value={dSubject}
                  onChange={(e) => setDSubject(e.target.value)}
                >
                  {subjects.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="dt-photo">Upload Question Photo (optional)</label>
                <label
                  htmlFor="dt-photo"
                  className="btn btn-secondary"
                  style={{ cursor: 'pointer', justifyContent: 'center' }}
                >
                  <ImagePlus size={15} />
                  {dImagePreview ? 'Change Question Photo' : 'Snap / Upload Question'}
                </label>
                <input
                  id="dt-photo"
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleImageUpload}
                />
              </div>
            </div>

            {dError && (
              <div className="field-error" role="alert" style={{ fontSize: 12.5 }}>
                {dError}
              </div>
            )}

            {dImagePreview && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <img
                  src={dImagePreview}
                  alt="Uploaded doubt preview"
                  style={{ maxHeight: 120, borderRadius: 8, border: '1px solid var(--border-subtle)' }}
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setDImagePreview('');
                    setDImageBase64('');
                  }}
                >
                  Remove Photo
                </button>
              </div>
            )}

            <div className="field">
              <label className="field-label" htmlFor="dt-question">
                Where are you stuck?
              </label>
              <textarea
                id="dt-question"
                className="input"
                rows={3}
                placeholder={
                  dLanguage === 'hinglish'
                    ? 'e.g., Is Physics numerical mein friction direction samajh nahi aa raha...'
                    : 'e.g., I am stuck setting up the quadratic equation for this word problem...'
                }
                value={dQuestion}
                onChange={(e) => setDQuestion(e.target.value)}
              />
            </div>

            <div className="header-actions">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={dLoading || (!dQuestion.trim() && !dImageBase64)}
                onClick={() => {
                  setDReplies([]);
                  askStep(1);
                }}
              >
                <Sparkles size={14} />
                {dLoading && dStep <= 1 ? 'Thinking...' : 'Get Hint 1 (No Spoiler)'}
              </button>

              {dStep >= 1 && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={dLoading}
                  onClick={() => askStep(2)}
                >
                  Need Hint 2 (Setup)
                </button>
              )}

              {dStep >= 1 && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={dLoading}
                  onClick={() => askStep(3)}
                >
                  Show Full Solution
                </button>
              )}
            </div>

            {dReplies.length > 0 && (
              <div className="stack" style={{ gap: 10, marginTop: 4 }}>
                {dReplies.map((item) => (
                  <div
                    key={item.step}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 10,
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border-subtle)',
                      whiteSpace: 'pre-line',
                      fontSize: 13.5,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span className="badge badge-accent">
                        {item.step === 1 ? 'Hint 1 · Concept' : item.step === 2 ? 'Hint 2 · Guided Setup' : 'Step 3 · Full Walkthrough'}
                      </span>
                      <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                        {dSource === 'gemini' ? 'Live Gemini Tutor' : 'Offline Mentor'}
                      </span>
                    </div>
                    {item.reply}
                  </div>
                ))}

                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: 10,
                    border: '1px dashed var(--accent)',
                    background: 'var(--bg-surface)',
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 8 }}>
                    Lock this into your Mistake Notebook so you never repeat it:
                  </div>
                  <div className="form-grid" style={{ marginBottom: 10 }}>
                    <select
                      className="select"
                      value={mistakeType}
                      onChange={(e) => setMistakeType(e.target.value)}
                    >
                      {MISTAKE_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      className="input"
                      placeholder="1-line rule to remember (optional)"
                      value={takeaway}
                      onChange={(e) => setTakeaway(e.target.value)}
                    />
                  </div>
                  <div className="header-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleSaveMistake(false)}
                    >
                      Save to Mistake Notebook
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleSaveMistake(true)}
                    >
                      <Layers size={14} />
                      Save + Create Flashcard
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'mistakes' && (
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Personal Mistake Notebook</h2>
              <p className="card-subtitle">
                Every exam-losing trap you caught, ready to revise before test day.
              </p>
            </div>
            <select
              className="select"
              style={{ width: 'auto' }}
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
            >
              <option value="All">All Subjects</option>
              {subjects.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {filteredMistakes.length === 0 ? (
            <div style={{ padding: '18px 0', color: 'var(--text-muted)', fontSize: 14 }}>
              No mistakes logged yet. Whenever you get stuck in the Doubt Tutor, tap <strong>Save to Mistake Notebook</strong>.
            </div>
          ) : (
            <div className="stack" style={{ gap: 10 }}>
              {filteredMistakes.map((m) => (
                <div
                  key={m.id}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 10,
                    background: 'var(--bg-subtle)',
                    border: '1px solid var(--border-subtle)',
                    opacity: m.mastered ? 0.65 : 1,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                      <span className="badge badge-accent">{m.subject}</span>
                      <span className="badge">{m.mistakeType}</span>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{m.date}</span>
                    </div>
                    <div className="header-actions">
                      {onAddFlashcard && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            onAddFlashcard({
                              subject: m.subject,
                              front: `Mistake Trap (${m.mistakeType}): ${m.question}`,
                              back: m.takeaway,
                            });
                            setToast(`Created SM-2 flashcard for ${m.subject}!`);
                          }}
                        >
                          <Layers size={13} />
                          + Flashcard
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onToggleMistakeMastered(m.id)}
                      >
                        {m.mastered ? 'Unmark' : 'Mastered'}
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label="Delete mistake"
                        onClick={() => onDeleteMistake(m.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{m.question}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    <strong>Remember:</strong> {m.takeaway}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
