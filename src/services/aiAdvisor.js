const GEMINI_KEY_STORAGE = 'studysprint_gemini_api_key';

export function getGeminiApiKey() {
  const envKey = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_GEMINI_API_KEY) || '';
  if (envKey) return envKey;
  try {
    return window.localStorage.getItem(GEMINI_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function setGeminiApiKey(key) {
  try {
    const clean = (key || '').trim();
    if (!clean) {
      window.localStorage.removeItem(GEMINI_KEY_STORAGE);
    } else {
      window.localStorage.setItem(GEMINI_KEY_STORAGE, clean);
    }
    return true;
  } catch {
    return false;
  }
}

export function hasEnvGeminiKey() {
  return Boolean(typeof import.meta !== 'undefined' && import.meta.env?.VITE_GEMINI_API_KEY);
}

export const CAREER_INTEREST_TAGS = [
  'Coding & AI',
  'Medicine & Bio',
  'Math & Finance',
  'Design & Media',
  'Law & Leadership',
  'Physics & Space',
  'Business & Startups',
  'Teaching & Research',
];

const CAREER_TRACKS = [
  {
    id: 'software-ai',
    title: 'Software & AI Engineering',
    tagline: 'Build apps, AI models, developer tools, and high-impact tech products.',
    subjectKeywords: ['computer', 'math', 'artificial', 'physics', 'data', 'algorithm', 'web', 'system'],
    interestKeywords: ['Coding & AI', 'Business & Startups'],
    exams: 'JEE Main/Adv, BITSAT, SAT, CS Olympiads, University Hackathons',
    skills: ['Python / JavaScript', 'Data Structures & Algorithms', 'Applied AI & APIs', 'System Design'],
    roadmap: [
      'Months 1–4: Lock fundamentals in Mathematics + build 2 small real-world coding projects.',
      'Months 5–8: Practice problem-solving weekly and enter 1 student hackathon or open-source repo.',
      'Months 9–12: Pair mock exam prep with a crisp GitHub portfolio showcasing your best work.',
    ],
  },
  {
    id: 'medicine-bio',
    title: 'Medicine, Healthcare & Biotech',
    tagline: 'Diagnose, heal, and advance modern healthcare, genetics, and biotech.',
    subjectKeywords: ['bio', 'chem', 'science', 'physics'],
    interestKeywords: ['Medicine & Bio', 'Teaching & Research'],
    exams: 'NEET UG, AIIMS/JIPMER seats, AP Biology, BSc Biotech entrances',
    skills: ['Conceptual Biology Recall', 'Organic Chemistry Mechanisms', 'Lab Observation', 'Scientific Reading'],
    roadmap: [
      'Months 1–4: Build spaced-repetition flashcards for core Biology diagrams & high-yield terms.',
      'Months 5–8: Balance Chemistry numericals with timed weekly MCQ drills and error logs.',
      'Months 9–12: Run full mock papers under exam conditions and close weak-topic confidence gaps.',
    ],
  },
  {
    id: 'data-finance',
    title: 'Data Science, Quant & Finance',
    tagline: 'Turn messy numbers into forecasts, markets strategy, and smart decisions.',
    subjectKeywords: ['math', 'stat', 'econ', 'computer', 'artificial', 'data'],
    interestKeywords: ['Math & Finance', 'Business & Startups', 'Coding & AI'],
    exams: 'CUET, IPMAT, SAT Math, JEE (Data/Math degrees), Finance Olympiads',
    skills: ['Probability & Statistics', 'SQL & Python Analytics', 'Spreadsheet Modeling', 'Clear Data Storytelling'],
    roadmap: [
      'Months 1–4: Strengthen Algebra, Probability & Calculus confidence above 4/5.',
      'Months 5–8: Analyze one real public dataset and publish a clean visual report.',
      'Months 9–12: Practice logical reasoning speed alongside quantitative mock tests.',
    ],
  },
  {
    id: 'design-media',
    title: 'Product Design, UX & Architecture',
    tagline: 'Shape how millions experience apps, physical spaces, and visual stories.',
    subjectKeywords: ['english', 'social', 'art', 'computer', 'math'],
    interestKeywords: ['Design & Media', 'Business & Startups'],
    exams: 'UCEED, NID, NATA, JEE B.Arch, Portfolio-based global admissions',
    skills: ['Visual Hierarchy & UI Systems', 'Rapid Sketching & Prototyping', 'User Research', 'Storytelling'],
    roadmap: [
      'Months 1–4: Study great everyday products and recreate 3 crisp interface or spatial layouts.',
      'Months 5–8: Gather feedback from real students and assemble a 5-piece process portfolio.',
      'Months 9–12: Practice timed sketching/aptitude prompts and refine case-study storytelling.',
    ],
  },
  {
    id: 'law-policy',
    title: 'Civil Services, Law & Public Policy',
    tagline: 'Lead public systems, argue complex cases, and solve society-scale challenges.',
    subjectKeywords: ['social', 'english', 'hindi', 'history', 'econ', 'pol'],
    interestKeywords: ['Law & Leadership', 'Teaching & Research'],
    exams: 'CLAT, AILET, CUET Humanities, UPSC (long-term track), Debate & MUNs',
    skills: ['Structured Argumentation', 'Speed Reading & Comprehension', 'Current Affairs Synthesis', 'Ethical Reasoning'],
    roadmap: [
      'Months 1–4: Build a daily 20-minute reading & summary habit inside your Study Diary.',
      'Months 5–8: Join debate/essay competitions and drill logical & legal reasoning passages.',
      'Months 9–12: Take timed comprehension mocks and strengthen weak GK/current-affairs pillars.',
    ],
  },
  {
    id: 'science-research',
    title: 'Pure Sciences, Aerospace & R&D',
    tagline: 'Push frontiers in physics, clean energy, robotics, and space exploration.',
    subjectKeywords: ['physics', 'math', 'chem', 'science', 'bio'],
    interestKeywords: ['Physics & Space', 'Teaching & Research', 'Coding & AI'],
    exams: 'IAT (IISER), NEST, JEE Advanced, Physics/Astronomy Olympiads',
    skills: ['First-Principles Derivations', 'Experimental Error Analysis', 'Scientific Python', 'Technical Writing'],
    roadmap: [
      'Months 1–4: Master core Physics derivations and connect theory to real-world phenomena.',
      'Months 5–8: Run one independent experiment, simulation, or science-fair project.',
      'Months 9–12: Drill conceptual Olympiad-style problems across your lowest-confidence chapters.',
    ],
  },
];

export function computeCareerMatches({ subjectBreakdown = [], interests = [] }) {
  const activeSubjects = subjectBreakdown.filter((s) => s.totalMinutes > 0 || (s.avgConfidence ?? 0) > 0);
  return CAREER_TRACKS.map((track) => {
    let score = 48;
    const matchedReasons = [];

    for (const s of activeSubjects) {
      const lower = s.subject.toLowerCase();
      if (track.subjectKeywords.some((kw) => lower.includes(kw))) {
        const confBoost = s.avgConfidence ? (s.avgConfidence - 2.5) * 6 : 3;
        const timeBoost = Math.min(8, Math.round(s.totalMinutes / 45));
        score += Math.max(2, confBoost + timeBoost);
        if (s.avgConfidence >= 3.5) {
          matchedReasons.push(`Strong confidence in ${s.subject} (${s.avgConfidence.toFixed(1)}/5)`);
        } else if (s.totalMinutes >= 45) {
          matchedReasons.push(`Active effort invested in ${s.subject}`);
        }
      }
    }

    for (const interest of interests) {
      if (track.interestKeywords.includes(interest)) {
        score += 14;
        matchedReasons.push(`Matches your interest in ${interest}`);
      }
    }

    return {
      ...track,
      matchScore: Math.max(35, Math.min(98, Math.round(score))),
      reasons: matchedReasons.length
        ? Array.from(new Set(matchedReasons)).slice(0, 3)
        : ['Balanced foundation track worth exploring'],
    };
  }).sort((a, b) => b.matchScore - a.matchScore);
}

function buildStudentContextSummary({ settings, weeklyProgress, subjectBreakdown, weakestSubject, tasks, diaryEntries, careerProfile }) {
  const subjectLines = subjectBreakdown
    .filter((s) => s.totalMinutes > 0)
    .map((s) => `- ${s.subject}: ${s.weekMinutes}m (7d), ${s.totalMinutes}m total, avg confidence ${s.avgConfidence ? s.avgConfidence.toFixed(1) : 'N/A'}/5`)
    .join('\n');

  const recentDiary = (diaryEntries || [])
    .slice(0, 3)
    .map((d) => `- [${d.date} · ${d.mood}] ${d.note}`)
    .join('\n');

  const pendingTasks = (tasks || []).filter((t) => !t.completed).length;

  return `Student Name: ${settings.studentName || 'Student'}
Academic Track: ${settings.academicTrack || 'Not set'}
Weekly Goal: ${settings.weeklyGoalHours || 14}h | Completed (7d): ${weeklyProgress.weekMinutes}m (${weeklyProgress.percent}%) | Remaining: ${weeklyProgress.remainingMinutes}m
Weakest Subject: ${weakestSubject?.hasData ? `${weakestSubject.subjects.join(', ')} (${weakestSubject.avgConfidence.toFixed(1)}/5)` : 'Insufficient data'}
Pending Tasks: ${pendingTasks}
Exam Target: ${settings.examCountdown?.title || 'None'} (${settings.examCountdown?.date || 'no date'})
Interests: ${(careerProfile?.interests || []).join(', ') || 'Not specified'}
Dream Goal / Note: ${careerProfile?.goalNote || 'Not specified'}
Subjects Breakdown:
${subjectLines || '- No sessions logged yet'}
Recent Diary:
${recentDiary || '- No diary entries yet'}`;
}

async function callGeminiText(prompt, apiKey, expectJson = false) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const body = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.55,
      ...(expectJson ? { responseMimeType: 'application/json' } : {}),
    },
  };
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`Gemini API returned HTTP ${res.status}`);
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  if (!text) throw new Error('Gemini API returned an empty response.');
  return text;
}

