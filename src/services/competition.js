import { getLeagueProgress } from './scoring.js';

/**
 * Fictional demonstration competitors for Global, Friends, and School Arenas.
 * Clearly labelled as demonstration profiles in the UI; structured so a real API
 * could replace these arrays without rewriting UI components.
 */
export const DEMO_COMPETITORS = [
  {
    id: 'demo-aarav',
    name: 'Aarav Mehta',
    initials: 'AM',
    avatarColor: '#4f46e5',
    school: 'Summit Prep',
    team: 'STEM Squad',
    weeklyXP: 460,
    allTimeXP: 2140,
    weeklyMinutes: 740,
    streakDays: 6,
    isFriend: true,
    isDemo: true,
  },
  {
    id: 'demo-sofia',
    name: 'Sofia Chen',
    initials: 'SC',
    avatarColor: '#059669',
    school: 'Horizon STEM',
    team: 'Quantum House',
    weeklyXP: 410,
    allTimeXP: 1890,
    weeklyMinutes: 680,
    streakDays: 5,
    isFriend: true,
    isDemo: true,
  },
  {
    id: 'demo-liam',
    name: 'Liam O’Connor',
    initials: 'LO',
    avatarColor: '#0284c7',
    school: 'Oakridge High',
    team: 'Alpha Track',
    weeklyXP: 340,
    allTimeXP: 1460,
    weeklyMinutes: 590,
    streakDays: 4,
    isFriend: false,
    isDemo: true,
  },
  {
    id: 'demo-priya',
    name: 'Priya Nair',
    initials: 'PN',
    avatarColor: '#9333ea',
    school: 'Summit Prep',
    team: 'STEM Squad',
    weeklyXP: 290,
    allTimeXP: 1210,
    weeklyMinutes: 510,
    streakDays: 5,
    isFriend: true,
    isDemo: true,
  },
  {
    id: 'demo-noah',
    name: 'Noah Alvarez',
    initials: 'NA',
    avatarColor: '#d97706',
    school: 'Riverdale Academy',
    team: 'Vanguard',
    weeklyXP: 230,
    allTimeXP: 920,
    weeklyMinutes: 420,
    streakDays: 3,
    isFriend: false,
    isDemo: true,
  },
  {
    id: 'demo-maya',
    name: 'Maya Brooks',
    initials: 'MB',
    avatarColor: '#db2777',
    school: 'Horizon STEM',
    team: 'Quantum House',
    weeklyXP: 180,
    allTimeXP: 670,
    weeklyMinutes: 350,
    streakDays: 3,
    isFriend: true,
    isDemo: true,
  },
  {
    id: 'demo-ethan',
    name: 'Ethan Park',
    initials: 'EP',
    avatarColor: '#0f766e',
    school: 'Oakridge High',
    team: 'Alpha Track',
    weeklyXP: 120,
    allTimeXP: 390,
    weeklyMinutes: 240,
    streakDays: 2,
    isFriend: false,
    isDemo: true,
  },
  {
    id: 'demo-zara',
    name: 'Zara Khan',
    initials: 'ZK',
    avatarColor: '#6366f1',
    school: 'Riverdale Academy',
    team: 'Vanguard',
    weeklyXP: 70,
    allTimeXP: 180,
    weeklyMinutes: 150,
    streakDays: 1,
    isFriend: false,
    isDemo: true,
  },
];

function getInitials(name) {
  const parts = (name || 'You').trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0] || 'Y').slice(0, 2).toUpperCase();
}

/**
 * Merges the student's live computed scores with fictional demonstration peers.
 */
export function buildCompetitionStandings({
  studentName,
  schoolName,
  weeklyXP,
  allTimeXP,
  weeklyMinutes,
  streakDays,
  mode = 'weekly',
}) {
  const currentStudent = {
    id: 'current-user',
    name: studentName?.trim() || 'You',
    initials: getInitials(studentName),
    avatarColor: '#4f46e5',
    school: schoolName?.trim() || 'Summit Prep',
    team: 'Your Cohort',
    weeklyXP,
    allTimeXP,
    weeklyMinutes,
    streakDays,
    isFriend: true,
    isDemo: false,
    isCurrentUser: true,
  };

  const combined = [...DEMO_COMPETITORS, currentStudent].map((entry) => {
    const score = mode === 'weekly' ? entry.weeklyXP : entry.allTimeXP;
    const leagueInfo = getLeagueProgress(entry.allTimeXP);
    return {
      ...entry,
      displayXP: score,
      league: leagueInfo.current,
    };
  });

  combined.sort((a, b) => {
    if (b.displayXP !== a.displayXP) return b.displayXP - a.displayXP;
    if (a.isCurrentUser) return -1;
    if (b.isCurrentUser) return 1;
    return a.name.localeCompare(b.name);
  });

  return combined.map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }));
}

/**
 * Aggregates demonstration School & House standings including the student's live XP.
 */
export function buildSchoolStandings(standings) {
  const schoolMap = new Map();

  for (const member of standings) {
    const school = member.school || 'Independent';
    if (!schoolMap.has(school)) {
      schoolMap.set(school, {
        school,
        members: [],
        totalWeeklyXP: 0,
        totalAllTimeXP: 0,
        weeklyMinutes: 0,
        weeklyGoalXP: 1200,
        containsCurrentUser: false,
      });
    }
    const bucket = schoolMap.get(school);
    bucket.members.push(member);
    bucket.totalWeeklyXP += member.weeklyXP;
    bucket.totalAllTimeXP += member.allTimeXP;
    bucket.weeklyMinutes += member.weeklyMinutes;
    if (member.isCurrentUser) {
      bucket.containsCurrentUser = true;
    }
  }

  return Array.from(schoolMap.values())
    .map((item) => ({
      ...item,
      goalProgressPercent: Math.min(100, Math.round((item.totalWeeklyXP / item.weeklyGoalXP) * 100)),
    }))
    .sort((a, b) => b.totalWeeklyXP - a.totalWeeklyXP)
    .map((item, idx) => ({ ...item, rank: idx + 1 }));
}
