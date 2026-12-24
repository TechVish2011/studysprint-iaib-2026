export const AI_BOTS = [
  {
    id: 'planner',
    name: 'Planner Bot',
    role: 'Schedule & Recovery Architect',
    description: 'Builds balanced 3-day study blocks around your daily time window, weak subjects, and pending tasks.',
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
    description: 'Targets your lowest-confidence, weak-tagged, and neglected subjects before exam deadlines.',
  },
  {
    id: 'accountability',
    name: 'Diary & Habit Bot',
    role: 'Reflection & Task Momentum',
    description: 'Reviews your personal diary mood, due flashcards, streaks, and pending tasks to keep daily consistency high.',
  },
];

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_PER_MIN = 10;
const RATE_LIMIT_DAILY_MS = 86_400_000;
const RATE_LIMIT_MAX_PER_DAY = 30;
const ARENA_MAX_PER_DAY = 5;
const usageStore = new Map();

const ARENA_MODELS = [
  { id: 'auto', label: 'Fast (Gemini 2.5 Flash)', provider: 'gemini', model: 'gemini-2.5-flash' },
  { id: 'arena-reasoning', label: 'Deep Reasoning (Arena)', provider: 'arena', model: process.env.ARENA_MODEL_REASONING || 'o3-mini' },
  { id: 'arena-general', label: 'Pro Tutor (Arena)', provider: 'arena', model: process.env.ARENA_MODEL_GENERAL || 'gpt-4o' },
];