export async function extractStudentInsights(payload) {
  const contextText = buildStudentContextSummary(payload);
  const careerMatches = computeCareerMatches({
    subjectBreakdown: payload.subjectBreakdown,
    interests: payload.careerProfile?.interests || [],
  });
  const apiKey = getGeminiApiKey();

  if (apiKey) {
    try {
      const prompt = `You are a sharp, empathetic academic strategist and career mentor for a student using StudySprint.
Analyze this student's REAL data and return strictly valid JSON with these exact keys:
{
  "headline": "1 punchy sentence summarizing their current trajectory",
  "strengths": ["3 short specific bullets grounded in the data"],
  "risks": ["2-3 specific blind spots or risks if nothing changes"],
  "ifYouContinue": "2 concrete sentences describing what will likely happen in 4-8 weeks if they keep their exact current pace",
  "ifYouAdjust": "2 concrete sentences describing what improves in 4-8 weeks if they close their weakest gap",
  "nextActions": ["3 practical 24-72h actions"]
}

Student Data:
${contextText}`;

      const raw = await callGeminiText(prompt, apiKey, true);
      const parsed = JSON.parse(raw);
      return {
        source: 'gemini',
        headline: parsed.headline || 'Personalized AI analysis complete.',
        strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
        risks: Array.isArray(parsed.risks) ? parsed.risks : [],
        ifYouContinue: parsed.ifYouContinue || '',
        ifYouAdjust: parsed.ifYouAdjust || '',
        nextActions: Array.isArray(parsed.nextActions) ? parsed.nextActions : [],
        careerMatches,
      };
    } catch (err) {
      return {
        ...buildLocalInsights(payload, careerMatches),
        apiNotice: `Gemini API call failed (${err.message}). Showing transparent local analysis instead.`,
      };
    }
  }

  return buildLocalInsights(payload, careerMatches);
}

