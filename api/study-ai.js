const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_PER_MIN = 12;
const usageMap = new Map();

function checkRate(ip) {
  const now = Date.now();
  const hits = (usageMap.get(ip) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (hits.length >= RATE_LIMIT_MAX_PER_MIN) {
    return false;
  }
  hits.push(now);
  usageMap.set(ip, hits);
  return true;
}

function extractJsonBlock(text) {
  const cleaned = String(text || '').trim();
  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : cleaned;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const forwarded = req.headers['x-forwarded-for'];
  const clientIp =
    (Array.isArray(forwarded) ? forwarded[0] : String(forwarded || '')).split(',')[0].trim() ||
    'unknown';

  if (!checkRate(clientIp)) {
    return res.status(429).json({
      source: 'rate_limit',
      error: 'Too many requests. Please wait a minute and try again.',
    });
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    return res.status(200).json({
      source: 'fallback',
      reason: 'GEMINI_API_KEY not configured on server',
    });
  }

  const { mode } = req.body || {};
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    if (mode === 'proof_quiz') {
      const subject = String(req.body?.subject || 'General').slice(0, 80);
      const topic = String(req.body?.topic || subject).slice(0, 140);
      const academicTrack = String(req.body?.academicTrack || 'High School').slice(0, 80);

      const prompt = [
        `You are StudySprint's Proof-of-Study verifier for a ${academicTrack} student.`,
        `The student just finished a focus sprint on Subject: "${subject}", Topic: "${topic}".`,
        'Generate exactly 3 short, high-yield multiple-choice active-recall questions to verify they actually learned it.',
        'Return ONLY valid JSON matching this exact schema:',
        '{"questions":[{"question":"...","options":["...","...","...","..."],"answerIndex":0,"explanation":"1 short sentence"}]}',
        'Keep each question concise (under 140 chars) and each option under 70 chars. Ensure answerIndex is 0, 1, 2, or 3.',
      ].join('\n');

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.35, maxOutputTokens: 700 },
        }),
      });

      if (!response.ok) {
        return res.status(200).json({ source: 'fallback', reason: `Gemini API ${response.status}` });
      }

      const data = await response.json();
      const rawText =
        data?.candidates?.[0]?.content?.parts
          ?.map((p) => p.text)
          .filter(Boolean)
          .join('\n') || '';
      const parsed = extractJsonBlock(rawText);
      const validQuestions = Array.isArray(parsed?.questions)
        ? parsed.questions
            .filter(
              (q) =>
                q &&
                typeof q.question === 'string' &&
                Array.isArray(q.options) &&
                q.options.length === 4 &&
                Number.isInteger(q.answerIndex) &&
                q.answerIndex >= 0 &&
                q.answerIndex <= 3
            )
            .slice(0, 3)
        : [];

      if (validQuestions.length < 2) {
        return res.status(200).json({ source: 'fallback', reason: 'Unparseable quiz JSON' });
      }

      return res.status(200).json({
        source: 'gemini',
        questions: validQuestions,
      });
    }

    if (mode === 'doubt_tutor') {
      const subject = String(req.body?.subject || 'General').slice(0, 80);
      const question = String(req.body?.question || '').slice(0, 900);
      const language = req.body?.language === 'hinglish' ? 'hinglish' : 'english';
      const step = Math.min(3, Math.max(1, Number(req.body?.step) || 1));
      const academicTrack = String(req.body?.academicTrack || 'School / Exam Prep').slice(0, 80);
      const imageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64 : '';
      const imageMimeType =
        typeof req.body?.imageMimeType === 'string' && req.body.imageMimeType.startsWith('image/')
          ? req.body.imageMimeType
          : 'image/jpeg';

      const langInstruction =
        language === 'hinglish'
          ? 'Respond in natural, friendly Hinglish (Hindi written in Roman script mixed with standard English exam terms, like a great Indian mentor).'
          : 'Respond in clear, encouraging, concise English.';

      const stepInstruction =
        step === 1
          ? 'Give ONLY Hint 1: identify the core concept/formula needed and ask 1 tiny guiding question. Do NOT reveal the final numerical/full answer yet.'
          : step === 2
            ? 'Give Hint 2: show the exact step-by-step setup / substitution and where students usually slip, stopping right before the final answer so the student finishes it.'
            : 'Give Step 3 (Full Solution): provide the complete clean solution, final answer, and a 1-line "Mistake Trap to Remember" takeaway.';

      const textPrompt = [
        `You are StudySprint's 24/7 1:1 Doubt Tutor for a ${academicTrack} student.`,
        langInstruction,
        stepInstruction,
        `Subject: ${subject}`,
        question ? `Student's Doubt: ${question}` : 'Student uploaded an image of a question/problem.',
        'Keep the response crisp (under 140 words) and easy to scan.',
      ].join('\n');

      const parts = [{ text: textPrompt }];
      if (imageBase64 && imageBase64.length < 3_500_000) {
        parts.push({
          inlineData: {
            mimeType: imageMimeType,
            data: imageBase64,
          },
        });
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: { temperature: 0.35, maxOutputTokens: 450 },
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
        return res.status(200).json({ source: 'fallback', reason: 'Empty tutor response' });
      }

      return res.status(200).json({
        source: 'gemini',
        step,
        reply,
      });
    }

    return res.status(400).json({ error: 'Unknown mode' });
  } catch {
    return res.status(200).json({ source: 'fallback', reason: 'Network or parsing error' });
  }
}
