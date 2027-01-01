import { useEffect, useRef } from 'react';

export function ParticleBackground({ variant = 'app' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const isDark = () =>
      document.documentElement.getAttribute('data-theme') === 'dark';

    const count = Math.min(54, Math.max(24, Math.floor((width * height) / 28000)));
    const palette = ['#2563eb', '#06b6d4', '#3b82f6', '#eab308'];

    const particles = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.36,
      vy: (Math.random() - 0.5) * 0.36,
      r: i % 5 === 0 ? Math.random() * 2.1 + 1.8 : Math.random() * 1.6 + 0.9,
      color: palette[i % palette.length],
    }));

    const pointer = { x: -9999, y: -9999 };

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const onPointerMove = (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };

    const onPointerLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };

    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const dark = isDark();
      const baseAlpha = dark ? 0.55 : variant === 'landing' ? 0.45 : 0.32;
      const lineAlpha = dark ? 0.16 : variant === 'landing' ? 0.13 : 0.09;

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        if (!reducedMotion) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
          if (p.y < -10) p.y = height + 10;
          if (p.y > height + 10) p.y = -10;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.color === '#eab308' ? baseAlpha * 0.9 : baseAlpha;
        ctx.fill();

        for (let j = i + 1; j < particles.length; j += 1) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 135) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = dark ? '#60a5fa' : '#2563eb';
            ctx.globalAlpha = (1 - dist / 135) * lineAlpha;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        const pdx = p.x - pointer.x;
        const pdy = p.y - pointer.y;
        const pdist = Math.hypot(pdx, pdy);
        if (pdist < 160) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.strokeStyle = p.color === '#eab308' ? '#facc15' : '#06b6d4';
          ctx.globalAlpha = (1 - pdist / 160) * (dark ? 0.34 : 0.24);
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
      }

      ctx.globalAlpha = 1;
      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [variant]);

  return (
    <div className="ambient-backdrop" aria-hidden="true">
      <div className="ambient-aurora" />
      <div className="ambient-grid" />
      <canvas ref={canvasRef} className="ambient-particles" />
    </div>
  );
}
