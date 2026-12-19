export function StudySprintLogo({ size = 34, showText = true, lightText = false, subtitle = '' }) {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        style={{ flexShrink: 0, filter: 'drop-shadow(0 6px 14px rgba(37, 99, 235, 0.28))' }}
      >
        <defs>
          <linearGradient id="ss-blue-cyan" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="12" fill="url(#ss-blue-cyan)" />
        <path
          d="M11 13.5C11 12.12 12.12 11 13.5 11H19.5V29H13.5C12.12 29 11 27.88 11 26.5V13.5Z"
          stroke="#ffffff"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M29 13.5C29 12.12 27.88 11 26.5 11H20.5V29H26.5C27.88 29 29 27.88 29 26.5V13.5Z"
          stroke="#dbeafe"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M22.4 7.5L17.4 19.2H21.9L18.4 31L26.8 16.5H21.7L22.4 7.5Z"
          fill="#facc15"
          stroke="#1d4ed8"
          strokeWidth="0.7"
          strokeLinejoin="round"
        />
      </svg>
      {showText && (
        <div>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: Math.max(15, Math.round(size * 0.48)),
              fontWeight: 800,
              lineHeight: 1.1,
              color: lightText ? '#f8fbff' : '#0f172a',
              letterSpacing: '-0.03em',
            }}
          >
            Study<span style={{ color: lightText ? '#60a5fa' : '#2563eb' }}>Sprint</span>
          </div>
          {subtitle && (
            <div
              style={{
                fontSize: 10.5,
                fontWeight: 600,
                letterSpacing: '0.02em',
                color: lightText ? '#93c5fd' : '#64748b',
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
