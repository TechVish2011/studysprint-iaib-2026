import { useMemo } from 'react';
import { addDaysISO, getTodayISO } from '../../utils/dates';
import { formatDuration } from '../../services/calculations';

function getCellColor(minutes) {
  if (!minutes || minutes <= 0) return 'var(--bg-subtle)';
  if (minutes < 30) return '#c7d2fe';
  if (minutes < 60) return '#818cf8';
  if (minutes < 120) return '#4f46e5';
  return '#312e81';
}

export function FocusHeatmap({ sessions }) {
  const todayISO = getTodayISO();

  const { weeks, totalActiveDays, totalMinutes84 } = useMemo(() => {
    const minutesByDate = new Map();
    for (const s of sessions) {
      minutesByDate.set(s.date, (minutesByDate.get(s.date) || 0) + s.minutes);
    }

    const days = [];
    let active = 0;
    let sum = 0;
    for (let offset = -83; offset <= 0; offset += 1) {
      const date = addDaysISO(todayISO, offset);
      const mins = minutesByDate.get(date) || 0;
      if (mins > 0) active += 1;
      sum += mins;
      days.push({ date, minutes: mins });
    }

    const groupedWeeks = [];
    for (let i = 0; i < days.length; i += 7) {
      groupedWeeks.push(days.slice(i, i + 7));
    }

    return { weeks: groupedWeeks, totalActiveDays: active, totalMinutes84: sum };
  }, [sessions, todayISO]);

  return (
    <div
      role="img"
      aria-label={`12-week study consistency heatmap showing ${totalActiveDays} active days and ${formatDuration(totalMinutes84)} studied`}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 10,
          fontSize: 12.5,
          color: 'var(--text-secondary)',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <span>
          <strong>{totalActiveDays}</strong> active days in the last 12 weeks ({formatDuration(totalMinutes84)})
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11 }}>
          <span>Less</span>
          {[0, 20, 45, 90, 140].map((m) => (
            <span
              key={m}
              style={{
                width: 11,
                height: 11,
                borderRadius: 3,
                background: getCellColor(m),
                border: '1px solid var(--border-subtle)',
              }}
            />
          ))}
          <span>More</span>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 4, overflowX: 'auto', paddingBottom: 4 }}>
        {weeks.map((week, wIdx) => (
          <div key={wIdx} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {week.map((day) => (
              <div
                key={day.date}
                title={`${day.date}: ${formatDuration(day.minutes)}`}
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: 3,
                  background: getCellColor(day.minutes),
                  border: '1px solid var(--border-subtle)',
                }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