function buildLocalInsights({ weeklyProgress, subjectBreakdown, weakestSubject, tasks }, careerMatches) {
  const active = subjectBreakdown.filter((s) => s.totalMinutes > 0).sort((a, b) => (b.avgConfidence ?? 0) - (a.avgConfidence ?? 0));
  const strongest = active[0];
  const pending = (tasks || []).filter((t) => !t.completed).length;

  const strengths = [];
  if (strongest && strongest.avgConfidence) {
    strengths.push(`${strongest.subject} is your anchor subject (${strongest.avgConfidence.toFixed(1)}/5 confidence, ${strongest.totalMinutes}m logged).`);
  }
  if (weeklyProgress.percent >= 50) {
    strengths.push(`Solid weekly momentum at ${weeklyProgress.percent}% of your ${Math.round(weeklyProgress.goalMinutes / 60)}h target.`);
  } else if (weeklyProgress.weekMinutes > 0) {
    strengths.push(`You've already built ${weeklyProgress.weekMinutes}m of real logged proof this week.`);
  } else {
    strengths.push('Clean starting slate — logging just one 25-minute sprint unlocks personalized tracking.');
  }
  if (careerMatches[0]) {
    strengths.push(`Top emerging direction: ${careerMatches[0].title} (${careerMatches[0].matchScore}% match).`);
  }

  const risks = [];
  if (weakestSubject?.hasData) {
    risks.push(`${weakestSubject.subjects.join(', ')} averages ${weakestSubject.avgConfidence.toFixed(1)}/5 confidence — high risk of losing marks under exam pressure.`);
  }
  if (weeklyProgress.remainingMinutes > 0) {
    risks.push(`You are ${Math.round((weeklyProgress.remainingMinutes / 60) * 10) / 10}h short of this week's target.`);
  }
  if (pending >= 3) {
    risks.push(`${pending} pending tasks can pile up if left unscheduled into sprint blocks.`);
  }
  if (!risks.length) {
    risks.push('No major risks detected yet — keep balanced coverage across all subjects.');
  }

  const ifYouContinue = weakestSubject?.hasData
    ? `At your current pace, ${strongest?.subject || 'your strongest subject'} will stay solid, but ${weakestSubject.subjects[0]} could widen into a revision bottleneck right before exams.`
    : `Without regular logged sessions across multiple subjects, weak spots stay hidden until mock tests reveal them late.`;

  const ifYouAdjust = weakestSubject?.hasData
    ? `Shifting just 35 focused minutes/day (with Focus Shield on) toward ${weakestSubject.subjects[0]} plus SM-2 flashcards can realistically lift confidence above 3.8/5 inside 3–4 weeks.`
    : `Completing one 45-minute Focus Shield sprint daily builds a clear 7-day trend, accurate AI insights, and momentum toward your target career track.`;

  const nextActions = [
    weakestSubject?.hasData
      ? `Run a 45m Focus Shield sprint on ${weakestSubject.subjects[0]} today and log honest 1–5 confidence.`
      : 'Log your first 25m Focus Shield study session today.',
    pending > 0
      ? 'Move your top 1 high-priority task into "Doing" on the Kanban board.'
      : 'Add 3 concrete weekly study tasks in Diary & Tasks.',
    `Explore the ${careerMatches[0]?.title || 'top'} 12-month roadmap below and pick 1 skill to practice this week.`,
  ];

  return {
    source: 'local',
    headline: weakestSubject?.hasData
      ? `Strong base in ${strongest?.subject || 'core topics'} — closing ${weakestSubject.subjects[0]} unlocks the biggest upside.`
      : 'Add your first sessions or a Gemini API key to unlock deeper personalized forecasting.',
    strengths,
    risks,
    ifYouContinue,
    ifYouAdjust,
    nextActions,
    careerMatches,
  };
}

