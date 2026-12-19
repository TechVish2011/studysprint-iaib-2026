export function StudySprintLogo({ size = 34, showText = true, lightText = true, subtitle = '' }) {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        style={{ flexShrink: 0 }}
      >
        <defs>
          <linearGradient id="ss-blue-gold" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#1e3a8a" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="10" fill="url(#ss-blue-gold)" stroke="rgba(250,204,21,0.35)" strokeWidth="1" />
        <path
          d="M11 13.5C11 12.12 12.12 11 13.5 11H19.5V29H13.5C12.12 29 11 27.88 11 26.5V13.5Z"
          stroke="#ffffff"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M29 13.5C29 12.12 27.88 11 26.5 11H20.5V29H26.5C27.88 29 29 27.88 29 26.5V13.5Z"
          stroke="#bfdbfe"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M22.4 7.5L17.4 19.2H21.9L18.4 31L26.8 16.5H21.7L22.4 7.5Z"
          fill="#facc15"
          stroke="#1e3a8a"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
      </svg>
      {showText && (
        <div>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: Math.max(15, Math.round(size * 0.48)),
              fontWeight: 700,
              lineHeight: 1.1,
              color: lightText ? '#f8fbff' : 'var(--text-primary)',
              letterSpacing: '-0.03em',
            }}
          >
            StudySprint
          </div>
          {subtitle && (
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 10,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                color: lightText ? '#93c5fd' : 'var(--text-muted)',
                marginTop: 2,
              }}
            >
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
