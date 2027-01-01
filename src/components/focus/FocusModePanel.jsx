import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  CheckCircle2,
  ClipboardCheck,
  Copy,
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
  { id: 'com.instagram.android', label: 'Instagram', domains: ['instagram.com', 'www.instagram.com'] },
  { id: 'com.google.android.youtube', label: 'YouTube', domains: ['youtube.com', 'www.youtube.com', 'm.youtube.com'] },
  { id: 'com.whatsapp', label: 'WhatsApp', domains: ['web.whatsapp.com'] },
  { id: 'com.snapchat.android', label: 'Snapchat', domains: ['snapchat.com', 'web.snapchat.com'] },
  { id: 'org.telegram.messenger', label: 'Telegram', domains: ['web.telegram.org'] },
  { id: 'com.discord', label: 'Discord', domains: ['discord.com'] },
  { id: 'com.twitter.android', label: 'X / Twitter', domains: ['x.com', 'twitter.com'] },
  { id: 'com.reddit.frontpage', label: 'Reddit', domains: ['reddit.com', 'www.reddit.com'] },
  { id: 'com.facebook.katana', label: 'Facebook', domains: ['facebook.com', 'www.facebook.com'] },
  { id: 'com.netflix.mediaclient', label: 'Netflix', domains: ['netflix.com', 'www.netflix.com'] },
  { id: 'in.startv.hotstar', label: 'Hotstar', domains: ['hotstar.com', 'www.hotstar.com'] },
  { id: 'com.pubg.imobile', label: 'BGMI', domains: [] },
  { id: 'com.dts.freefireth', label: 'Free Fire', domains: [] },
  { id: 'com.dts.freefiremax', label: 'Free Fire MAX', domains: [] },
];

const PACKAGE_RE = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$/;
const DOMAIN_RE = /^(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/;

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
    apps: [
      'com.instagram.android',
      'com.snapchat.android',
      'org.telegram.messenger',
      'com.twitter.android',
      'com.reddit.frontpage',
      'com.facebook.katana',
    ],
    duration: 25,
  },
  {
    id: 'deep',
    label: 'Deep Work 50',
    apps: [
      'com.google.android.youtube',
      'com.discord',
      'com.netflix.mediaclient',
      'in.startv.hotstar',
      'com.pubg.imobile',
      'com.dts.freefireth',
      'com.dts.freefiremax',
    ],
    duration: 50,
  },
];

function getAndroidBridge() {
  try {
    return window.StudySprintAndroid || null;
  } catch {
    return null;
  }
}

function readNativeStatus() {
  const bridge = getAndroidBridge();
  if (!bridge) return null;
  try {
    const enabled = Boolean(bridge.isAccessibilityEnabled?.());
    const raw = bridge.getShieldStatus?.();
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        isAndroid: true,
        accessibilityEnabled: Boolean(parsed.accessibilityEnabled ?? enabled),
        active: Boolean(parsed.active),
        remainingSec: Number(parsed.remainingSec || 0),
        blockedCount: Number(parsed.blockedCount || 0),
      };
    }
    return {
      isAndroid: true,
      accessibilityEnabled: enabled,
      active: false,
      remainingSec: 0,
      blockedCount: 0,
    };
  } catch {
    return { isAndroid: true, accessibilityEnabled: false, active: false, remainingSec: 0, blockedCount: 0 };
  }
}

function playTone(kind = 'warn') {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    if (kind === 'done') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.12);
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.24);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
      osc.start();
      osc.stop(ctx.currentTime + 0.62);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.setValueAtTime(320, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    }
  } catch {
    // Ignore autoplay/audio denial
  }
}

