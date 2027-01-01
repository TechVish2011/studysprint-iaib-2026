import { useState } from 'react';
import { Flame, Play, Volume2, VolumeX } from 'lucide-react';

export const MOTIVATIONAL_CLIPS = [
  {
    id: 'clip-1',
    title: 'Get Back Up',
    tag: 'Resilience',
    src: './clips/clip-1.mp4',
    poster: './clips/poster-1.jpg',
  },
  {
    id: 'clip-2',
    title: 'Discipline & Focus',
    tag: 'Deep Work',
    src: './clips/clip-2.mp4',
    poster: './clips/poster-2.jpg',
  },
  {
    id: 'clip-3',
    title: 'Level Up Your Mind',
    tag: 'Momentum',
    src: './clips/clip-3.mp4',
    poster: './clips/poster-3.jpg',
  },
  {
    id: 'clip-4',
    title: 'Outwork Yesterday',
    tag: 'Consistency',
    src: './clips/clip-4.mp4',
    poster: './clips/poster-4.jpg',
  },
];

export function MotivationalClipsStrip({ compact = false, darkSurface = false }) {
  const [activeClipId, setActiveClipId] = useState(null);
  const [muted, setMuted] = useState(true);

  return (
    <section
      aria-label="Student motivation reels"
      className={compact ? 'card' : ''}
      style={
        compact
          ? undefined
          : {
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }
      }
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: darkSurface ? '#60a5fa' : 'var(--accent)',
            }}
          >
            <Flame size={14} />
            Sprint Momentum Reels
          </div>
          <h2
            style={{
              fontSize: compact ? 16 : 20,
              fontWeight: 700,
              color: darkSurface ? '#ffffff' : 'var(--text-primary)',
              marginTop: 2,
            }}
          >
            Lock in before your next sprint
          </h2>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setMuted((prev) => !prev)}
        >
          {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          {muted ? 'Muted (Click to unmute)' : 'Audio On'}
        </button>
      </div>

      <div className="clips-grid">
        {MOTIVATIONAL_CLIPS.map((clip) => {
          const isPlaying = activeClipId === clip.id;
          return (
            <div
              key={clip.id}
              className="clip-card"
              style={{
                background: darkSurface ? 'rgba(15, 23, 42, 0.78)' : 'var(--bg-surface)',
                borderColor: darkSurface ? 'rgba(148, 163, 184, 0.22)' : 'var(--border-subtle)',
              }}
            >
              <div className="clip-media-wrap">
                {isPlaying ? (
                  <video
                    src={clip.src}
                    poster={clip.poster}
                    controls
                    autoPlay
                    muted={muted}
                    playsInline
                    preload="metadata"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                ) : (
                  <button
                    type="button"
                    aria-label={`Play ${clip.title} motivational reel`}
                    onClick={() => setActiveClipId(clip.id)}
                    style={{
                      position: 'relative',
                      width: '100%',
                      height: '100%',
                      padding: 0,
                      border: 'none',
                      background: '#0b1630',
                      display: 'block',
                    }}
                  >
                    <img
                      src={clip.poster}
                      alt={`${clip.title} preview`}
                      loading="lazy"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center center', opacity: 0.9 }}
                    />
                    <span className="clip-play-overlay">
                      <Play size={22} fill="#ffffff" color="#ffffff" />
                    </span>
                  </button>
                )}
              </div>

              <div style={{ padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 13.5, color: darkSurface ? '#f8fafc' : 'var(--text-primary)' }}>
                  {clip.title}
                </strong>
                <span className="badge badge-accent">{clip.tag}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
