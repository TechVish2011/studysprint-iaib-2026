import { useState } from 'react';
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
  Trophy,
} from 'lucide-react';
import {
  isAuthAvailable,
  loginAccount,
  loginWithGooglePopup,
  registerAccount,
} from '../services/auth';
import { StudySprintLogo } from '../components/common/StudySprintLogo';
import { IntroFlow } from '../components/landing/IntroFlow';
import { ParticleBackground } from '../components/landing/ParticleBackground';

const FEATURES = [
  {
    index: '01',
    icon: BarChart3,
    title: 'Rolling 7-Day Intelligence',
    desc: 'Track real study hours, subject confidence trends, and neglected-subject alerts with zero fake stats.',
  },
  {
    index: '02',
    icon: Bot,
    title: '4 Personalised AI Bots',
    desc: 'Planner, Concept Tutor, Exam Strategist, and Diary & Habit Bots tailored to your grade & subjects.',
  },
  {
    index: '03',
    icon: NotebookPen,
    title: 'Personal Diary & Task Manager',
    desc: 'Organize daily study tasks by priority and log your daily focus mood and reflections.',
  },
  {
    index: '04',
    icon: Trophy,
    title: 'Real-User Leaderboards & Leagues',
    desc: 'Compete fairly with capped daily XP across Bronze to Master leagues using real student accounts.',
  },
];

