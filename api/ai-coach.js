export const AI_BOTS = [
  {
    id: 'planner',
    name: 'Planner Bot',
    role: 'Schedule & Recovery Architect',
    description: 'Builds balanced 3-day study blocks around your remaining weekly hours and pending tasks.',
  },
  {
    id: 'tutor',
    name: 'Concept Tutor Bot',
    role: 'Topic Explainer & Active Recall',
    description: 'Breaks down tough topics from your logged sessions and quizzes you with quick recall prompts.',
  },
  {
    id: 'strategist',
    name: 'Exam Strategist Bot',
    role: 'Weakness & Confidence Coach',
    description: 'Targets your lowest-confidence and neglected subjects before exam deadlines.',
  },
  {
    id: 'accountability',
    name: 'Diary & Habit Bot',
    role: 'Reflection & Task Momentum',
    description: 'Reviews your personal diary mood, streaks, and pending tasks to keep daily consistency high.',
  },
];

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_PER_MIN = 10;
const RATE_LIMIT_DAILY_MS = 86_400_000;
const RATE_LIMIT_MAX_PER_DAY = 30;
const usageStore = new Map();

function checkRateLimit(clientKey) {
  const now = Date.now();
  const entry = usageStore.get(clientKey) || { minute: [], day: [] };
  entry.minute = entry.minute.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  entry.day = entry.day.filter((t) => now - t < RATE_LIMIT_DAILY_MS);

  if (entry.minute.length >= RATE_LIMIT_MAX_PER_MIN) {
    return { allowed: false, message: 'Too many AI requests. Please wait a minute and try again.' };
  }
  if (entry.day.length >= RATE_LIMIT_MAX_PER_DAY) {
    return { allowed: false, message: 'Daily AI limit reached (30/day). Try again tomorrow.' };
  }

  entry.minute.push(now);
  entry.day.push(now);
  usageStore.set(clientKey, entry);
  return { allowed: true, remainingToday: RATE_LIMIT_MAX_PER_DAY - entry.day.length };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const forwarded = req.headers['x-forwarded-for'];
  const clientIp = (Array.isArray(forwarded) ? forwarded[0] : String(forwarded || '')).split(',')[0].trim() || 'unknown';
  const userKey = String(req.body?.profile?.studentName || '').trim().toLowerCase().slice(0, 40) || 'anon';
  const rate = checkRateLimit(`${clientIp}:${userKey}`);
  if (!rate.allowed) {
    return res.status(429).json({
      source: 'rate_limit',
      error: rate.message,
    });
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    return res.status(200).json({
      source: 'fallback',
      reason: 'GEMINI_API_KEY not configured on server',
    });
  }

  try {
    const {
      botId = 'planner',
      action = 'study_plan',
      profile = {},
      metrics = {},
      question = '',
    } = req.body || {};

    const bot = AI_BOTS.find((b) => b.id === botId) || AI_BOTS[0];

    const systemContext = [
      `You are ${bot.name} (${bot.role}) inside StudySprint.`,
      'Be concise, encouraging, and grounded strictly in the student data below. Never invent fake scores.',
      `Student: ${profile.studentName || 'Student'} | Track: ${profile.academicTrack || 'General'} | School: ${profile.schoolName || 'N/A'}`,
      `Weekly Goal: ${metrics.weeklyGoalHours || 14}h | Last 7 Days Studied: ${metrics.weeklyHours || 0}h (${metrics.progressPercent || 0}%) | Remaining: ${metrics.remainingHours || 0}h`,
      `Weakest Subject: ${metrics.weakestSubject || 'None yet'} | Neglected Subjects: ${(metrics.neglectedSubjects || []).join(', ') || 'None'}`,
      `Exam Target: ${profile.examTitle || 'None set'} (${profile.examDate || 'No date'})`,
      `Pending Tasks (${metrics.pendingTasksCount || 0}): ${(metrics.pendingTasks || []).slice(0, 5).join('; ') || 'None'}`,
      `Latest Diary Note: ${metrics.latestDiary || 'None'}`,
      `Recent Sessions: ${(metrics.recentTopics || []).slice(0, 6).join('; ') || 'None logged yet'}`,
    ].join('\n');

    let userPrompt = '';
    if (action === 'study_plan') {
      userPrompt =
        'Create a realistic 3-step personalized study action plan for the next 3 days using the student’s subjects, tasks, and confidence data.';
    } else if (action === 'diagnose') {
      userPrompt =
        'Diagnose the student’s current study balance in 3 short bullet points: 1 strength, 1 risk/gap, and 1 immediate 45-minute next session recommendation.';
    } else {
      userPrompt = `Student question: "${String(question).slice(0, 500)}"\nRespond in 3-5 helpful sentences from your bot persona.`;
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: `${systemContext}\n\n${userPrompt}` }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 360 },
      }),
    });

    if (!response.ok) {
      return res.status(200).json({ source: 'fallback', reason: `Gemini API ${response.status}` });
    }

    const data = await response.json();
    const reply =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text)
        .filter(Boolean)
        .join('\n')
        .trim() || '';

    if (!reply) {
      return res.status(200).json({ source: 'fallback', reason: 'Empty model response' });
    }

    return res.status(200).json({ source: 'gemini', botId: bot.id, reply });
  } catch {
    return res.status(200).json({ source: 'fallback', reason: 'Network or parsing error' });
  }
}
