import { getLeagueProgress } from './scoring.js';

const AVATAR_PALETTE = ['#2563eb', '#059669', '#0284c7', '#0891b2', '#d97706', '#eab308'];

function getInitials(name) {
  const parts = (name || 'U').trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0] || 'U').slice(0, 2).toUpperCase();
}

function scoreValue(value) {
  return Number.isFinite(value) ? Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.round(value))) : 0;
}

export function buildLeaderboardEntry({ name, school, weeklyXP, allTimeXP, weeklyMinutes, streakDays }) {
  return {
    name: (typeof name === 'string' && name.trim() || 'Student').slice(0, 40).trim(),
    school: (typeof school === 'string' && school.trim() || 'Independent').slice(0, 50).trim(),
    weeklyXP: scoreValue(weeklyXP),
    allTimeXP: scoreValue(allTimeXP),
    weeklyMinutes: scoreValue(weeklyMinutes),
    streakDays: scoreValue(streakDays),
  };
}

export function buildCompetitionStandings({ userId, entries = [], mode = 'weekly' }) {
  const ranked = entries.map((profile, index) => {
    const entry = {
      ...buildLeaderboardEntry(profile),
      id: profile.id,
      initials: getInitials(profile.name),
      avatarColor: AVATAR_PALETTE[index % AVATAR_PALETTE.length],
      isCurrentUser: profile.id === userId,
    };
    const score = mode === 'weekly' ? entry.weeklyXP : entry.allTimeXP;
    const leagueInfo = getLeagueProgress(entry.allTimeXP);
    return {
      ...entry,
      displayXP: score,
      league: leagueInfo.current,
    };
  });

  ranked.sort((a, b) => {
    if (b.displayXP !== a.displayXP) return b.displayXP - a.displayXP;
    return a.name.localeCompare(b.name, 'en') || a.id.localeCompare(b.id, 'en');
  });

  return ranked.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}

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
        weeklyGoalXP: 1000,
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
