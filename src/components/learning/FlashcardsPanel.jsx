import { useState } from 'react';
import { Layers, Plus, RotateCw, Trash2 } from 'lucide-react';
import { getDueFlashcards } from '../../services/flashcards';

export function FlashcardsPanel({
  subjects,
  flashcards,
  onAddFlashcard,
  onReviewFlashcard,
  onDeleteFlashcard,
}) {
  const [subject, setSubject] = useState(subjects[0] || 'Mathematics');
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [flipped, setFlipped] = useState(false);

  const dueCards = getDueFlashcards(flashcards);
  const currentCard = dueCards[0] || null;

  const handleCreate = (e) => {
    e.preventDefault();
    if (!front.trim() || !back.trim()) return;
    onAddFlashcard({ subject, front: front.trim(), back: back.trim() });
    setFront('');
    setBack('');
  };

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Layers size={18} color="var(--accent)" />
            Memory Engine — Spaced Repetition Flashcards
          </h2>
          <p className="card-subtitle">
            SM-2 review scheduling · {dueCards.length} due today · {flashcards.length} total cards
          </p>
        </div>
        <span className={`badge ${dueCards.length > 0 ? 'badge-warning' : 'badge-success'}`}>
          {dueCards.length > 0 ? `${dueCards.length} Due Today` : 'All Caught Up'}
        </span>
      </div>

      {currentCard && (
        <div
          style={{
            padding: 18,
            borderRadius: 12,
            background: 'var(--bg-subtle)',
            border: '1px solid var(--accent-border)',
            marginBottom: 18,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span className="badge badge-accent">{currentCard.subject}</span>
            <button
              type="button"
              className="icon-btn danger"
              aria-label={`Delete flashcard ${currentCard.front}`}
              onClick={() => {
                setFlipped(false);
                onDeleteFlashcard(currentCard.id);
              }}
            >
              <Trash2 size={14} />
            </button>
          </div>

          <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 10 }}>
            {currentCard.front}
          </div>

          {flipped ? (
            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 10 }}>
              <div style={{ fontSize: 14.5, color: 'var(--text-secondary)', marginBottom: 12 }}>
                {currentCard.back}
              </div>
              <div className="header-actions">
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => {
                    setFlipped(false);
                    onReviewFlashcard(currentCard.id, 1);
                  }}
                >
                  Again (1d)
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setFlipped(false);
                    onReviewFlashcard(currentCard.id, 3);
                  }}
                >
                  Good
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setFlipped(false);
                    onReviewFlashcard(currentCard.id, 5);
                  }}
                >
                  Easy
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setFlipped(true)}
            >
              <RotateCw size={14} />
              Reveal Answer
            </button>
          )}
        </div>
      )}

      <form onSubmit={handleCreate} className="form-grid">
        <div className="field">
          <label className="field-label" htmlFor="fc-subject">
            Subject
          </label>
          <select
            id="fc-subject"
            className="select"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          >
            {subjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="field-label" htmlFor="fc-front">
            Question / Prompt
          </label>
          <input
            id="fc-front"
            type="text"
            className="input"
            placeholder="e.g., Quadratic formula?"
            value={front}
            onChange={(e) => setFront(e.target.value)}
          />
        </div>
        <div className="field full">
          <label className="field-label" htmlFor="fc-back">
            Answer
          </label>
          <div style={{ display: 'flex', gap: 10 }}>
            <input
              id="fc-back"
              type="text"
              className="input"
              placeholder="e.g., x = (-b ± √(b² - 4ac)) / 2a"
              value={back}
              onChange={(e) => setBack(e.target.value)}
            />
            <button type="submit" className="btn btn-primary">
              <Plus size={15} />
              Add Card
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
