import { X } from 'lucide-react';
import { SessionForm } from '../forms/SessionForm';

export function SessionEditModal({
  session,
  subjects,
  existingSessions,
  onSave,
  onClose,
}) {
  if (!session) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-session-title"
    >
      <div className="modal-panel">
        <div className="modal-header">
          <div>
            <h3 id="edit-session-title" className="card-title">
              Edit Study Session
            </h3>
            <p className="card-subtitle">
              Updates will immediately recalculate dashboard metrics and alerts.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close edit dialog"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        <SessionForm
          subjects={subjects}
          existingSessions={existingSessions}
          initialValues={session}
          editingId={session.id}
          submitLabel="Save Changes"
          onCancel={onClose}
          onSubmit={(cleaned) => {
            onSave(session.id, cleaned);
            onClose();
          }}
        />
      </div>
    </div>
  );
}
