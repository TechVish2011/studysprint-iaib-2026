import { useEffect, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Bot,
  CheckCircle2,
  Compass,
  Lock,
  NotebookPen,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  loginAccount,
  loginWithGoogleCredential,
  registerAccount,
} from '../services/auth';
import { StudySprintLogo } from '../components/common/StudySprintLogo';
import { ParticleBackground } from '../components/landing/ParticleBackground';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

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

export function LandingPage({ onAuthSuccess }) {
  const [authTab, setAuthTab] = useState('signup'); // 'login' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [googleHint, setGoogleHint] = useState('');
  const [showVideoModal, setShowVideoModal] = useState(false);

  const googleBtnRef = useRef(null);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !googleBtnRef.current) return undefined;

    const initGoogle = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response) => {
          const res = loginWithGoogleCredential(response.credential);
          if (!res.ok) {
            setError(res.error);
            return;
          }
          onAuthSuccess(res.user, res.isNew);
        },
      });
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'filled_blue',
        size: 'large',
        width: 320,
        text: 'continue_with',
      });
    };

    if (window.google?.accounts?.id) {
      initGoogle();
      return undefined;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGoogle;
    document.head.appendChild(script);
    return undefined;
  }, [onAuthSuccess]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (authTab === 'signup') {
      const res = registerAccount({ name, email, password });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthSuccess(res.user, true);
    } else {
      const res = loginAccount({ email, password });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthSuccess(res.user, false);
    }
  };

  return (
    <div className="landing-root">
      <ParticleBackground />

      <header className="landing-header">
        <StudySprintLogo size={36} lightText subtitle="Learn. Compete. Improve." />
        <div className="landing-nav-actions">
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
              IAIB 2026 · Student Learning OS
            </span>
            <h1 className="landing-h1">
              Turn every study sprint into measurable mastery.
            </h1>
            <p className="landing-lead">
              A focused, distraction-free workspace combining rolling 7-day analytics, a personal
              study diary &amp; task manager, interactive button-by-button tutorials, and personalised
              AI study bots.
            </p>

            <div className="landing-highlights">
              <span>
                <CheckCircle2 size={15} color="#34d399" />
                Sign-in required — your data stays isolated to your account
              </span>
              <span>
                <CheckCircle2 size={15} color="#34d399" />
                Zero fake demo logs or fictional leaderboard profiles
              </span>
              <span>
                <CheckCircle2 size={15} color="#34d399" />
                Interactive Guided Tour &amp; &ldquo;Explain Any Button&rdquo; mode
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

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 4 }}>
                {authTab === 'signup' ? 'Create Account & Personalize' : 'Sign In to Dashboard'}
              </button>
            </form>

            <div className="auth-divider">
              <span>or</span>
            </div>

            {GOOGLE_CLIENT_ID ? (
              <div ref={googleBtnRef} style={{ display: 'flex', justifyContent: 'center' }} />
            ) : (
              <div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ width: '100%' }}
                  onClick={() =>
                    setGoogleHint(
                      'Google OAuth is wired via Google Identity Services. Set VITE_GOOGLE_CLIENT_ID in Vercel Environment Variables to enable one-tap Google Sign-In.'
                    )
                  }
                >
                  <ShieldCheck size={16} />
                  Continue with Google
                </button>
                {googleHint && (
                  <p style={{ fontSize: 12, color: '#475569', marginTop: 8 }}>{googleHint}</p>
                )}
              </div>
            )}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Compass size={16} color="#a5b4fc" />
            <span>Built for Ignite AI Buildathon 2026</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span>
              <BookOpen size={14} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
              Offline-ready local persistence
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
