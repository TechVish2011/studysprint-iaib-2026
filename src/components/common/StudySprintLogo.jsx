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
          <linearGradient id="ss-logo-grad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#4338ca" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="11" fill="url(#ss-logo-grad)" />
        <path
          d="M11 13.5C11 12.12 12.12 11 13.5 11H19.5V29H13.5C12.12 29 11 27.88 11 26.5V13.5Z"
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M29 13.5C29 12.12 27.88 11 26.5 11H20.5V29H26.5C27.88 29 29 27.88 29 26.5V13.5Z"
          stroke="#c7d2fe"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M22.5 7L17.5 19H22L18.5 31L27 16.5H21.8L22.5 7Z"
          fill="#fde047"
          stroke="#4338ca"
          strokeWidth="0.8"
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
              lineHeight: 1.15,
              color: lightText ? '#ffffff' : 'var(--text-primary)',
              letterSpacing: '-0.02em',
            }}
          >
            StudySprint
          </div>
          {subtitle && (
            <div
              style={{
                fontSize: 11.5,
                color: lightText ? '#94a3b8' : 'var(--text-muted)',
                marginTop: 1,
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
