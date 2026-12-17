import { useMemo } from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

export function LearningDNACard({ sessions, tasks, weeklyProgress, streaks, subjectBreakdown }) {
  const dnaData = useMemo(() => {
    const consistency = Math.min(100, Math.round((streaks.currentStreak / 7) * 100));
    const goalScore = Math.min(100, weeklyProgress.progressPercent || 0);

    const rated = sessions.filter((s) => typeof s.confidence === 'number');
    const avgConf =
      rated.length > 0 ? rated.reduce((sum, s) => sum + s.confidence, 0) / rated.length : 0;
    const confidence = Math.round((avgConf / 5) * 100);

    const studiedSubjects = subjectBreakdown.filter((s) => s.weekMinutes > 0).length;
    const balance = Math.min(100, Math.round((studiedSubjects / 4) * 100));

    const completedTasks = (tasks || []).filter((t) => t.completed).length;
    const taskVelocity =
      tasks && tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

    return [
      { axis: 'Consistency', score: consistency },
      { axis: 'Goal Pace', score: goalScore },
      { axis: 'Confidence', score: confidence },
      { axis: 'Balance', score: balance },
      { axis: 'Tasks', score: taskVelocity },
    ];
  }, [sessions, tasks, weeklyProgress, streaks, subjectBreakdown]);

  const avgDNA = Math.round(dnaData.reduce((s, d) => s + d.score, 0) / dnaData.length);

  return (
    <div
      className="card"
      role="img"
      aria-label={`Learning DNA radar chart with overall readiness score ${avgDNA} percent`}
    >
      <div className="card-header">
        <div>
          <h2 className="card-title">Learning DNA</h2>
          <p className="card-subtitle">5-axis study profile computed from your real habits</p>
        </div>
        <span className="badge badge-accent">{avgDNA}% Readiness</span>
      </div>

      <div style={{ width: '100%', height: 240 }}>
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={dnaData}>
            <PolarGrid stroke="#e2e8f0" />
            <PolarAngleAxis dataKey="axis" tick={{ fontSize: 12, fill: '#64748b' }} />
            <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
            <Tooltip />
            <Radar
              name="Study DNA"
              dataKey="score"
              stroke="#4f46e5"
              fill="#6366f1"
              fillOpacity={0.35}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
