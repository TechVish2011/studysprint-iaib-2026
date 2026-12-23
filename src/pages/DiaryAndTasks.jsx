import { useMemo, useState } from 'react';
import {
  BookHeart,
  CheckCircle2,
  Circle,
  ListTodo,
  Plus,
  Trash2,
} from 'lucide-react';
import { EmptyState } from '../components/common/EmptyState';
import { formatDisplayDate, getTodayISO } from '../utils/dates';

const MOODS = ['Focused', 'Energized', 'Calm', 'Tired', 'Stressed', 'Proud'];
const PRIORITIES = ['High', 'Medium', 'Low'];

function getPriorityBadge(priority) {
  if (priority === 'High') return 'badge-danger';
  if (priority === 'Medium') return 'badge-warning';
  return 'badge-neutral';
}

export function DiaryAndTasks({
  subjects,
  tasks,
  diaryEntries,
  onAddTask,
  onToggleTask,
  onUpdateTaskStatus,
  onDeleteTask,
  onAddDiaryEntry,
  onDeleteDiaryEntry,
  onStartSprintFromTask,
}) {
  // Task form state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskSubject, setTaskSubject] = useState(subjects[0] || 'Mathematics');
  const [taskDue, setTaskDue] = useState(getTodayISO());
  const [taskPriority, setTaskPriority] = useState('Medium');
  const [taskFilter, setTaskFilter] = useState('ALL');
  const [taskSubjectFilter, setTaskSubjectFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'kanban'
  const [taskError, setTaskError] = useState('');

  // Diary form state
  const [diaryDate, setDiaryDate] = useState(getTodayISO());
  const [diaryMood, setDiaryMood] = useState('Focused');
  const [diaryNote, setDiaryNote] = useState('');
  const [diaryError, setDiaryError] = useState('');

  const tasksBySubject = useMemo(
    () =>
      subjects.map((subject) => {
        const subjectTasks = tasks.filter((task) => task.subject === subject);
        return {
          subject,
          total: subjectTasks.length,
          pending: subjectTasks.filter((task) => !task.completed).length,
        };
      }),
    [subjects, tasks]
  );

  const filteredTasks = useMemo(() => {
    return tasks
      .filter((task) => {
        if (taskSubjectFilter !== 'ALL' && task.subject !== taskSubjectFilter) return false;
        if (taskFilter === 'PENDING') return !task.completed;
        if (taskFilter === 'DONE') return task.completed;
        return true;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return (a.dueDate || '').localeCompare(b.dueDate || '');
      });
  }, [tasks, taskFilter, taskSubjectFilter]);

  const handleAddTask = (e) => {
    e.preventDefault();
    if (taskTitle.trim().length < 2) {
      setTaskError('Task title must be at least 2 characters.');
      return;
    }
    onAddTask({
      title: taskTitle.trim(),
      subject: taskSubject,
      dueDate: taskDue || getTodayISO(),
      priority: taskPriority,
    });
    setTaskTitle('');
    setTaskError('');
  };

  const handleAddDiary = (e) => {
    e.preventDefault();
    if (diaryNote.trim().length < 4) {
      setDiaryError('Write at least a short sentence for your diary reflection.');
      return;
    }
    onAddDiaryEntry({
      date: diaryDate || getTodayISO(),
      mood: diaryMood,
      note: diaryNote.trim(),
    });
    setDiaryNote('');
    setDiaryError('');
  };

  const pendingCount = tasks.filter((t) => !t.completed).length;

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Personal Workspace</div>
          <h1 className="page-title">Diary &amp; Task Manager</h1>
          <p className="page-description">
            Keep homework, revision, and due dates organized by subject. Start with what is due next,
            then work through one subject at a time.
          </p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ListTodo size={18} color="var(--accent)" />
                Task Manager
              </h2>
              <p className="card-subtitle">
                {pendingCount} pending · {tasks.length - pendingCount} completed
              </p>
            </div>
            <div className="preset-row">
              {['ALL', 'PENDING', 'DONE'].map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`preset-chip ${taskFilter === f ? 'active' : ''}`}
                  onClick={() => setTaskFilter(f)}
                >
                  {f === 'ALL' ? 'All' : f === 'PENDING' ? 'Pending' : 'Done'}
                </button>
              ))}
              <button
                type="button"
                className={`preset-chip ${viewMode === 'kanban' ? 'active' : ''}`}
                onClick={() => setViewMode((v) => (v === 'list' ? 'kanban' : 'list'))}
              >
                {viewMode === 'kanban' ? 'List View' : 'Kanban Board'}
              </button>
            </div>
          </div>

          <section className="subject-plan" aria-labelledby="subject-plan-title">
            <div className="subject-plan-heading">
              <div>
                <h3 id="subject-plan-title">Your subjects</h3>
                <p>Choose a subject to see its assignments first.</p>
              </div>
              <button
                type="button"
                className={`preset-chip ${taskSubjectFilter === 'ALL' ? 'active' : ''}`}
                aria-pressed={taskSubjectFilter === 'ALL'}
                onClick={() => setTaskSubjectFilter('ALL')}
              >
                All subjects
              </button>
            </div>
            <div className="subject-plan-grid">
              {tasksBySubject.map(({ subject, total, pending }) => (
                <button
                  key={subject}
                  type="button"
                  className={`subject-plan-item ${taskSubjectFilter === subject ? 'active' : ''}`}
                  aria-pressed={taskSubjectFilter === subject}
                  onClick={() => setTaskSubjectFilter(subject)}
                >
                  <span className="subject-plan-name">{subject}</span>
                  <span className="subject-plan-count">
                    {pending ? `${pending} to do` : total ? 'Caught up' : 'No tasks yet'}
                  </span>
                </button>
              ))}
            </div>
          </section>

          <form onSubmit={handleAddTask} className="stack" style={{ gap: 10, marginBottom: 16 }}>
            <div className="field">
              <label className="field-label" htmlFor="task-title-input">
                New Task
              </label>
              <input
                id="task-title-input"
                type="text"
                className={`input ${taskError ? 'has-error' : ''}`}
                placeholder="e.g., Finish the fractions worksheet or revise Chapter 4"
                value={taskTitle}
                onChange={(e) => {
                  setTaskTitle(e.target.value);
                  setTaskError('');
                }}
              />
              {taskError && <span className="field-error">{taskError}</span>}
            </div>

            <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
              <select
                aria-label="Task subject"
                className="select"
                value={taskSubject}
                onChange={(e) => setTaskSubject(e.target.value)}
              >
                {subjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                aria-label="Task priority"
                className="select"
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value)}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p} Priority
                  </option>
                ))}
              </select>
              <input
                aria-label="Task due date"
                type="date"
                className="input"
                value={taskDue}
                onChange={(e) => setTaskDue(e.target.value)}
              />
            </div>

            <div>
              <button type="submit" className="btn btn-primary btn-sm">
                <Plus size={15} />
                Add Task
              </button>
            </div>
          </form>

          {filteredTasks.length === 0 ? (
            <EmptyState
              icon={ListTodo}
              title="No tasks in this view"
              description="Add your next assignment, chapter goal, or practice set above."
            />
          ) : viewMode === 'kanban' ? (
            <div className="kanban-grid">
              {[
                { key: 'todo', label: 'To Do' },
                { key: 'doing', label: 'Doing' },
                { key: 'done', label: 'Done' },
              ].map((col) => {
                const colTasks = filteredTasks.filter((t) => {
                  const st = t.status || (t.completed ? 'done' : 'todo');
                  return st === col.key;
                });
                return (
                  <div key={col.key} className="kanban-col">
                    <strong style={{ fontSize: 13 }}>{col.label} ({colTasks.length})</strong>
                    {colTasks.map((task) => (
                      <div
                        key={task.id}
                        style={{
                          padding: 10,
                          borderRadius: 8,
                          background: 'var(--bg-surface)',
                          border: '1px solid var(--border-subtle)',
                          fontSize: 13,
                        }}
                      >
                        <div style={{ fontWeight: 600, marginBottom: 4 }}>{task.title}</div>
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 6 }}>
                          <span className="badge badge-accent">{task.subject}</span>
                          <span className={`badge ${getPriorityBadge(task.priority)}`}>{task.priority}</span>
                        </div>
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                          {col.key !== 'todo' && (
                            <button type="button" className="preset-chip" onClick={() => onUpdateTaskStatus(task.id, 'todo')}>To Do</button>
                          )}
                          {col.key !== 'doing' && (
                            <button type="button" className="preset-chip" onClick={() => onUpdateTaskStatus(task.id, 'doing')}>Doing</button>
                          )}
                          {col.key !== 'done' && (
                            <button type="button" className="preset-chip" onClick={() => onUpdateTaskStatus(task.id, 'done')}>Done</button>
                          )}
                          {onStartSprintFromTask && (
                            <button type="button" className="preset-chip active" onClick={() => onStartSprintFromTask(task.subject)}>Sprint</button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="stack" style={{ gap: 8 }}>
              {filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className="session-item"
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid var(--border-subtle)',
                    background: task.completed ? 'var(--bg-subtle)' : 'var(--bg-surface)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, minWidth: 0 }}>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={task.completed ? `Mark ${task.title} incomplete` : `Complete ${task.title}`}
                      onClick={() => onToggleTask(task.id)}
                      style={{ border: 'none', background: 'transparent', width: 24, height: 24 }}
                    >
                      {task.completed ? (
                        <CheckCircle2 size={18} color="var(--success)" />
                      ) : (
                        <Circle size={18} color="var(--text-muted)" />
                      )}
                    </button>
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: 13.5,
                          textDecoration: task.completed ? 'line-through' : 'none',
                          color: task.completed ? 'var(--text-muted)' : 'var(--text-primary)',
                        }}
                      >
                        {task.title}
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                        <span className="badge badge-accent">{task.subject}</span>
                        <span className={`badge ${getPriorityBadge(task.priority)}`}>
                          {task.priority}
                        </span>
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          Due {formatDisplayDate(task.dueDate)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="icon-btn danger"
                    aria-label={`Delete task ${task.title}`}
                    onClick={() => onDeleteTask(task.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <BookHeart size={18} color="var(--accent)" />
                Personal Study Diary
              </h2>
              <p className="card-subtitle">
                Capture daily wins, blockers, and focus mood ({diaryEntries.length} entries)
              </p>
            </div>
          </div>

          <form onSubmit={handleAddDiary} className="stack" style={{ gap: 10, marginBottom: 16 }}>
            <div className="form-grid" style={{ gap: 10 }}>
              <div className="field">
                <label className="field-label" htmlFor="diary-date">
                  Date
                </label>
                <input
                  id="diary-date"
                  type="date"
                  className="input"
                  value={diaryDate}
                  onChange={(e) => setDiaryDate(e.target.value)}
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="diary-mood">
                  Focus Mood
                </label>
                <select
                  id="diary-mood"
                  className="select"
                  value={diaryMood}
                  onChange={(e) => setDiaryMood(e.target.value)}
                >
                  {MOODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="diary-note">
                Reflection Note
              </label>
              <textarea
                id="diary-note"
                rows={3}
                className={`input ${diaryError ? 'has-error' : ''}`}
                placeholder="What clicked today? What slowed you down? What will you tackle next?"
                value={diaryNote}
                onChange={(e) => {
                  setDiaryNote(e.target.value);
                  setDiaryError('');
                }}
              />
              {diaryError && <span className="field-error">{diaryError}</span>}
            </div>

            <div>
              <button type="submit" className="btn btn-primary btn-sm">
                <Plus size={15} />
                Save Diary Entry
              </button>
            </div>
          </form>

          {diaryEntries.length === 0 ? (
            <EmptyState
              icon={BookHeart}
              title="Your study diary is empty"
              description="Write your first reflection above to track mindset alongside study hours."
            />
          ) : (
            <div className="stack" style={{ gap: 10 }}>
              {diaryEntries.map((entry) => (
                <div
                  key={entry.id}
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-subtle)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 6,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <strong style={{ fontSize: 13 }}>{formatDisplayDate(entry.date)}</strong>
                      <span className="badge badge-accent">{entry.mood}</span>
                    </div>
                    <button
                      type="button"
                      className="icon-btn danger"
                      aria-label={`Delete diary entry from ${entry.date}`}
                      onClick={() => onDeleteDiaryEntry(entry.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <p style={{ fontSize: 13.5, color: 'var(--text-primary)', whiteSpace: 'pre-line' }}>
                    {entry.note}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