export async function askCareerMentor({ question, settings, weeklyProgress, subjectBreakdown, weakestSubject, tasks, diaryEntries, careerProfile }) {
  const apiKey = getGeminiApiKey();
  const contextText = buildStudentContextSummary({ settings, weeklyProgress, subjectBreakdown, weakestSubject, tasks, diaryEntries, careerProfile });
  const matches = computeCareerMatches({ subjectBreakdown, interests: careerProfile?.interests || [] });

  if (apiKey) {
    try {
      const prompt = `You are StudySprint's Career & Future Mentor. Give clear, honest, motivating, practical advice tailored strictly to this student's data. Keep it concise (under 180 words), with bullet points.

Student Data:
${contextText}

Student Question: "${question}"`;
      const text = await callGeminiText(prompt, apiKey, false);
      return { source: 'gemini', answer: text };
    } catch (err) {
      return {
        source: 'local',
        answer: `Gemini API was unavailable (${err.message}). Based on your local profile: your top match right now is **${matches[0].title}** (${matches[0].matchScore}%), followed by **${matches[1].title}** (${matches[1].matchScore}%). Focus on strengthening ${weakestSubject?.hasData ? weakestSubject.subjects[0] : 'core subjects'} while exploring ${matches[0].exams}.`,
      };
    }
  }

  return {
    source: 'local',
    answer: `Based on your current subjects and interests, your strongest career match is **${matches[0].title}** (${matches[0].matchScore}% match), followed by **${matches[1].title}** (${matches[1].matchScore}%).\n\n• Key exams to look into: ${matches[0].exams}\n• Priority skills to build: ${matches[0].skills.join(', ')}\n• Immediate next step: ${matches[0].roadmap[0]}\n\nAdd your optional Gemini API key above for live custom Q&A on colleges, streams, scholarships, and career trade-offs.`,
  };
}