function checkRateLimit(clientKey, isArena = false) {
  const now = Date.now();
  const entry = usageStore.get(clientKey) || { minute: [], day: [], arenaDay: [] };
  entry.minute = entry.minute.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  entry.day = entry.day.filter((t) => now - t < RATE_LIMIT_DAILY_MS);
  entry.arenaDay = entry.arenaDay.filter((t) => now - t < RATE_LIMIT_DAILY_MS);

  if (entry.minute.length >= RATE_LIMIT_MAX_PER_MIN) {
    return { allowed: false, message: 'Too many AI requests. Please wait a minute and try again.' };
  }
  if (entry.day.length >= RATE_LIMIT_MAX_PER_DAY) {
    return { allowed: false, message: 'Daily AI limit reached (30/day). Try again tomorrow.' };
  }
  if (isArena && entry.arenaDay.length >= ARENA_MAX_PER_DAY) {
    return { allowed: false, message: 'Daily Arena model limit reached (5/day). Switch to Fast (Gemini Flash).' };
  }

  entry.minute.push(now);
  entry.day.push(now);
  if (isArena) entry.arenaDay.push(now);
  usageStore.set(clientKey, entry);
  return {
    allowed: true,
    remainingToday: RATE_LIMIT_MAX_PER_DAY - entry.day.length,
    remainingArenaToday: ARENA_MAX_PER_DAY - entry.arenaDay.length,
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const requestedModelId = String(req.body?.modelId || 'auto');
  const selectedModel = ARENA_MODELS.find((m) => m.id === requestedModelId) || ARENA_MODELS[0];
  const isArena = selectedModel.provider === 'arena';

  const forwarded = req.headers['x-forwarded-for'];
  const clientIp = (Array.isArray(forwarded) ? forwarded[0] : String(forwarded || '')).split(',')[0].trim() || 'unknown';
  const userKey = String(req.body?.profile?.studentName || '').trim().toLowerCase().slice(0, 40) || 'anon';
  const rate = checkRateLimit(`${clientIp}:${userKey}`, isArena);
  if (!rate.allowed) {
    return res.status(429).json({
      source: 'rate_limit',
      error: rate.message,
    });
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey && !isArena) {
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
      'Be concise, practical, encouraging, and grounded strictly in the student data below. Never invent fake scores.',
      `Student: ${profile.studentName || 'Student'} | Track: ${profile.academicTrack || 'General'} | School: ${profile.schoolName || 'N/A'}`,
      `Goal Focus: ${profile.studyGoal || 'exams'} | Daily Budget: ${profile.dailyStudyMinutes || 90}m | Best Window: ${profile.preferredTime || 'evening'}`,
      `Self-Identified Tough Subjects: ${(profile.weakSubjects || []).join(', ') || 'None selected'}`,
      `Weekly Goal: ${metrics.weeklyGoalHours || 14}h | Last 7 Days Studied: ${metrics.weeklyHours || 0}h (${metrics.progressPercent || 0}%) | Remaining: ${metrics.remainingHours || 0}h`,
      `Weakest Subject (from logs): ${metrics.weakestSubject || 'None yet'} | Neglected Subjects: ${(metrics.neglectedSubjects || []).join(', ') || 'None'}`,
      `Due Flashcards Today: ${metrics.dueFlashcardsCount || 0}`,
      `Exam Target: ${profile.examTitle || 'None set'} (${profile.examDate || 'No date'})`,
      `Pending Tasks (${metrics.pendingTasksCount || 0}): ${(metrics.pendingTasks || []).slice(0, 5).join('; ') || 'None'}`,
      `Latest Diary Note: ${metrics.latestDiary || 'None'}`,
      `Recent Sessions: ${(metrics.recentTopics || []).slice(0, 6).join('; ') || 'None logged yet'}`,
    ].join('\n');

    let userPrompt = '';
    if (action === 'study_plan') {
      userPrompt =
        'Create a realistic 3-step personalized study action plan for the next 3 days sized to the student’s daily study budget, preferred time window, due flashcards, tasks, and weak subjects.';
    } else if (action === 'diagnose') {
      userPrompt =
        'Diagnose the student’s current study balance in 3 short bullet points: 1 strength, 1 risk/gap, and 1 immediate next session recommendation with exact minutes.';
    } else {
      userPrompt = `Student question: "${String(question).slice(0, 500)}"\nRespond in 3-5 helpful, specific sentences from your bot persona referencing their real data when relevant.`;
    }

    if (isArena) {
      const arenaKey = process.env.ARENA_API_KEY;
      const arenaBase = (process.env.ARENA_BASE_URL || 'https://api.arena.ai/v1').replace(/\/$/, '');
      if (!arenaKey) {
        return res.status(200).json({
          source: 'fallback',
          reason: 'ARENA_API_KEY not configured on server',
          error: 'Arena model is not configured yet. Add ARENA_API_KEY in Vercel or switch to Fast (Gemini Flash).',
        });
      }
      const arenaRes = await fetch(`${arenaBase}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${arenaKey}`,
        },
        body: JSON.stringify({
          model: selectedModel.model,
          messages: [
            { role: 'system', content: systemContext },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.4,
          max_tokens: 400,
        }),
      });
      if (!arenaRes.ok) {
        return res.status(200).json({ source: 'fallback', reason: `Arena API ${arenaRes.status}` });
      }
      const arenaData = await arenaRes.json();
      const arenaReply = arenaData?.choices?.[0]?.message?.content?.trim() || '';
      if (!arenaReply) {
        return res.status(200).json({ source: 'fallback', reason: 'Empty Arena response' });
      }
      return res.status(200).json({
        source: 'arena',
        model: selectedModel.model,
        botId: bot.id,
        reply: arenaReply,
        remainingArenaToday: rate.remainingArenaToday,
      });
    }

    const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent';
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: `${systemContext}\n\n${userPrompt}` }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 400 },
      }),
    });

    if (!response.ok) {
      let detail = '';
      try {
        const errJson = await response.json();
        detail = errJson?.error?.message || '';
      } catch {
        // ignore parse error
      }
      return res.status(200).json({
        source: 'fallback',
        reason: `Gemini API ${response.status}${detail ? `: ${detail.slice(0, 140)}` : ''}`,
      });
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
