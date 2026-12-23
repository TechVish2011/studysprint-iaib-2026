import { getTodayISO } from '../utils/dates.js';

export const MISTAKE_TYPES = [
  'Formula Gap',
  'Concept Confusion',
  'Calculation Slip',
  'Exam Trap / Misread',
];

export function getMistakesStorageKey(userId) {
  return `studysprint_mistakes_${userId || 'default'}`;
}

export function loadMistakes(userId) {
  try {
    const raw = window.localStorage.getItem(getMistakesStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMistakes(items, userId) {
  try {
    window.localStorage.setItem(getMistakesStorageKey(userId), JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

export function createMistakeEntry({
  subject,
  topic,
  question,
  mistakeType = 'Concept Confusion',
  takeaway,
}) {
  return {
    id: `mst_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    subject: (subject || 'General').trim(),
    topic: (topic || subject || 'General').trim(),
    question: (question || '').trim(),
    mistakeType: MISTAKE_TYPES.includes(mistakeType) ? mistakeType : 'Concept Confusion',
    takeaway: (takeaway || '').trim(),
    mastered: false,
    date: getTodayISO(),
    createdAt: new Date().toISOString(),
  };
}

function buildOfflineHint({ subject, question, language, step }) {
  const qSnippet = (question || 'your uploaded question').trim().slice(0, 90);
  if (language === 'hinglish') {
    if (step === 1) {
      return `Hint 1 (${subject}): "${qSnippet}" ko solve karne se pehle 2 cheezein likho — (1) kya given values/conditions hain, aur (2) kaunsa main formula ya rule connect hota hai. Ek baar rough mein try karo, phir Hint 2 dabao!`;
    }
    if (step === 2) {
      return `Hint 2 (${subject}): Ab values ko standard units mein convert karke formula mein substitute karo. Check karo ki kahin sign (+/-) ya unit conversion mein galti toh nahi ho rahi. Answer nikal ke Step 3 se match karo.`;
    }
    return `Step 3 (${subject}): Offline mode mein full AI walkthrough available nahi hai (Vercel pe GEMINI_API_KEY set hote hi live photo + Hinglish tutor chalega). Abhi is mistake ka main takeaway Mistake Notebook mein save kar lo taaki exam se pehle dubara galat na ho!`;
  }

  if (step === 1) {
    return `Hint 1 (${subject}): Before solving "${qSnippet}", write down (1) what is given, (2) what is asked, and (3) the core theorem or formula linking them. Try setting up the first equation, then tap Hint 2.`;
  }
  if (step === 2) {
    return `Hint 2 (${subject}): Substitute your given values carefully and double-check units, signs, and boundary conditions. Once you have an attempt, tap Step 3 to verify.`;
  }
  return `Step 3 (${subject}): Live AI walkthrough needs GEMINI_API_KEY configured on Vercel. Save the exact step where you got stuck into your Mistake Notebook so you can review it before exams.`;
}

export async function requestDoubtHint({
  subject = 'General',
  question = '',
  imageBase64 = '',
  imageMimeType = 'image/jpeg',
  language = 'hinglish',
  step = 1,
  academicTrack = 'High School',
}) {
  const isStaticLocalServer =
    typeof window !== 'undefined' &&
    (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost') &&
    (window.location.port === '4173' || window.location.port === '5173');

  if (!isStaticLocalServer) {
    try {
      const res = await fetch('/api/study-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'doubt_tutor',
          subject,
          question,
          imageBase64,
          imageMimeType,
          language,
          step,
          academicTrack,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.source === 'gemini' && data.reply) {
          return { source: 'gemini', step, reply: data.reply };
        }
      }
    } catch {
      // Offline fallback
    }
  }

  return {
    source: 'offline-mentor',
    step,
    reply: buildOfflineHint({ subject, question, language, step }),
  };
}
