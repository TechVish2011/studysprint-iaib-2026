import { useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Bot,
  CheckCircle2,
  Compass,
  Download,
  Lock,
  NotebookPen,
  PlayCircle,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  loginAccount,
  loginWithGoogleCredential,
  loginWithGooglePopup,
  isAuthAvailable,
  registerAccount,
} from '../services/auth';
import { StudySprintLogo } from '../components/common/StudySprintLogo';
import { IntroFlow } from '../components/landing/IntroFlow';
import { ParticleBackground } from '../components/landing/ParticleBackground';

const FEATURES = [
  {
    icon: BarChart3,
    title: 'Rolling 7-Day Intelligence',
    desc: 'Track real study hours, subject confidence trends, and neglected-subject alerts with zero fake stats.',
  },
  {
    icon: Bot,
    title: '4 Personalised AI Bots',
    desc: 'Planner, Concept Tutor, Exam Strategist, and Diary & Habit Bots tailored to your grade & subjects.',
  },
  {
    icon: NotebookPen,
    title: 'Personal Diary & Task Manager',
    desc: 'Organize daily study tasks by priority and log your daily focus mood and reflections.',
  },
  {
    icon: Trophy,
    title: 'Real-User Leaderboards & Leagues',
    desc: 'Compete fairly with capped daily XP across Bronze to Master leagues using real student accounts.',
  },
];

