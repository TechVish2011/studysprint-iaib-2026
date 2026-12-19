import { useEffect, useState } from 'react';

export function ParticleBackground() {
  const [pos, setPos] = useState({ x: 50, y: 18 });

  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return undefined;

    let rafId = 0;
    const handleMove = (e) => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        setPos({
          x: Math.round((e.clientX / window.innerWidth) * 100),
          y: Math.round((e.clientY / window.innerHeight) * 100),
        });
        rafId = 0;
      });
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handleMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div className="ambient-backdrop" aria-hidden="true">
      <div className="ambient-grid" />
      <div
        className="ambient-spotlight"
        style={{
          background: `radial-gradient(680px circle at ${pos.x}% ${pos.y}%, rgba(59, 130, 246, 0.22), rgba(250, 204, 21, 0.06) 42%, transparent 70%)`,
        }}
      />
      <div className="ambient-vignette" />
    </div>
  );
}
