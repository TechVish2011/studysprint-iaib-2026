import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  FastForward,
  PlayCircle,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { StudySprintLogo } from '../common/StudySprintLogo';
import { MOTIVATIONAL_CLIPS } from '../media/MotivationalClipsStrip';
import { ParticleBackground } from './ParticleBackground';

const STEPS = ['edit', 'brand', 'tutorial'];

export function IntroFlow({ onComplete }) {
  const [stage, setStage] = useState('edit'); // 'edit' | 'brand' | 'tutorial'
  const [clipIndex] = useState(() =>
    Math.floor(Math.random() * MOTIVATIONAL_CLIPS.length)
  );
  const [muted, setMuted] = useState(true);
  const [watchingTutorial, setWatchingTutorial] = useState(false);

  const editVideoRef = useRef(null);
  const currentClip = MOTIVATIONAL_CLIPS[clipIndex];

  useEffect(() => {
    if (stage !== 'brand') return undefined;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const timer = window.setTimeout(() => {
      setStage('tutorial');
    }, reduced ? 800 : 4200);
    return () => window.clearTimeout(timer);
  }, [stage]);

  useEffect(() => {
    if (stage === 'edit' && editVideoRef.current) {
      editVideoRef.current.muted = muted;
      editVideoRef.current.play().catch(() => {});
    }
  }, [stage, muted]);

  const activeStepIdx = STEPS.indexOf(stage);

  return (
    <div className="intro-flow-root" role="region" aria-label="StudySprint Welcome Experience">
      <ParticleBackground />

      <div className="intro-flow-topbar">
        <div className="intro-step-dots" aria-label="Intro progress">
          {['01 · Intro', '02 · StudySprint', '03 · Tutorial', '04 · Sign In'].map(
            (label, idx) => (
              <span
                key={label}
                className={`intro-step-pill ${idx === activeStepIdx ? 'active' : idx < activeStepIdx ? 'done' : ''}`}
              >
                {label}
              </span>
            )
          )}
        </div>

        <button
          type="button"
          className="btn btn-ghost btn-sm"
          style={{ color: '#cbd5e1' }}
          onClick={onComplete}
        >
          <FastForward size={15} />
          Skip to Login
        </button>
      </div>

      <div className="intro-flow-center">
        {stage === 'edit' && (
          <div className="intro-stage-card intro-split-card">
            <div className="intro-split-copy">
              <StudySprintLogo size={42} lightText subtitle="Student Learning OS" />

              <span className="intro-eyebrow">
                <Sparkles size={13} />
                {currentClip.tag} · Built for Deep Focus
              </span>

              <h1 className="intro-split-title">
                Stop studying blind. Turn every sprint into measurable mastery.
              </h1>

              <p className="intro-split-desc">
                One distraction-free workspace combining Focus Shield app blocking, 7-day
                analytics, personal diary &amp; Kanban tasks, 4 AI study bots, and real-user
                leagues.
              </p>

              <div className="intro-split-pills">
                <span>
                  <Shield size={13} />
                  Focus Shield Blocker
                </span>
                <span>7-Day Analytics</span>
                <span>4 AI Bots</span>
                <span>Real Leaderboards</span>
              </div>

              <div className="intro-split-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={() => setStage('brand')}
                >
                  Continue to StudySprint
                  <ArrowRight size={17} />
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ color: '#cbd5e1', borderColor: 'rgba(148,163,184,0.3)' }}
                  onClick={() => setStage('brand')}
                >
                  Continue
                </button>
              </div>
            </div>

            <div className="intro-phone-shell">
              <div className="intro-phone-badge">
                <span className="intro-live-dot" />
                <span>Sprint Mindset · {currentClip.title}</span>
              </div>

              <video
                ref={editVideoRef}
                key={currentClip.id}
                src={currentClip.src}
                poster={currentClip.poster}
                autoPlay
                playsInline
                muted={muted}
                onEnded={() => setStage('brand')}
                className="intro-phone-video"
              />

              <button
                type="button"
                className="intro-mute-fab"
                onClick={() => setMuted((prev) => !prev)}
                aria-label={muted ? 'Unmute intro audio' : 'Mute intro audio'}
              >
                {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                {muted ? 'Unmute' : 'Sound On'}
              </button>
            </div>
          </div>
        )}

        {stage === 'brand' && (
          <div className="intro-brand-reveal">
            <div className="intro-brand-badge">PERSONAL STUDENT LEARNING OS</div>
            <StudySprintLogo size={64} lightText subtitle="Learn. Compete. Improve." />
            <h1 className="intro-brand-headline">StudySprint</h1>
            <p className="intro-brand-sub">
              Turn every study session into clarity, momentum, and measurable mastery.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              style={{ marginTop: 12 }}
              onClick={() => setStage('tutorial')}
            >
              Continue
              <ArrowRight size={16} />
            </button>
          </div>
        )}

        {stage === 'tutorial' && (
          <div className="intro-stage-card intro-tutorial-card">
            {!watchingTutorial ? (
              <div className="intro-tutorial-choice">
                <StudySprintLogo size={42} lightText />
                <span className="intro-eyebrow">
                  <PlayCircle size={13} />
                  36-SECOND LIVE WALKTHROUGH
                </span>
                <h2 className="intro-tutorial-title">
                  Watch the quick tutorial or jump straight to login?
                </h2>
                <p className="intro-tutorial-desc">
                  See how Focus Shield, 7-day analytics, Study Diary &amp; Kanban tasks, 4 AI
                  Study Bots, and real-user Leaderboards work — or skip directly to your account.
                </p>

                <div className="intro-tutorial-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-lg"
                    onClick={() => setWatchingTutorial(true)}
                  >
                    <PlayCircle size={18} />
                    Watch Tutorial
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-lg"
                    style={{ color: '#f8fafc', borderColor: 'rgba(148,163,184,0.35)' }}
                    onClick={onComplete}
                  >
                    Skip to Login
                    <ArrowRight size={18} />
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="intro-edit-header">
                  <div>
                    <span className="intro-eyebrow">
                      <PlayCircle size={13} />
                      NARRATED WALKTHROUGH
                    </span>
                    <h2 className="intro-edit-title">How StudySprint Works</h2>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={onComplete}
                  >
                    Continue to Login
                    <ArrowRight size={15} />
                  </button>
                </div>

                <div className="intro-video-frame">
                  <video
                    src="./studysprint-tutorial.mp4"
                    autoPlay
                    controls
                    playsInline
                    onEnded={onComplete}
                    className="intro-video-el"
                  />
                </div>

                <div className="intro-stage-footer">
                  <span className="intro-hint">
                    Advances automatically to Login when the walkthrough finishes.
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ color: '#cbd5e1' }}
                    onClick={onComplete}
                  >
                    Skip Tutorial &amp; Sign In
                    <ArrowRight size={15} />
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
