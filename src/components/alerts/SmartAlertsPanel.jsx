import { AlertTriangle, CheckCircle2, Info, Target } from 'lucide-react';

function getAlertIcon(alert) {
  if (alert.severity === 'success') return CheckCircle2;
  if (alert.type === 'weekly_goal') return Target;
  if (alert.severity === 'warning' || alert.severity === 'danger') return AlertTriangle;
  return Info;
}

export function SmartAlertsPanel({ alerts, onAction }) {
  if (!alerts || alerts.length === 0) return null;

  return (
    <section aria-label="Smart study alerts">
      <div className="alerts-list">
        {alerts.map((alert) => {
          const Icon = getAlertIcon(alert);
          return (
            <div key={alert.id} className={`alert-card ${alert.severity}`}>
              <div className="banner-main">
                <Icon size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div className="alert-card-title">{alert.title}</div>
                  <div className="alert-card-msg">{alert.message}</div>
                </div>
              </div>
              {onAction && alert.subject && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onAction(alert.subject)}
                >
                  Log session
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
