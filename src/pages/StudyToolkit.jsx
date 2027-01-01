import { useMemo, useState } from 'react';
import {
  Atom,
  BookOpen,
  Calculator,
  CheckCircle2,
  Copy,
  Delete,
  Layers,
  Search,
} from 'lucide-react';
import { CLASS_WISE_FORMULA_TIERS } from '../data/classWiseFormulas';
import {
  ELEMENT_CATEGORIES,
  FORMULA_SHEETS,
  PERIODIC_ELEMENTS,
} from '../data/studyReferenceData';
import { evaluateScientific } from '../services/sciCalc';

const CALC_BUTTONS = [
  ['sin(', 'cos(', 'tan(', 'log(', 'ln('],
  ['sqrt(', '(', ')', '^', '!'],
  ['7', '8', '9', '÷', 'π'],
  ['4', '5', '6', '×', 'e'],
  ['1', '2', '3', '−', '%'],
  ['0', '.', 'ANS', '+', '='],
];

export function StudyToolkit({ onAddFlashcard }) {
  const [activeTab, setActiveTab] = useState('calculator'); // 'calculator' | 'formulas' | 'periodic'
  const [toast, setToast] = useState('');

  // Scientific Calculator state
  const [expr, setExpr] = useState('');
  const [angleMode, setAngleMode] = useState('DEG');
  const [lastAns, setLastAns] = useState(0);
  const [calcResult, setCalcResult] = useState('');
  const [calcError, setCalcError] = useState('');
  const [history, setHistory] = useState([]);

  // Formula Sheets state
  const [formulaView, setFormulaView] = useState('classwise'); // 'classwise' | 'subject'
  const [formulaTier, setFormulaTier] = useState('all');
  const [formulaTierSubject, setFormulaTierSubject] = useState('All');
  const [formulaSubject, setFormulaSubject] = useState('All');
  const [formulaQuery, setFormulaQuery] = useState('');

  // Periodic Table state
  const [elementQuery, setElementQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedElement, setSelectedElement] = useState(PERIODIC_ELEMENTS[0]);

  const showToast = (msg) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2600);
  };

  const handleCalcPress = (key) => {
    setCalcError('');
    if (key === '=') {
      const res = evaluateScientific(expr, { angleMode, ans: lastAns });
      if (!res.ok) {
        setCalcError(res.error);
        return;
      }
      setCalcResult(res.formatted);
      setLastAns(res.value);
      setHistory((prev) => [{ expr, result: res.formatted, mode: angleMode }, ...prev.slice(0, 9)]);
      return;
    }
    setExpr((prev) => prev + key);
  };

  const tierSubjects = useMemo(() => {
    const scope = CLASS_WISE_FORMULA_TIERS.filter((tier) => formulaTier === 'all' || tier.id === formulaTier);
    const set = new Set();
    scope.forEach((tier) => tier.formulas.forEach((f) => set.add(f.subject)));
    return ['All', ...Array.from(set)];
  }, [formulaTier]);

  const filteredTiers = useMemo(() => {
    const q = formulaQuery.trim().toLowerCase();
    return CLASS_WISE_FORMULA_TIERS.filter((tier) => formulaTier === 'all' || tier.id === formulaTier)
      .map((tier) => ({
        ...tier,
        formulas: tier.formulas.filter(
          (f) =>
            (formulaTierSubject === 'All' || f.subject === formulaTierSubject) &&
            (!q ||
              f.name.toLowerCase().includes(q) ||
              f.formula.toLowerCase().includes(q) ||
              f.tip.toLowerCase().includes(q) ||
              f.subject.toLowerCase().includes(q) ||
              f.chapter.toLowerCase().includes(q))
        ),
        keyLawsAndConstants: tier.keyLawsAndConstants.filter(
          (law) =>
            !q ||
            law.name.toLowerCase().includes(q) ||
            law.value.toLowerCase().includes(q)
        ),
      }))
      .filter((tier) => tier.formulas.length > 0 || (formulaTierSubject === 'All' && tier.keyLawsAndConstants.length > 0));
  }, [formulaTier, formulaTierSubject, formulaQuery]);

  const filteredSheets = useMemo(() => {
    const q = formulaQuery.trim().toLowerCase();
    return FORMULA_SHEETS.filter((s) => formulaSubject === 'All' || s.subject === formulaSubject)
      .map((s) => ({
        ...s,
        topics: s.topics
          .map((t) => ({
            ...t,
            items: t.items.filter(
              (item) =>
                !q ||
                item.name.toLowerCase().includes(q) ||
                item.formula.toLowerCase().includes(q) ||
                item.note.toLowerCase().includes(q) ||
                t.topic.toLowerCase().includes(q)
            ),
          }))
          .filter((t) => t.items.length > 0),
      }))
      .filter((s) => s.topics.length > 0);
  }, [formulaSubject, formulaQuery]);

  const filteredElements = useMemo(() => {
    const q = elementQuery.trim().toLowerCase();
    return PERIODIC_ELEMENTS.filter((el) => {
      const catOk = selectedCategory === 'all' || el.category === selectedCategory;
      const qOk =
        !q ||
        el.name.toLowerCase().includes(q) ||
        el.symbol.toLowerCase().includes(q) ||
        String(el.number) === q;
      return catOk && qOk;
    });
  }, [elementQuery, selectedCategory]);

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Built-in Study References · Zero Tab-Switching</div>
          <h1 className="page-title">Study Toolkit</h1>
          <p className="page-description">
            Scientific calculator, searchable formula sheets, and complete 118-element periodic table — all inside StudySprint.
          </p>
        </div>
      </div>

      {toast && (
        <div className="banner success" role="status">
          <div className="banner-main">
            <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
            <span>{toast}</span>
          </div>
        </div>
      )}

      <div className="preset-row" role="tablist" aria-label="Study Toolkit sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'calculator'}
          className={`preset-chip ${activeTab === 'calculator' ? 'active' : ''}`}
          onClick={() => setActiveTab('calculator')}
        >
          <Calculator size={14} />
          Scientific Calculator
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'formulas'}
          className={`preset-chip ${activeTab === 'formulas' ? 'active' : ''}`}
          onClick={() => setActiveTab('formulas')}
        >
          <BookOpen size={14} />
          Formula Sheets
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'periodic'}
          className={`preset-chip ${activeTab === 'periodic' ? 'active' : ''}`}
          onClick={() => setActiveTab('periodic')}
        >
          <Atom size={14} />
          Periodic Table (118)
        </button>
      </div>

      {activeTab === 'calculator' && (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <div className="card-header" style={{ marginBottom: 12 }}>
              <h2 className="card-title">Scientific Calculator</h2>
              <div className="preset-row">
                <button
                  type="button"
                  className={`preset-chip ${angleMode === 'DEG' ? 'active' : ''}`}
                  onClick={() => setAngleMode('DEG')}
                >
                  DEG
                </button>
                <button
                  type="button"
                  className={`preset-chip ${angleMode === 'RAD' ? 'active' : ''}`}
                  onClick={() => setAngleMode('RAD')}
                >
                  RAD
                </button>
              </div>
            </div>

            <div
              style={{
                padding: '14px 16px',
                borderRadius: 14,
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-strong)',
                boxShadow: 'var(--t3d-inset-shadow)',
                marginBottom: 12,
              }}
            >
              <input
                type="text"
                aria-label="Calculator expression"
                className="input"
                style={{
                  border: 'none',
                  boxShadow: 'none',
                  background: 'transparent',
                  padding: 0,
                  fontSize: 18,
                  fontFamily: 'var(--font-mono)',
                  width: '100%',
                }}
                placeholder="e.g., sin(30) + sqrt(144)"
                value={expr}
                onChange={(e) => {
                  setExpr(e.target.value);
                  setCalcError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleCalcPress('=');
                  }
                }}
              />
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: 8,
                  minHeight: 30,
                }}
              >
                <span style={{ fontSize: 12, color: calcError ? 'var(--danger)' : 'var(--text-muted)' }}>
                  {calcError || `ANS = ${lastAns} · ${angleMode}`}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <strong
                    style={{
                      fontSize: 22,
                      fontFamily: 'var(--font-mono)',
                      color: 'var(--accent)',
                    }}
                  >
                    {calcResult || '0'}
                  </strong>
                  {calcResult && (
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label="Copy result"
                      onClick={() => {
                        navigator.clipboard?.writeText(calcResult).catch(() => {});
                        showToast(`Copied ${calcResult}`);
                      }}
                    >
                      <Copy size={14} />
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ flex: 1 }}
                onClick={() => {
                  setExpr('');
                  setCalcResult('');
                  setCalcError('');
                }}
              >
                AC (Clear)
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ flex: 1 }}
                onClick={() => setExpr((prev) => prev.slice(0, -1))}
              >
                <Delete size={14} />
                Backspace
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
              {CALC_BUTTONS.flat().map((key) => {
                const isEq = key === '=';
                return (
                  <button
                    key={key}
                    type="button"
                    className={isEq ? 'btn btn-primary' : 'btn btn-secondary'}
                    style={{
                      padding: '12px 6px',
                      fontFamily: 'var(--font-mono)',
                      fontSize: 14,
                      justifyContent: 'center',
                    }}
                    onClick={() => handleCalcPress(key)}
                  >
                    {key}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Calculation History</h2>
              {history.length > 0 && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setHistory([])}
                >
                  Clear
                </button>
              )}
            </div>
            {history.length === 0 ? (
              <p style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
                Your solved calculations appear here. Click any row to reuse its expression.
              </p>
            ) : (
              <div className="stack" style={{ gap: 8 }}>
                {history.map((h, i) => (
                  <button
                    key={`${h.expr}-${i}`}
                    type="button"
                    className="btn btn-secondary"
                    style={{
                      justifyContent: 'space-between',
                      padding: '10px 12px',
                      fontFamily: 'var(--font-mono)',
                      fontSize: 13,
                    }}
                    onClick={() => {
                      setExpr(h.expr);
                      setCalcResult(h.result);
                    }}
                  >
                    <span style={{ color: 'var(--text-secondary)' }}>
                      {h.expr} ({h.mode})
                    </span>
                    <strong style={{ color: 'var(--accent)' }}>= {h.result}</strong>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'formulas' && (
        <div className="stack">
          <div className="card">
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <div className="preset-row" style={{ flexWrap: 'wrap', gap: 6 }}>
                <button
                  type="button"
                  className={`preset-chip ${formulaView === 'classwise' ? 'active' : ''}`}
                  onClick={() => setFormulaView('classwise')}
                >
                  Class-wise Packs
                </button>
                <button
                  type="button"
                  className={`preset-chip ${formulaView === 'subject' ? 'active' : ''}`}
                  onClick={() => setFormulaView('subject')}
                >
                  By Subject
                </button>
              </div>
              <div style={{ position: 'relative', minWidth: 220, flex: '0 1 280px' }}>
                <Search size={14} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  aria-label="Search formulas"
                  className="input"
                  style={{ width: '100%', paddingLeft: 32 }}
                  placeholder="Search formula (e.g., Ohm, Nernst, quadratic)..."
                  value={formulaQuery}
                  onChange={(e) => setFormulaQuery(e.target.value)}
                />
              </div>
            </div>

            {formulaView === 'classwise' ? (
              <div className="stack" style={{ gap: 8 }}>
                <div className="preset-row" style={{ flexWrap: 'wrap', gap: 6 }}>
                  <button
                    type="button"
                    className={`preset-chip ${formulaTier === 'all' ? 'active' : ''}`}
                    onClick={() => {
                      setFormulaTier('all');
                      setFormulaTierSubject('All');
                    }}
                  >
                    All Tiers
                  </button>
                  {CLASS_WISE_FORMULA_TIERS.map((tier) => (
                    <button
                      key={tier.id}
                      type="button"
                      className={`preset-chip ${formulaTier === tier.id ? 'active' : ''}`}
                      onClick={() => {
                        setFormulaTier(tier.id);
                        setFormulaTierSubject('All');
                      }}
                    >
                      {tier.shortLabel} ({tier.formulas.length})
                    </button>
                  ))}
                </div>
                <div className="preset-row" style={{ flexWrap: 'wrap', gap: 6 }}>
                  {tierSubjects.map((subj) => (
                    <button
                      key={subj}
                      type="button"
                      className={`preset-chip ${formulaTierSubject === subj ? 'active' : ''}`}
                      onClick={() => setFormulaTierSubject(subj)}
                    >
                      {subj}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="preset-row" style={{ flexWrap: 'wrap', gap: 6 }}>
                {['All', ...FORMULA_SHEETS.map((s) => s.subject)].map((subj) => (
                  <button
                    key={subj}
                    type="button"
                    className={`preset-chip ${formulaSubject === subj ? 'active' : ''}`}
                    onClick={() => setFormulaSubject(subj)}
                  >
                    {subj}
                  </button>
                ))}
              </div>
            )}
          </div>

          {formulaView === 'classwise' &&
            filteredTiers.map((tier) => (
              <div key={tier.id} className="card">
                <div className="card-header">
                  <div>
                    <h2 className="card-title">{tier.title}</h2>
                    <p className="card-subtitle">
                      Exam-ready quick-reference formulas, laws &amp; constants · 1-tap flashcard export
                    </p>
                  </div>
                </div>

                {tier.formulas.length > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: 10, marginBottom: tier.keyLawsAndConstants.length ? 16 : 0 }}>
                    {tier.formulas.map((item) => (
                      <div
                        key={`${tier.id}-${item.name}`}
                        style={{
                          padding: '12px 14px',
                          borderRadius: 12,
                          background: 'var(--bg-subtle)',
                          border: '1px solid var(--border-subtle)',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: 8,
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                            <span className="badge badge-accent">{item.subject}</span>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                              {item.chapter}
                            </span>
                          </div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                            {item.name}
                          </div>
                          <div style={{ fontSize: 15.5, fontWeight: 700, fontFamily: 'var(--font-mono)', marginTop: 4, color: 'var(--accent)' }}>
                            {item.formula}
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 5, lineHeight: 1.45 }}>
                            {item.tip}
                          </div>
                        </div>
                        {onAddFlashcard && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ alignSelf: 'flex-start' }}
                            onClick={() => {
                              onAddFlashcard({
                                subject: item.subject,
                                front: `[${tier.shortLabel}] ${item.name} (${item.chapter})`,
                                back: `${item.formula} — ${item.tip}`,
                              });
                              showToast(`Saved "${item.name}" to SM-2 Flashcards!`);
                            }}
                          >
                            <Layers size={13} />
                            + Flashcard
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {tier.keyLawsAndConstants.length > 0 && (
                  <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--accent)', marginBottom: 8 }}>
                      Key Laws &amp; Constants
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 8 }}>
                      {tier.keyLawsAndConstants.map((law) => (
                        <div
                          key={law.name}
                          style={{
                            padding: '10px 12px',
                            borderRadius: 10,
                            background: 'var(--accent-soft)',
                            border: '1px solid var(--accent-border)',
                            fontSize: 12.5,
                          }}
                        >
                          <strong style={{ color: 'var(--text-primary)' }}>{law.name}</strong>
                          <div style={{ color: 'var(--text-secondary)', marginTop: 2 }}>{law.value}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}

          {formulaView === 'subject' &&
            filteredSheets.map((sheet) => (
            <div key={sheet.subject} className="card">
              <div className="card-header">
                <h2 className="card-title">{sheet.subject} Formula Sheet</h2>
              </div>
              <div className="stack" style={{ gap: 16 }}>
                {sheet.topics.map((t) => (
                  <div key={t.topic}>
                    <div style={{ fontSize: 12.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--accent)', marginBottom: 8 }}>
                      {t.topic}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10 }}>
                      {t.items.map((item) => (
                        <div
                          key={item.name}
                          style={{
                            padding: '12px 14px',
                            borderRadius: 12,
                            background: 'var(--bg-subtle)',
                            border: '1px solid var(--border-subtle)',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            gap: 8,
                          }}
                        >
                          <div>
                            <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
                              {item.name}
                            </div>
                            <div style={{ fontSize: 16, fontWeight: 700, fontFamily: 'var(--font-mono)', marginTop: 4, color: 'var(--text-primary)' }}>
                              {item.formula}
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                              {item.note}
                            </div>
                          </div>
                          {onAddFlashcard && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{ alignSelf: 'flex-start' }}
                              onClick={() => {
                                onAddFlashcard({
                                  subject: sheet.subject,
                                  front: `Formula: ${item.name}`,
                                  back: `${item.formula} — ${item.note}`,
                                });
                                showToast(`Saved "${item.name}" to SM-2 Flashcards!`);
                              }}
                            >
                              <Layers size={13} />
                              + Flashcard
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'periodic' && (
        <div className="stack">
          <div className="card">
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <div style={{ position: 'relative', minWidth: 220, flex: '1 1 260px' }}>
                <Search size={14} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  className="input"
                  style={{ width: '100%', paddingLeft: 32 }}
                  placeholder="Search element by name, symbol, or atomic # (e.g., Fe, Gold, 79)..."
                  value={elementQuery}
                  onChange={(e) => setElementQuery(e.target.value)}
                />
              </div>
              <select
                className="select"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="all">All Categories (118)</option>
                {Object.entries(ELEMENT_CATEGORIES).map(([id, meta]) => (
                  <option key={id} value={id}>{meta.label}</option>
                ))}
              </select>
            </div>

            {selectedElement && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 14,
                  padding: '14px 16px',
                  borderRadius: 14,
                  background: 'var(--bg-subtle)',
                  border: `2px solid ${ELEMENT_CATEGORIES[selectedElement.category]?.color || 'var(--accent)'}`,
                  marginBottom: 14,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div
                    style={{
                      width: 60,
                      height: 60,
                      borderRadius: 14,
                      background: ELEMENT_CATEGORIES[selectedElement.category]?.color || 'var(--accent)',
                      color: '#ffffff',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      boxShadow: '0 4px 0 rgba(0,0,0,0.2)',
                    }}
                  >
                    <span style={{ fontSize: 10 }}>{selectedElement.number}</span>
                    <span style={{ fontSize: 22, lineHeight: 1 }}>{selectedElement.symbol}</span>
                  </div>
                  <div>
                    <div style={{ fontSize: 18, fontWeight: 700 }}>{selectedElement.name}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                      Atomic Mass: <strong>{selectedElement.mass} u</strong> · Period {selectedElement.period} · Group {selectedElement.group} · {selectedElement.state}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                      Category: {ELEMENT_CATEGORIES[selectedElement.category]?.label}
                    </div>
                  </div>
                </div>
                {onAddFlashcard && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      onAddFlashcard({
                        subject: 'Chemistry',
                        front: `Element #${selectedElement.number} (${selectedElement.symbol}) — Name, Mass & Category?`,
                        back: `${selectedElement.name} · ${selectedElement.mass} u · ${ELEMENT_CATEGORIES[selectedElement.category]?.label} (P${selectedElement.period}, G${selectedElement.group}, ${selectedElement.state})`,
                      });
                      showToast(`Added ${selectedElement.name} to Chemistry flashcards!`);
                    }}
                  >
                    <Layers size={14} />
                    + Add to Flashcards
                  </button>
                )}
              </div>
            )}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(66px, 1fr))',
                gap: 6,
                maxHeight: 420,
                overflowY: 'auto',
                padding: 4,
              }}
            >
              {filteredElements.map((el) => {
                const color = ELEMENT_CATEGORIES[el.category]?.color || '#3b82f6';
                const isSelected = selectedElement?.number === el.number;
                return (
                  <button
                    key={el.number}
                    type="button"
                    onClick={() => setSelectedElement(el)}
                    style={{
                      padding: '6px 4px',
                      borderRadius: 10,
                      border: isSelected ? `2px solid ${color}` : '1px solid var(--border-subtle)',
                      background: isSelected ? `${color}22` : 'var(--bg-surface)',
                      boxShadow: isSelected ? `0 3px 0 ${color}88` : '0 2px 0 rgba(15,23,42,0.08)',
                      cursor: 'pointer',
                      textAlign: 'center',
                      transition: 'transform 0.1s ease',
                    }}
                  >
                    <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      {el.number}
                    </div>
                    <div style={{ fontSize: 16, fontWeight: 700, color }}>
                      {el.symbol}
                    </div>
                    <div style={{ fontSize: 9.5, color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {el.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
