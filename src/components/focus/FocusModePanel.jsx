import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Lock,
  Maximize2,
  Minimize2,
  Shield,
  ShieldAlert,
  Smartphone,
} from 'lucide-react';

const DISTRACTING_APPS = [
  { id: 'com.instagram.android', label: 'Instagram' },
  { id: 'com.google.android.youtube', label: 'YouTube' },
  { id: 'com.whatsapp', label: 'WhatsApp' },
  { id: 'com.snapchat.android', label: 'Snapchat' },
  { id: 'com.discord', label: 'Discord' },
  { id: 'com.twitter.android', label: 'X / Twitter' },
  { id: 'com.reddit.frontpage', label: 'Reddit' },
  { id: 'com.pubg.imobile', label: 'Mobile Games' },
];

export function FocusModePanel({ subjectList = [], onSprintComplete }) {
  const [selectedApps, setSelectedApps] = useState([
    'com.instagram.android',
    'com.google.android.youtube',
    'com.snapchat.android',
  ]);
  const [durationMin, setDurationMin] = useState(25);
  const [subject, setSubject] = useState(subjectList[0] || 'Mathematics');
  const [shieldActive, setShieldActive] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [distractionBreaks, setDistractionBreaks] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [apkAvailable, setApkAvailable] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');

  const panelRef = useRef(null);

  useEffect(() => {
    fetch('./downloads/StudySprint-FocusShield.apk', { method: 'HEAD' })
      .then((res) => {
        if (res.ok && !res.headers.get('content-type')?.includes('text/html')) {
          setApkAvailable(true);
        }
      })
      .catch(() => {});

    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  useEffect(() => {
    if (!shieldActive) return undefined;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setShieldActive(false);
          setStatusMessage(
            `Focus Shield completed! ${durationMin}m of ${subject} locked in with ${distractionBreaks} tab switches.`
          );
          if (onSprintComplete) {
            onSprintComplete({ subject, minutes: durationMin });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [shieldActive, durationMin, subject, distractionBreaks, onSprintComplete]);

  useEffect(() => {
    if (!shieldActive) return undefined;
    const handleVisibility = () => {
      if (document.hidden) {
        setDistractionBreaks((prev) => prev + 1);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [shieldActive]);

  const toggleApp = (appId) => {
    if (shieldActive) return;
    setSelectedApps((prev) =>
      prev.includes(appId) ? prev.filter((id) => id !== appId) : [...prev, appId]
    );
  };

  const startShield = () => {
    setStatusMessage('');
    setDistractionBreaks(0);
    setSecondsLeft(durationMin * 60);
    setShieldActive(true);
    try {
      window.StudySprintAndroid?.startFocusShield(JSON.stringify(selectedApps), durationMin);
    } catch {
      // Running in standard browser
    }
  };

  const stopShield = () => {
    setShieldActive(false);
    setStatusMessage('Focus Shield paused early. Stay locked in on your next sprint.');
    try {
      window.StudySprintAndroid?.stopFocusShield();
    } catch {
      // Running in standard browser
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && panelRef.current) {
        await panelRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  const handleInstallPwa = async () => {
    if (installPrompt) {
      installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
    } else {
      setStatusMessage(
        'On Android Chrome: tap Menu (⋮) → "Install app" or "Add to Home screen" to run StudySprint full-screen.'
      );
    }
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div ref={panelRef} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card-header" style={{ marginBottom: 0 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Shield size={18} color="var(--accent)" />
            <h2 className="card-title">Focus Shield &amp; App Blocker</h2>
          </div>
          <p className="card-subtitle">
            Lock out distracting apps during study sprints. Detects tab switches in browser and pairs with the Android Focus Shield app.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={toggleFullscreen}
        >
          {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          {isFullscreen ? 'Exit Lock View' : 'Fullscreen Lock'}
        </button>
      </div>

      {statusMessage && (
        <div className="banner info" role="status">
          <CheckCircle2 size={16} />
          <span>{statusMessage}</span>
        </div>
      )}

      <div>
        <div className="field-label" style={{ marginBottom: 8 }}>
          Apps to Block During Sprint ({selectedApps.length} selected)
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {DISTRACTING_APPS.map((app) => {
            const active = selectedApps.includes(app.id);
            return (
              <button
                key={app.id}
                type="button"
                disabled={shieldActive}
                onClick={() => toggleApp(app.id)}
                className={`pill-btn ${active ? 'active' : ''}`}
              >
                <Lock size={12} />
                {app.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'center' }}>
        <div className="stack" style={{ gap: 10 }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <div className="field" style={{ flex: 1, minWidth: 140 }}>
              <label className="field-label" htmlFor="shield-subject">Sprint Subject</label>
              <select
                id="shield-subject"
                className="select"
                disabled={shieldActive}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              >
                {(subjectList.length ? subjectList : ['Mathematics', 'Science', 'English']).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="field" style={{ width: 130 }}>
              <label className="field-label" htmlFor="shield-duration">Duration</label>
              <select
                id="shield-duration"
                className="select"
                disabled={shieldActive}
                value={durationMin}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setDurationMin(val);
                  setSecondsLeft(val * 60);
                }}
              >
                <option value={15}>15 min</option>
                <option value={25}>25 min</option>
                <option value={45}>45 min</option>
                <option value={60}>60 min</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            {!shieldActive ? (
              <button type="button" className="btn btn-primary" onClick={startShield}>
                <Shield size={16} />
                Activate Focus Shield
              </button>
            ) : (
              <button type="button" className="btn btn-danger" onClick={stopShield}>
                <ShieldAlert size={16} />
                End Focus Shield
              </button>
            )}
            <span style={{ fontSize: 13, color: distractionBreaks > 0 ? 'var(--amber)' : 'var(--text-muted)' }}>
              {distractionBreaks === 0
                ? '0 distraction switches'
                : `${distractionBreaks} tab switch${distractionBreaks > 1 ? 'es' : ''} detected`}
            </span>
          </div>
        </div>

        <div
          style={{
            padding: 16,
            borderRadius: 12,
            border: `1px solid ${shieldActive ? 'var(--accent)' : 'var(--border-subtle)'}`,
            background: 'var(--bg-subtle)',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            {shieldActive ? 'SHIELD ACTIVE · STAY ON TASK' : 'SHIELD STANDBY'}
          </div>
          <div style={{ fontSize: 34, fontWeight: 800, fontVariantNumeric: 'tabular-nums', margin: '4px 0' }}>
            {mins}:{secs}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            Blocking {selectedApps.length} app{selectedApps.length === 1 ? '' : 's'}
          </div>
        </div>
      </div>

      <div
        style={{
          borderTop: '1px solid var(--border-subtle)',
          paddingTop: 14,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="kpi-icon accent">
            <Smartphone size={17} />
          </span>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>StudySprint Android App (System App Blocker)</div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              {apkAvailable
                ? 'Signed Android APK ready with AccessibilityService app blocking.'
                : 'Install as Android Web App now, or build the native AccessibilityService APK via android-app/ + GitHub Actions.'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleInstallPwa}>
            <Smartphone size={14} />
            Install Mobile App
          </button>

          {apkAvailable ? (
            <a
              href="./downloads/StudySprint-FocusShield.apk"
              download="StudySprint-FocusShield.apk"
              className="btn btn-primary btn-sm"
            >
              <Download size={14} />
              Download APK
            </a>
          ) : (
            <span
              className="badge"
              title="Compile android-app/ in Android Studio or GitHub Actions to publish public/downloads/StudySprint-FocusShield.apk"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 10px',
                fontSize: 12,
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <AlertTriangle size={13} color="var(--amber)" />
              APK source ready in android-app/
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