export function FocusModePanel({ subjectList = [], onSprintComplete }) {
  const [selectedApps, setSelectedApps] = useState([
    'com.instagram.android',
    'com.google.android.youtube',
    'com.snapchat.android',
  ]);
  const [customDomains, setCustomDomains] = useState(() => {
    try {
      const parsed = JSON.parse(window.localStorage.getItem('studysprint_custom_blocks') || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [customInput, setCustomInput] = useState('');
  const [strictMode, setStrictMode] = useState(true);
  const [soundAlerts, setSoundAlerts] = useState(true);
  const [cleanStreak, setCleanStreak] = useState(() =>
    Number(window.localStorage.getItem('studysprint_shield_streak') || '0')
  );
  const [durationMin, setDurationMin] = useState(25);
  const [subject, setSubject] = useState(subjectList[0] || 'Mathematics');
  const [shieldActive, setShieldActive] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [distractionBreaks, setDistractionBreaks] = useState(0);
  const [totalAwaySec, setTotalAwaySec] = useState(0);
  const [nativeBlockedCount, setNativeBlockedCount] = useState(0);
  const [breakModal, setBreakModal] = useState(null); // { reason, awaySec }
  const [copiedHosts, setCopiedHosts] = useState(false);
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [statusTone, setStatusTone] = useState('info'); // 'info' | 'warning' | 'success'
  const [nativeState, setNativeState] = useState(() => readNativeStatus());

  const panelRef = useRef(null);
  const endTimeRef = useRef(0);
  const breaksRef = useRef(0);
  const leftAtRef = useRef(0);
  const lastBreakAtRef = useRef(0);
  const completedRef = useRef(false);
  const origTitleRef = useRef(typeof document !== 'undefined' ? document.title : 'StudySprint');
  const onSprintCompleteRef = useRef(onSprintComplete);

  useEffect(() => {
    onSprintCompleteRef.current = onSprintComplete;
  }, [onSprintComplete]);

  useEffect(() => {
    breaksRef.current = distractionBreaks;
  }, [distractionBreaks]);

  // Keep selected subject valid when subjectList updates after onboarding/sync
  useEffect(() => {
    if (subjectList.length > 0 && !subjectList.includes(subject)) {
      setSubject(subjectList[0]);
    }
  }, [subjectList, subject]);

  // Sync fullscreen state even if user presses Escape
  useEffect(() => {
    const onFullscreenChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Prevent accidental tab close when Strict Mode + Shield are active
  useEffect(() => {
    if (!shieldActive || !strictMode) return undefined;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = 'Focus Shield is active. Leave your sprint early?';
      return e.returnValue;
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [shieldActive, strictMode]);

  // Live tab title urgency indicator
  useEffect(() => {
    if (!shieldActive) {
      document.title = origTitleRef.current;
      return undefined;
    }
    const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const ss = String(secondsLeft % 60).padStart(2, '0');
    document.title = document.hidden
      ? `COME BACK! · ${mm}:${ss} | StudySprint`
      : `Locked ${mm}:${ss} · ${subject} | StudySprint`;
    return () => {
      document.title = origTitleRef.current;
    };
  }, [shieldActive, secondsLeft, subject]);

  // Listen for Android APK status & real-time app-block events
  useEffect(() => {
    const refreshNative = () => {
      const status = readNativeStatus();
      if (!status) return;
      setNativeState(status);
      setNativeBlockedCount(status.blockedCount || 0);
      if (status.active && status.remainingSec > 0 && !shieldActive) {
        endTimeRef.current = Date.now() + status.remainingSec * 1000;
        setSecondsLeft(status.remainingSec);
        setShieldActive(true);
      }
    };

    refreshNative();
    const onAppBlocked = (e) => {
      const pkg = e?.detail?.packageName || 'a distracting app';
      const count = Number(e?.detail?.blockedCount || 0);
      setNativeBlockedCount((prev) => Math.max(prev + 1, count));
      setDistractionBreaks((prev) => prev + 1);
      setBreakModal({ reason: `Android APK blocked ${pkg}`, awaySec: 0 });
      if (soundAlerts) playTone('warn');
      setStatusTone('warning');
      setStatusMessage(`Focus Shield blocked ${pkg} and brought you back. Stay locked in!`);
    };

    window.addEventListener('focus', refreshNative);
    window.addEventListener('studysprint-app-blocked', onAppBlocked);
    return () => {
      window.removeEventListener('focus', refreshNative);
      window.removeEventListener('studysprint-app-blocked', onAppBlocked);
    };
  }, [shieldActive, soundAlerts]);

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  // Drift-free wall-clock countdown
  useEffect(() => {
    if (!shieldActive) return undefined;
    completedRef.current = false;

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);

      if (remaining <= 0 && !completedRef.current) {
        completedRef.current = true;
        setShieldActive(false);
        setBreakModal(null);
        document.title = origTitleRef.current;
        const totalBreaks = breaksRef.current;
        if (totalBreaks === 0) {
          setCleanStreak((s) => {
            const next = s + 1;
            window.localStorage.setItem('studysprint_shield_streak', String(next));
            return next;
          });
        }
        try {
          getAndroidBridge()?.stopFocusShield?.();
        } catch {
          // Standard browser
        }
        if (soundAlerts) playTone('done');
        setStatusTone('success');
        setStatusMessage(
          `Focus Shield completed! ${durationMin}m of ${subject} locked in with ${totalBreaks} distraction break${totalBreaks === 1 ? '' : 's'}.`
        );
        onSprintCompleteRef.current?.({ subject, minutes: durationMin });
      }
    };

    tick();
    const timer = window.setInterval(tick, 500);
    return () => window.clearInterval(timer);
  }, [shieldActive, durationMin, subject, soundAlerts]);

  // Real tab-switch + window-blur detection with exact away duration & modal warning
  const markLeft = useCallback(() => {
    if (!leftAtRef.current) {
      leftAtRef.current = Date.now();
    }
  }, []);

  const markReturned = useCallback(
    (reason) => {
      const now = Date.now();
      if (!leftAtRef.current) return;
      const awaySec = Math.max(1, Math.round((now - leftAtRef.current) / 1000));
      leftAtRef.current = 0;
      if (awaySec < 2 || now - lastBreakAtRef.current < 1500) return;
      lastBreakAtRef.current = now;
      setDistractionBreaks((prev) => prev + 1);
      setTotalAwaySec((prev) => prev + awaySec);
      setBreakModal({ reason, awaySec });
      if (soundAlerts) playTone('warn');
      setStatusTone('warning');
      setStatusMessage(`Distraction detected (${reason} for ${awaySec}s). Lock back into ${subject}!`);
    },
    [subject, soundAlerts]
  );

  useEffect(() => {
    if (!shieldActive) {
      leftAtRef.current = 0;
      return undefined;
    }
    const handleVisibility = () => {
      if (document.hidden) markLeft();
      else markReturned('switched tab or minimized');
    };
    const handleBlur = () => {
      if (document.hasFocus && !document.hasFocus()) markLeft();
    };
    const handleFocus = () => markReturned('left StudySprint window');

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
    };
  }, [shieldActive, markLeft, markReturned]);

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
    const cleaned = customInput.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
    if (!cleaned || customDomains.includes(cleaned)) return;
    const next = [...customDomains, cleaned];
    setCustomDomains(next);
    window.localStorage.setItem('studysprint_custom_blocks', JSON.stringify(next));
    setCustomInput('');
    if (nativeState?.isAndroid && !PACKAGE_RE.test(cleaned)) {
      setStatusTone('warning');
      setStatusMessage(
        `"${cleaned}" added to web/hosts blocklist. To hard-block an Android app in the APK, add its package ID (e.g., org.telegram.messenger).`
      );
    }
  };

  const removeCustomBlock = (item) => {
    if (shieldActive) return;
    const next = customDomains.filter((d) => d !== item);
    setCustomDomains(next);
    window.localStorage.setItem('studysprint_custom_blocks', JSON.stringify(next));
  };

  const buildHostsBlocklist = () => {
    const domains = new Set();
    selectedApps.forEach((id) => {
      const app = DISTRACTING_APPS.find((a) => a.id === id);
      app?.domains?.forEach((d) => domains.add(d));
    });
    customDomains.forEach((entry) => {
      const clean = entry.trim().toLowerCase();
      if (DOMAIN_RE.test(clean) && !PACKAGE_RE.test(clean)) {
        domains.add(clean);
        if (!clean.startsWith('www.')) domains.add(`www.${clean}`);
      } else if (DOMAIN_RE.test(clean) && clean.endsWith('.com')) {
        domains.add(clean);
      }
    });
    if (domains.size === 0) return '';
    return [
      '# StudySprint Focus Shield — PC Website Blocklist',
      '# Paste into C:\\Windows\\System32\\drivers\\etc\\hosts (Admin) or /etc/hosts (Mac/Linux)',
      ...Array.from(domains).map((d) => `127.0.0.1 ${d}`),
      '# Remove these lines when your exam sprint ends.',
    ].join('\n');
  };

  const handleCopyHosts = async () => {
    const text = buildHostsBlocklist();
    if (!text) {
      setStatusTone('warning');
      setStatusMessage('Select at least one website-based app (Instagram, YouTube, Reddit, etc.) first.');
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopiedHosts(true);
      setStatusTone('success');
      setStatusMessage('Copied PC hosts blocklist! Paste into your hosts file (or router/site blocker) for hard system-wide website blocking.');
      window.setTimeout(() => setCopiedHosts(false), 3000);
    } catch {
      setStatusTone('warning');
      setStatusMessage('Could not access clipboard. Check browser permissions.');
    }
  };

  const startShield = () => {
    const allTargets = [...selectedApps, ...customDomains];
    const packageIds = allTargets.filter((entry) => typeof entry === 'string' && PACKAGE_RE.test(entry.trim()));
    const bridge = getAndroidBridge();

    setDistractionBreaks(0);
    setTotalAwaySec(0);
    setNativeBlockedCount(0);
    setBreakModal(null);
    leftAtRef.current = 0;
    lastBreakAtRef.current = 0;
    endTimeRef.current = Date.now() + durationMin * 60 * 1000;
    setSecondsLeft(durationMin * 60);

    if (bridge) {
      let enabled = false;
      try {
        enabled = Boolean(bridge.isAccessibilityEnabled?.());
      } catch {
        enabled = false;
      }
      if (!enabled) {
        setStatusTone('warning');
        setStatusMessage(
          'Enable "StudySprint Focus Shield" in Android Accessibility Settings first so distracting apps are actually blocked.'
        );
        try {
          bridge.openAccessibilitySettings?.();
        } catch {
          // ignore
        }
        return;
      }

      try {
        const ok = bridge.startFocusShield?.(JSON.stringify(packageIds), durationMin);
        if (ok === false) {
          setStatusTone('warning');
          setStatusMessage(
            'Android Focus Shield could not start. Verify Accessibility permission is ON and try again.'
          );
          return;
        }
      } catch {
        setStatusTone('warning');
        setStatusMessage('Could not communicate with Android blocker service.');
        return;
      }

      setShieldActive(true);
      setStatusTone('success');
      setStatusMessage(`Android Focus Shield active! Hard-blocking ${packageIds.length} app${packageIds.length === 1 ? '' : 's'} for ${durationMin}m.`);
      return;
    }

    setShieldActive(true);
    setStatusTone('info');
    setStatusMessage(
      'Web Focus Shield active! Tab switches, away time, title alerts & close-guard are live. Use "Copy PC Blocklist" or the Android APK for hard OS-level blocking.'
    );
  };

  const stopShield = () => {
    if (strictMode && secondsLeft > 0) {
      const ok = window.confirm('Strict Mode is enabled. End Focus Shield early?');
      if (!ok) return;
    }
    setShieldActive(false);
    setBreakModal(null);
    document.title = origTitleRef.current;
    setStatusTone('info');
    setStatusMessage('Focus Shield ended early. Stay locked in on your next sprint.');
    try {
      getAndroidBridge()?.stopFocusShield?.();
    } catch {
      // Standard browser
    }
  };

  const openAndroidAccessibility = () => {
    const bridge = getAndroidBridge();
    if (bridge?.openAccessibilitySettings) {
      try {
        bridge.openAccessibilitySettings();
        return;
      } catch {
        // fallback below
      }
    }
    setStatusTone('info');
    setStatusMessage(
      'Inside the Android APK, this opens Android Accessibility Settings to turn on StudySprint Focus Shield.'
    );
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && panelRef.current) {
        await panelRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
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
      setStatusTone('info');
      setStatusMessage(
        'On Android Chrome: tap Menu (⋮) → "Install app" or "Add to Home screen" to run StudySprint full-screen.'
      );
    }
  };

  const totalSec = durationMin * 60;
  const pctDone = shieldActive ? Math.min(100, Math.round(((totalSec - secondsLeft) / Math.max(1, totalSec)) * 100)) : 0;
  const integrity = Math.max(0, 100 - distractionBreaks * 15);
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div ref={panelRef} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {breakModal && shieldActive && (
        <div className="modal-backdrop" role="alertdialog" aria-modal="true" aria-label="Focus break detected">
          <div className="modal-panel" style={{ maxWidth: 420, textAlign: 'center' }}>
            <div style={{ width: 52, height: 52, borderRadius: 16, margin: '0 auto 12px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--warning-bg)', border: '1px solid var(--warning-border)', color: 'var(--warning)' }}>
              <AlertTriangle size={26} />
            </div>
            <h2 className="card-title" style={{ fontSize: 20 }}>Focus Break Detected</h2>
            <p className="card-subtitle" style={{ marginTop: 6 }}>
              {breakModal.reason}
              {breakModal.awaySec > 0 ? ` — away for ${breakModal.awaySec}s.` : '.'}
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, margin: '14px 0', fontFamily: 'var(--font-mono)', fontSize: 13 }}>
              <span className="badge">Integrity: {integrity}%</span>
              <span className="badge">Breaks: {distractionBreaks}</span>
              <span className="badge">{mins}:{secs} left</span>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
              Lock back into <strong>{subject}</strong> — protect your focus streak.
            </p>
            <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={() => setBreakModal(null)}>
              Resume Locked Sprint
            </button>
          </div>
        </div>
      )}

      {showInstallHelp && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Android APK install guide">
          <div className="modal-panel" style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <div>
                <h2 className="card-title">Android APK Install Guide (v1.2.0)</h2>
                <p className="card-subtitle">Why Android warns on sideloaded Focus Shield APKs &amp; how to install safely</p>
              </div>
              <button type="button" className="icon-btn" aria-label="Close install guide" onClick={() => setShowInstallHelp(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="stack" style={{ gap: 10, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              <p>
                <strong>1. If Google Play Protect says &ldquo;Unsafe app blocked&rdquo;:</strong> Tap <em>More details</em> → <em>Install anyway</em>. Any app installed outside Google Play that includes an Accessibility focus blocker triggers this warning automatically.
              </p>
              <p>
                <strong>2. If Accessibility toggle is greyed out (Android 13–15):</strong> Open phone <em>Settings → Apps → StudySprint → ⋮ (top-right) → Allow restricted settings</em>, then return to Accessibility and turn ON <strong>StudySprint Focus Shield</strong>.
              </p>
              <p>
                <strong>3. Samsung / Xiaomi / Realme users:</strong> If you previously installed an older v1.0/v1.1 debug APK, <strong>uninstall the old APK first</strong> before installing the new signed v1.2.0 Release APK.
              </p>
              <p style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                Privacy guarantee: StudySprint only checks foreground app package names during an active sprint (<code>canRetrieveWindowContent=false</code>) — it never reads messages, screens, or passwords.
              </p>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowInstallHelp(false)}>
                  Got It
                </button>
                <a
                  href="./downloads/StudySprint-FocusShield.apk"
                  download="StudySprint-FocusShield.apk"
                  className="btn btn-primary btn-sm"
                >
                  <Download size={14} />
                  Download v1.2.0 APK
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="card-header" style={{ marginBottom: 0 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Shield size={18} color="var(--accent)" />
            <h2 className="card-title">Focus Shield &amp; Web/App Blocker</h2>
            <span className="badge" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Flame size={12} color="#eab308" />
              {cleanStreak} clean sprint{cleanStreak === 1 ? '' : 's'}
            </span>
            {nativeState?.isAndroid && (
              <span className="badge">
                {nativeState.accessibilityEnabled ? 'APK Blocker: Ready' : 'APK Permission Off'}
              </span>
            )}
          </div>
          <p className="card-subtitle">
            {nativeState?.isAndroid
              ? 'Native Android Focus Shield connected — hard-blocks selected distracting apps during active sprints.'
              : 'Live tab-switch interception, away-time tracking, close-guard, audio alerts, PC hosts blocklist & Android APK.'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setSoundAlerts((v) => !v)}
            title="Toggle warning & completion chimes"
          >
            {soundAlerts ? <Bell size={14} /> : <BellOff size={14} />}
            {soundAlerts ? 'Alerts On' : 'Alerts Off'}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={toggleFullscreen}
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            {isFullscreen ? 'Exit Lock View' : 'Fullscreen Lock'}
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className={`banner ${statusTone}`} role="status">
          <div className="banner-main">
            {statusTone === 'warning' ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
            <span>{statusMessage}</span>
          </div>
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
          Strict Mode (close &amp; exit guard)
        </label>
      </div>

      <div>
        <div className="field-label" style={{ marginBottom: 8 }}>
          Blocked Targets ({selectedApps.length + customDomains.length} active)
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

        <form onSubmit={addCustomBlock} style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <input
            type="text"
            className="input"
            style={{ flex: '1 1 240px', maxWidth: 420 }}
            disabled={shieldActive}
            placeholder="Add website (tiktok.com) or Android pkg (org.telegram.messenger)"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
          />
          <button type="submit" className="btn btn-secondary btn-sm" disabled={shieldActive || !customInput.trim()}>
            <Plus size={14} />
            Block
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopyHosts}>
            {copiedHosts ? <ClipboardCheck size={14} /> : <Copy size={14} />}
            {copiedHosts ? 'Copied Hosts List!' : 'Copy PC Blocklist'}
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
                {(subjectList.length ? subjectList : ['Mathematics', 'Physics', 'English']).map((s) => (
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
            <span style={{ fontSize: 13, color: distractionBreaks > 0 ? 'var(--warning)' : 'var(--text-muted)' }}>
              {distractionBreaks === 0
                ? 'Integrity: 100% · 0 breaks'
                : `Integrity: ${integrity}% · ${distractionBreaks} break${distractionBreaks > 1 ? 's' : ''}${totalAwaySec > 0 ? ` (${totalAwaySec}s away)` : ''}${nativeBlockedCount > 0 ? ` · ${nativeBlockedCount} blocked` : ''}`}
            </span>
          </div>
        </div>

        <div
          style={{
            padding: 18,
            borderRadius: 16,
            border: `1.5px solid ${shieldActive ? 'var(--accent)' : 'var(--border-subtle)'}`,
            background: shieldActive
              ? 'linear-gradient(135deg, rgba(37, 99, 235, 0.08), rgba(6, 182, 212, 0.08))'
              : 'var(--bg-subtle)',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: shieldActive ? 'var(--accent)' : 'var(--text-muted)' }}>
            {shieldActive ? `SHIELD ACTIVE · ${subject.toUpperCase()}` : 'SHIELD STANDBY'}
          </div>
          <div style={{ fontSize: 38, fontWeight: 800, fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums', margin: '6px 0' }}>
            {mins}:{secs}
          </div>
          <div className="progress-track" style={{ height: 6, marginBottom: 8 }}>
            <div className="progress-fill" style={{ width: `${pctDone}%` }} />
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            {nativeState?.isAndroid ? 'Hard-blocking' : 'Guarding'} {selectedApps.length + customDomains.length} target{selectedApps.length + customDomains.length === 1 ? '' : 's'} · {pctDone}% done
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
            <div style={{ fontWeight: 700, fontSize: 14 }}>StudySprint Android Focus Shield APK (v1.2.0 Release)</div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              Signed non-debuggable release with app icon — hard-blocks Instagram, YouTube, Telegram, BGMI, Free Fire &amp; custom packages.
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowInstallHelp(true)}>
            <SettingsIcon size={14} />
            Install Help
          </button>

          <button type="button" className="btn btn-secondary btn-sm" onClick={handleInstallPwa}>
            <Smartphone size={14} />
            Install Mobile App
          </button>

          <button type="button" className="btn btn-ghost btn-sm" onClick={openAndroidAccessibility}>
            <SettingsIcon size={14} />
            Android Blocker Permission
          </button>

          <a
            href="./downloads/StudySprint-FocusShield.apk"
            download="StudySprint-FocusShield.apk"
            className="btn btn-primary btn-sm"
            title="Download StudySprint Focus Shield v1.1.0 APK directly"
          >
            <Download size={14} />
            Download Android APK
          </a>
        </div>
      </div>
    </div>
  );
}
