import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Flame,
  Lock,
  Maximize2,
  Minimize2,
  Plus,
  Settings as SettingsIcon,
  Shield,
  ShieldAlert,
  Smartphone,
  X,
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

const PRESETS = [
  {
    id: 'exam',
    label: 'Exam Lockdown',
    apps: DISTRACTING_APPS.map((a) => a.id),
    duration: 45,
  },
  {
    id: 'detox',
    label: 'Social Detox',
    apps: ['com.instagram.android', 'com.snapchat.android', 'com.twitter.android', 'com.reddit.frontpage'],
    duration: 25,
  },
  {
    id: 'deep',
    label: 'Deep Work 50',
    apps: ['com.google.android.youtube', 'com.discord', 'com.pubg.imobile'],
    duration: 50,
  },
];

export function FocusModePanel({ subjectList = [], onSprintComplete }) {
  const [selectedApps, setSelectedApps] = useState([
    'com.instagram.android',
    'com.google.android.youtube',
    'com.snapchat.android',
  ]);
  const [customDomains, setCustomDomains] = useState(() => {
    try {
      return JSON.parse(window.localStorage.getItem('studysprint_custom_blocks') || '[]');
    } catch {
      return [];
    }
  });
  const [customInput, setCustomInput] = useState('');
  const [strictMode, setStrictMode] = useState(true);
  const [cleanStreak, setCleanStreak] = useState(() => {
    return Number(window.localStorage.getItem('studysprint_shield_streak') || '0');
  });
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
          if (distractionBreaks === 0) {
            setCleanStreak((s) => {
              const next = s + 1;
              window.localStorage.setItem('studysprint_shield_streak', String(next));
              return next;
            });
          }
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

  const applyPreset = (preset) => {
    if (shieldActive) return;
    setSelectedApps(preset.apps);
    setDurationMin(preset.duration);
    setSecondsLeft(preset.duration * 60);
  };

  const addCustomBlock = (e) => {
    e.preventDefault();
    const cleaned = customInput.trim();
    if (!cleaned || customDomains.includes(cleaned)) return;
    const next = [...customDomains, cleaned];
    setCustomDomains(next);
    window.localStorage.setItem('studysprint_custom_blocks', JSON.stringify(next));
    setCustomInput('');
  };

  const removeCustomBlock = (item) => {
    if (shieldActive) return;
    const next = customDomains.filter((d) => d !== item);
    setCustomDomains(next);
    window.localStorage.setItem('studysprint_custom_blocks', JSON.stringify(next));
  };

  const startShield = () => {
    setStatusMessage('');
    setDistractionBreaks(0);
    setSecondsLeft(durationMin * 60);
    setShieldActive(true);
    try {
      window.StudySprintAndroid?.startFocusShield(
        JSON.stringify([...selectedApps, ...customDomains]),
        durationMin
      );
    } catch {
      // Standard browser
    }
  };

  const stopShield = () => {
    if (strictMode && secondsLeft > 0) {
      const ok = window.confirm('Strict Mode is enabled. End Focus Shield early?');
      if (!ok) return;
    }
    setShieldActive(false);
    setStatusMessage('Focus Shield paused early. Stay locked in on your next sprint.');
    try {
      window.StudySprintAndroid?.stopFocusShield();
    } catch {
      // Standard browser
    }
  };

  const openAndroidAccessibility = () => {
    try {
      if (window.StudySprintAndroid?.openAccessibilitySettings) {
        window.StudySprintAndroid.openAccessibilitySettings();
        return;
      }
    } catch {
      // Not inside APK
    }
    setStatusMessage(
      'Inside the Android APK, this opens Android Accessibility Settings to enable StudySprint Focus Shield.'
    );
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

  const integrity = Math.max(0, 100 - distractionBreaks * 15);
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div ref={panelRef} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card-header" style={{ marginBottom: 0 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Shield size={18} color="var(--accent)" />
            <h2 className="card-title">Focus Shield &amp; App Blocker</h2>
            <span className="badge" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Flame size={12} color="var(--amber)" />
              {cleanStreak} clean sprint{cleanStreak === 1 ? '' : 's'}
            </span>
          </div>
          <p className="card-subtitle">
            Lock out distracting apps during study sprints. Detects tab switches in browser and pairs with Android AccessibilityService blocking.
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

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span className="field-label" style={{ margin: 0 }}>Quick Presets:</span>
        {PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            disabled={shieldActive}
            className="preset-chip"
            onClick={() => applyPreset(preset)}
          >
            {preset.label} ({preset.duration}m)
          </button>
        ))}
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, marginLeft: 'auto', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={strictMode}
            disabled={shieldActive}
            onChange={(e) => setStrictMode(e.target.checked)}
          />
          Strict Mode (confirm early exit)
        </label>
      </div>

      <div>
        <div className="field-label" style={{ marginBottom: 8 }}>
          Apps to Block During Sprint ({selectedApps.length + customDomains.length} active)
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
          {customDomains.map((item) => (
            <span key={item} className="pill-btn active" style={{ gap: 6 }}>
              <Lock size={12} />
              {item}
              {!shieldActive && (
                <button
                  type="button"
                  onClick={() => removeCustomBlock(item)}
                  aria-label={`Remove ${item}`}
                  style={{ border: 'none', background: 'transparent', color: 'inherit', padding: 0, cursor: 'pointer', display: 'inline-flex' }}
                >
                  <X size={12} />
                </button>
              )}
            </span>
          ))}
        </div>

        <form onSubmit={addCustomBlock} style={{ display: 'flex', gap: 8, marginTop: 10, maxWidth: 420 }}>
          <input
            type="text"
            className="input"
            disabled={shieldActive}
            placeholder="Add custom app package or site (e.g. tiktok.com)"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
          />
          <button type="submit" className="btn btn-secondary btn-sm" disabled={shieldActive || !customInput.trim()}>
            <Plus size={14} />
            Block
          </button>
        </form>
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
                <option value={50}>50 min</option>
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
                ? 'Integrity: 100% · 0 switches'
                : `Integrity: ${integrity}% · ${distractionBreaks} switch${distractionBreaks > 1 ? 'es' : ''}`}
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
            Blocking {selectedApps.length + customDomains.length} target{selectedApps.length + customDomains.length === 1 ? '' : 's'}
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
                : 'Install as offline Android PWA now, or build the native AccessibilityService APK via android-app/ + GitHub Actions.'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleInstallPwa}>
            <Smartphone size={14} />
            Install Mobile App
          </button>

          <button type="button" className="btn btn-ghost btn-sm" onClick={openAndroidAccessibility}>
            <SettingsIcon size={14} />
            Android Blocker Permission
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
