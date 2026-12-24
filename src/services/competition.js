import { getLeagueProgress } from './scoring.js';

const AVATAR_PALETTE = ['#4f46e5', '#059669', '#0284c7', '#9333ea', '#d97706', '#db2777'];

function getInitials(name) {
  const parts = (name || 'U').trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0] || 'U').slice(0, 2).toUpperCase();
}

/**
 * Builds leaderboard standings strictly from real registered user accounts and their actual stored study data.
 * Zero fictional or hardcoded demo profiles are injected.
 */
export function buildCompetitionStandings({
  activeUser,
  studentName,
  schoolName,
  weeklyXP,
  allTimeXP,
  weeklyMinutes,
  streakDays,
  registeredUsers = [],
  mode = 'weekly',
}) {
  const entries = [];

  for (let i = 0; i < registeredUsers.length; i += 1) {
    const usr = registeredUsers[i];
    const isCurrent = activeUser && usr.id === activeUser.id;

    if (isCurrent) {
      entries.push({
        id: usr.id,
        name: studentName?.trim() || usr.name,
        initials: getInitials(studentName || usr.name),
        avatarColor: AVATAR_PALETTE[i % AVATAR_PALETTE.length],
        avatarUrl: usr.avatarUrl || '',
        school: schoolName?.trim() || 'Independent',
        weeklyXP,
        allTimeXP,
        weeklyMinutes,
        streakDays,
        isCurrentUser: true,
      });
    } else {
      entries.push({
        id: usr.id,
        name: usr.name || 'Student',
        initials: getInitials(usr.name),
        avatarColor: AVATAR_PALETTE[i % AVATAR_PALETTE.length],
        avatarUrl: '',
        school: usr.school?.trim() || 'Independent',
        weeklyXP: Number.isFinite(usr.weeklyXP) ? usr.weeklyXP : 0,
        allTimeXP: Number.isFinite(usr.allTimeXP) ? usr.allTimeXP : 0,
        weeklyMinutes: Number.isFinite(usr.weeklyMinutes) ? usr.weeklyMinutes : 0,
        streakDays: Number.isFinite(usr.streakDays) ? usr.streakDays : 0,
        isCurrentUser: false,
      });
    }
  }

  // Fallback if activeUser isn't in registeredUsers list yet
  if (activeUser && !entries.some((e) => e.isCurrentUser)) {
    entries.push({
      id: activeUser.id,
      name: studentName?.trim() || activeUser.name,
      initials: getInitials(studentName || activeUser.name),
      avatarColor: '#4f46e5',
      avatarUrl: activeUser.avatarUrl || '',
      school: schoolName?.trim() || 'Independent',
      weeklyXP,
      allTimeXP,
      weeklyMinutes,
      streakDays,
      isCurrentUser: true,
    });
  }

  const ranked = entries.map((entry) => {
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
    if (a.isCurrentUser) return -1;
    if (b.isCurrentUser) return 1;
    return a.name.localeCompare(b.name);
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