export function LandingPage({ onAuthSuccess, authError = '' }) {
  const [introDone, setIntroDone] = useState(() => {
    if (typeof window === 'undefined') return false;
    if (new URLSearchParams(window.location.search).get('skipIntro') === '1') return true;
    return window.sessionStorage.getItem('studysprint_intro_seen') === '1';
  });

  const completeIntro = () => {
    try {
      window.sessionStorage.setItem('studysprint_intro_seen', '1');
    } catch {
      // ignore storage errors
    }
    setIntroDone(true);
  };
  const [authTab, setAuthTab] = useState('signup'); // 'login' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const authAvailable = isAuthAvailable();
  const isAndroidApp = typeof window !== 'undefined' && Boolean(window.StudySprintAndroid);

  // Interactive 10-second micro-demo hook
  const [demoGoal, setDemoGoal] = useState('Boards / Finals');
  const [demoMinutes, setDemoMinutes] = useState(45);

  useEffect(() => {
    const handleNativeGoogleCredential = async (event) => {
      if (event.detail?.error) {
        setError(event.detail.error);
        return;
      }
      const result = await loginWithGoogleCredential(event.detail?.credential);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onAuthSuccess(result.user, result.isNew);
    };

    window.addEventListener('studysprint-google-credential', handleNativeGoogleCredential);
    return () =>
      window.removeEventListener('studysprint-google-credential', handleNativeGoogleCredential);
  }, [onAuthSuccess]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (authTab === 'signup') {
        const res = await registerAccount({ name, email, password });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        onAuthSuccess(res.user, true);
      } else {
        const res = await loginAccount({ email, password });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        onAuthSuccess(res.user, false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleNativeGoogleSignIn = () => {
    setError('');
    try {
      window.StudySprintAndroid?.startGoogleSignIn();
    } catch {
      setError('Could not open Android Google sign-in. Please try again.');
    }
  };

  const handleWebGoogleSignIn = async () => {
    setError('');
    setSubmitting(true);
    try {
      const result = await loginWithGooglePopup();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onAuthSuccess(result.user, result.isNew);
    } finally {
      setSubmitting(false);
    }
  };

  if (!introDone) {
    return <IntroFlow onComplete={completeIntro} />;
  }

  return (
    <div className="landing-root">
      <ParticleBackground />

      <header className="landing-header">
        <StudySprintLogo size={36} lightText subtitle="Learn. Compete. Improve." />
        <div className="landing-nav-actions">
          <button
            type="button"
            className="btn btn-ghost"
            style={{ color: '#cbd5e1' }}
            onClick={() => setIntroDone(false)}
          >
            Replay Intro
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ color: '#e2e8f0' }}
            onClick={() => setShowVideoModal(true)}
          >
            <PlayCircle size={16} />
            How It Works
          </button>
          <a href="#auth-gate" className="btn btn-primary btn-sm">
            Sign In / Join
          </a>
        </div>
      </header>

      <main className="landing-main">
        <section className="landing-hero">
          <div className="landing-hero-copy">
            <span className="landing-pill">
              <Sparkles size={14} />
              YOUR PERSONAL LEARNING OS
            </span>
            <h1 className="landing-h1">
              Study Smarter. Track Progress. Dominate Academics.
            </h1>
            <p className="landing-lead">
              Everything you need to level up your learning, in one place. Track your growth,
              organise your study life, get personalised AI guidance, and compete with real
              students.
            </p>

            <div className="landing-highlights">
              <span>
                <CheckCircle2 size={15} color="#34d399" />
                7-Day Analytics &amp; Personal Study Diary
              </span>
              <span>
                <CheckCircle2 size={15} color="#34d399" />
                4 Personalised AI Bots, One Study OS
              </span>
              <span>
                <CheckCircle2 size={15} color="#34d399" />
                Real Student Leaderboards. Real Progress.
              </span>
            </div>

            <div className="header-actions" style={{ marginTop: 22 }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowVideoModal(true)}
              >
                <PlayCircle size={16} />
                Watch How-To-Use Video
              </button>
              <a
                href="./downloads/StudySprint-FocusShield.apk"
                download="StudySprint-FocusShield.apk"
                className="btn btn-primary"
                title="Download the StudySprint Focus Shield Android APK"
              >
                <Download size={16} />
                Download Android APK
              </a>
            </div>

            <div className="panic-to-proof" aria-label="StudySprint transformation flow">
              <span className="flow-step">PANIC</span>
              <span className="flow-arrow">→</span>
              <span className="flow-step">PLAN</span>
              <span className="flow-arrow">→</span>
              <span className="flow-step">SPRINT</span>
              <span className="flow-arrow">→</span>
              <span className="flow-step active">PROOF</span>
            </div>

            <div className="micro-demo-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                <strong style={{ fontSize: 13, color: '#e0e7ff' }}>
                  Interactive Preview: What are you preparing for?
                </strong>
                <span className="badge badge-accent">
                  +{Math.round((demoMinutes / 45) * 20)} Sprint XP
                </span>
              </div>
              <div className="preset-row" style={{ marginBottom: 10 }}>
                {['Boards / Finals', 'JEE / NEET', 'Coding / Uni'].map((g) => (
                  <button
                    key={g}
                    type="button"
                    className={`preset-chip ${demoGoal === g ? 'active' : ''}`}
                    onClick={() => setDemoGoal(g)}
                  >
                    {g}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5, color: '#cbd5e1' }}>
                <span>Daily Sprint: {demoMinutes}m</span>
                <input
                  type="range"
                  aria-label="Preview sprint minutes"
                  min={20}
                  max={120}
                  step={5}
                  value={demoMinutes}
                  onChange={(e) => setDemoMinutes(Number(e.target.value))}
                  style={{ flex: 1 }}
                />
                <strong>{Math.round((demoMinutes * 7) / 60 * 10) / 10}h / week</strong>
              </div>
            </div>
          </div>

          <div id="auth-gate" className="landing-auth-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <div>
                <h2 style={{ fontSize: 20, fontWeight: 700, color: '#0f172a' }}>
                  {authTab === 'signup' ? 'Create Student Account' : 'Welcome Back'}
                </h2>
                <p style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
                  Sign in required to access your StudySprint workspace.
                </p>
              </div>
              <span className="kpi-icon accent">
                <Lock size={16} />
              </span>
            </div>

            <div className="tabs-bar" style={{ width: '100%', marginBottom: 14 }}>
              <button
                type="button"
                className={`tab-btn ${authTab === 'signup' ? 'active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => {
                  setAuthTab('signup');
                  setError('');
                }}
              >
                Create Account
              </button>
              <button
                type="button"
                className={`tab-btn ${authTab === 'login' ? 'active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => {
                  setAuthTab('login');
                  setError('');
                }}
              >
                Sign In
              </button>
            </div>

            {error && (
              <div className="banner danger" style={{ marginBottom: 12 }} role="alert">
                <span>{error}</span>
              </div>
            )}

            {!authAvailable && (
              <div className="banner warning" style={{ marginBottom: 12 }} role="alert">
                Secure account sign-in is not configured for this deployment. Add the Firebase
                web app settings in Vercel and redeploy.
              </div>
            )}
            {authError && (
              <div className="banner danger" style={{ marginBottom: 12 }} role="alert">
                {authError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="stack" style={{ gap: 11 }}>
              {authTab === 'signup' && (
                <div className="field">
                  <label className="field-label" htmlFor="landing-name">
                    Full Name
                  </label>
                  <input
                    id="landing-name"
                    type="text"
                    className="input"
                    placeholder="e.g., Vishnu Sharma"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="field">
                <label className="field-label" htmlFor="landing-email">
                  Email Address
                </label>
                <input
                  id="landing-email"
                  type="email"
                  className="input"
                  placeholder="student@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="landing-password">
                  Password
                </label>
                <input
                  id="landing-password"
                  type="password"
                  className="input"
                  placeholder={authTab === 'signup' ? 'At least 6 characters' : 'Enter password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', marginTop: 4 }}
                disabled={!authAvailable || submitting}
              >
                {submitting
                  ? 'Connecting…'
                  : authTab === 'signup'
                    ? 'Create Account & Personalize'
                    : 'Sign In to Dashboard'}
              </button>
            </form>

            <div className="auth-divider">
              <span>or</span>
            </div>

            <button
              type="button"
              className="btn btn-secondary"
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                background: '#ffffff',
                color: '#1e293b',
                borderColor: '#cbd5e1',
                fontWeight: 600,
              }}
              onClick={isAndroidApp ? handleNativeGoogleSignIn : handleWebGoogleSignIn}
              disabled={!authAvailable || submitting}
            >
                <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                  <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"/>
                  <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"/>
                  <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"/>
                  <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"/>
                </svg>
                Continue with Google
            </button>
          </div>
        </section>

        <section className="landing-features">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="landing-feature-card">
                <span className="kpi-icon accent">
                  <Icon size={17} />
                </span>
                <h3>{feat.title}</h3>
                <p>{feat.desc}</p>
              </div>
            );
          })}
        </section>

        <section className="landing-footer-strip">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Compass size={16} color="#a5b4fc" />
            <span>Created by Vishnu Pratap Singh · StudySprint Learning OS</span>
            <a
              href="https://www.linkedin.com/in/vishverse7"
              target="_blank"
              rel="noreferrer"
              style={{ color: '#93c5fd', fontWeight: 600, textDecoration: 'none' }}
            >
              LinkedIn
            </a>
            <a
              href="https://github.com/TechVish2011/studysprint-iaib-2026"
              target="_blank"
              rel="noreferrer"
              style={{ color: '#cbd5e1', fontWeight: 600, textDecoration: 'none' }}
            >
              GitHub
            </a>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span>
              <BookOpen size={14} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
              Private account persistence
            </span>
            <span>
              <Award size={14} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
              Fair capped XP
            </span>
          </div>
        </section>
      </main>

      {showVideoModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="How to use StudySprint video">
          <div className="modal-panel" style={{ maxWidth: 720 }}>
            <div className="modal-header">
              <div>
                <h2 className="card-title">How to Use StudySprint</h2>
                <p className="card-subtitle">Quick walkthrough of logging, AI bots, diary &amp; leaderboards</p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowVideoModal(false)}
              >
                Close
              </button>
            </div>
            <video
              controls
              playsInline
              style={{ width: '100%', borderRadius: 10, background: '#0f172a' }}
              src="./studysprint-tutorial.mp4"
            >
              Your browser does not support embedded video.
            </video>
          </div>
        </div>
      )}
    </div>
  );
}
