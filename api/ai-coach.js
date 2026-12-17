export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    return res.status(200).json({
      source: 'fallback',
      reason: 'GEMINI_API_KEY not configured on server',
    });
  }

  try {
    const { action = 'study_plan', profile = {}, metrics = {}, question = '' } = req.body || {};

    const systemContext = [
      'You are StudySprint AI Coach, an encouraging, practical academic strategist for a student.',
      'Be concise, concrete, and grounded strictly in the student data provided. Never invent fake scores.',
      `Student: ${profile.studentName || 'Student'} | Track: ${profile.academicTrack || 'General'} | School: ${profile.schoolName || 'N/A'}`,
      `Weekly Goal: ${metrics.weeklyGoalHours || 14}h | Last 7 Days Studied: ${metrics.weeklyHours || 0}h (${metrics.progressPercent || 0}%) | Remaining: ${metrics.remainingHours || 0}h`,
      `Weakest Subject: ${metrics.weakestSubject || 'None yet'} | Neglected Subjects: ${(metrics.neglectedSubjects || []).join(', ') || 'None'}`,
      `Exam Target: ${profile.examTitle || 'None set'} (${profile.examDate || 'No date'})`,
      `Recent Topics: ${(metrics.recentTopics || []).slice(0, 6).join('; ') || 'None logged yet'}`,
    ].join('\n');

    let userPrompt = '';
    if (action === 'study_plan') {
      userPrompt =
        'Create a realistic 3-step study action plan for the next 3 days based on the student metrics above. Keep each step under 25 words and focus on neglected/weak subjects without recommending unhealthy cramming.';
    } else if (action === 'diagnose') {
      userPrompt =
        'Diagnose the student’s current study balance in 3 short bullet points: 1 strength, 1 risk/gap, and 1 immediate 45-minute next session recommendation.';
    } else {
      userPrompt = `Student question: "${String(question).slice(0, 500)}"\nAnswer concisely in 3-5 sentences tailored to their subjects and study progress.`;
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: `${systemContext}\n\n${userPrompt}` }],
          },
        ],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 450,
        },
      }),
    });

    if (!response.ok) {
      return res.status(200).json({
        source: 'fallback',
        reason: `Gemini API returned ${response.status}`,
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

    return res.status(200).json({
      source: 'gemini',
      reply,
    });
  } catch {
    return res.status(200).json({
      source: 'fallback',
      reason: 'Network or parsing error',
    });
  }
}