export function LandingPage({ onAuthSuccess }) {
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
  const [shareOnSignup, setShareOnSignup] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [showGoogleSetup, setShowGoogleSetup] = useState(false);

  // Interactive 10-second micro-demo hook
  const [demoGoal, setDemoGoal] = useState('Boards / Finals');
  const [demoMinutes, setDemoMinutes] = useState(45);

  const handleGoogleSignIn = async () => {
    setError('');
    if (!isAuthAvailable()) {
      setShowGoogleSetup(true);
      return;
    }
    setSubmitting(true);
    try {
      const res = await loginWithGooglePopup();
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthSuccess(res.user, res.isNew, shareOnSignup);
    } finally {
      setSubmitting(false);
    }
  };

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
        onAuthSuccess(res.user, true, shareOnSignup);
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

  if (!introDone) {
    return <IntroFlow onComplete={completeIntro} />;
  }

  return (
    <div className="landing-root">
      <ParticleBackground variant="landing" />

      <header className="landing-header">
        <div className="landing-header-pill">
          <StudySprintLogo size={36} lightText={false} subtitle="Learn. Compete. Improve." />
        </div>
        <div className="landing-nav-actions landing-header-pill">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setIntroDone(false)}
          >
            Replay Intro
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setShowVideoModal(true)}
          >
            <PlayCircle size={15} />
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
              <span className="landing-pill-dot" aria-hidden="true" />
              STUDENT LEARNING OS · v2
            </span>
            <h1 className="landing-h1">
              Study Smarter.
              <br />
              Track Proof.
              <br />
              <span className="landing-h1-accent">Dominate Exams.</span>
            </h1>
            <p className="landing-lead">
              Everything you need to level up your learning, in one place. Track your growth,
              organise your study life, get personalised AI guidance, and compete with real
              students.
            </p>

            <div className="landing-highlights">
              <span>
                <CheckCircle2 size={15} color="#2563eb" />
                7-Day Analytics &amp; Personal Study Diary
              </span>
              <span>
                <CheckCircle2 size={15} color="#06b6d4" />
                4 Personalised AI Bots, One Study OS
              </span>
              <span>
                <CheckCircle2 size={15} color="#eab308" />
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
                href="https://github.com/TechVish2011/studysprint-iaib-2026/releases/download/android-native-preview-1/StudySprint-FocusShield.apk"
                className="btn btn-primary"
                title="Download the StudySprint Android preview APK"
              >
                <Download size={16} />
                Download Android Preview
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
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                <strong style={{ fontSize: 12, color: '#0f172a', fontFamily: 'var(--font-mono)', letterSpacing: '0.03em' }}>
                  SPRINT PREVIEW // SELECT TRACK
                </strong>
                <span className="badge badge-ember-dark">
                  +{Math.round((demoMinutes / 45) * 20)} XP / SESSION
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
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: '#475569' }}>
                <span>Daily Sprint: <strong style={{ color: '#0f172a' }}>{demoMinutes}m</strong></span>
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
                <strong style={{ color: '#2563eb' }}>{Math.round((demoMinutes * 7) / 60 * 10) / 10}h / week</strong>
              </div>
            </div>
          </div>

          <div id="auth-gate" className="landing-auth-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <div>
                <h2 style={{ fontSize: 21, fontWeight: 800, color: '#0f172a', fontFamily: 'var(--font-display)', letterSpacing: '-0.025em' }}>
                  {authTab === 'signup' ? 'Create Student Account' : 'Welcome Back'}
                </h2>
                <p style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
                  Sign in required to access your StudySprint workspace.
                </p>
              </div>
              <span className="landing-auth-icon">
                <Lock size={15} />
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

            <form onSubmit={handleSubmit} className="stack" style={{ gap: 11 }}>
              {authTab === 'signup' && (
                <div className="field">
                  <label className="field-label" htmlFor="landing-name">
                    Display name (a nickname is fine)
                  </label>
                  <input
                    id="landing-name"
                    type="text"
                    className="input"
                    placeholder="e.g., StudyFox"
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

               <div className="field">
                 <label className="field-label">
                   <input
                     type="checkbox"
                     checked={shareOnSignup}
                     onChange={(event) => setShareOnSignup(event.target.checked)}
                     disabled={submitting}
                     aria-describedby="signup-leaderboard-description"
                   />{' '}
                   Share on the leaderboard for new accounts
                 </label>
                 <span id="signup-leaderboard-description" className="field-hint">
                   Signed-in students can see your display name, school if added, XP, study minutes, and streak. Email and private study records aren’t shared. Uncheck to stay private or change this later in Settings.
                 </span>
               </div>

               <button type="submit" className="btn btn-primary" disabled={submitting} style={{ width: '100%', marginTop: 4 }}>
                {submitting
                  ? 'Please wait…'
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
              disabled={submitting}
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
              onClick={handleGoogleSignIn}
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
                <div className="landing-feature-top">
                  <span className="landing-feature-icon">
                    <Icon size={16} />
                  </span>
                  <span className="landing-feature-index">{feat.index}</span>
                </div>
                <h3>{feat.title}</h3>
                <p>{feat.desc}</p>
              </div>
            );
          })}
        </section>

        <section className="landing-footer-strip">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Compass size={15} color="#2563eb" />
            <span>Created by Vishnu Pratap Singh · StudySprint Learning OS</span>
            <a
              href="https://www.linkedin.com/in/vishverse7"
              target="_blank"
              rel="noreferrer"
              style={{ color: '#2563eb', fontWeight: 600, textDecoration: 'none' }}
            >
              LinkedIn
            </a>
            <a
              href="https://github.com/TechVish2011/studysprint-iaib-2026"
              target="_blank"
              rel="noreferrer"
              style={{ color: '#475569', fontWeight: 600, textDecoration: 'none' }}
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

      {showGoogleSetup && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Connect Google Sign-In">
          <div className="modal-panel" style={{ maxWidth: 520 }}>
            <div className="modal-header">
              <div>
                <h2 className="card-title">Google Sign-In Setup</h2>
                <p className="card-subtitle">One-time OAuth Client ID needed for live Google Sign-In</p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowGoogleSetup(false)}
              >
                Close
              </button>
            </div>
            <div className="stack" style={{ gap: 10, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              <p>
                Google Identity Services OAuth is fully wired in StudySprint. To enable live one-tap
                Google login on <strong>https://studysprint-os.vercel.app</strong>:
              </p>
              <ol style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <li>
                  Create a Web OAuth 2.0 Client ID in <strong>Google Cloud Console</strong> and add{' '}
                  <code>https://studysprint-os.vercel.app</code> as an Authorized JavaScript Origin.
                </li>
                <li>
                  Add it as <code>VITE_GOOGLE_CLIENT_ID</code> in Vercel Project Environment Variables.
                </li>
                <li>Redeploy — the live Google One-Tap button activates automatically.</li>
              </ol>
              <p style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>
                Until then, you can create your private StudySprint account with email &amp; password above.
              </p>
            </div>
          </div>
        </div>
      )}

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
              style={{ width: '100%', borderRadius: 10, background: '#09152f' }}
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
