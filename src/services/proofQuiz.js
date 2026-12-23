/**
 * Proof-of-Study Quiz Service:
 * Generates a 3-question active-recall micro-quiz to verify a completed sprint.
 * Works with live Gemini AI via /api/study-ai and falls back to structured active-recall checks offline.
 */

export function buildOfflineProofQuiz({ subject = 'General', topic = '' }) {
  const cleanTopic = (topic || subject || 'this topic').trim();
  const cleanSubject = (subject || 'General').trim();

  return [
    {
      question: `Active Recall Check 1 (${cleanSubject}): Without looking at notes, can you write down the core formula/definition for "${cleanTopic}"?`,
      options: [
        'Yes — recalled it accurately on the first try',
        'Mostly — remembered the idea, missed 1 small detail',
        'Needed to peek at my notes to remember it',
        'Still blank — need to revise this again tomorrow',
      ],
      answerIndex: 0,
      explanation: `Core recall of "${cleanTopic}" is the fastest predictor of exam retention.`,
    },
    {
      question: `Active Recall Check 2: Which study action proves mastery of "${cleanTopic}" best?`,
      options: [
        'Highlighting the textbook page twice',
        'Solving 2–3 unseen problems without looking at the solution',
        'Re-reading class notes passively',
        'Watching a 2x speed summary video',
      ],
      answerIndex: 1,
      explanation: 'Testing yourself on unseen problems builds retrieval strength; passive re-reading creates an illusion of mastery.',
    },
    {
      question: `Active Recall Check 3 (${cleanSubject}): Could you explain "${cleanTopic}" in 30 seconds to a classmate?`,
      options: [
        'Yes — I can explain why it works step by step',
        'I know the steps, not why they work',
        'Only if I read from my notebook',
        'Not yet — I still have doubts on this topic',
      ],
      answerIndex: 0,
      explanation: 'If you cannot explain a concept simply (Feynman technique), turn the gap into a flashcard.',
    },
  ];
}

export async function generateProofQuiz({ subject, topic, academicTrack }) {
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
          mode: 'proof_quiz',
          subject,
          topic,
          academicTrack,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.source === 'gemini' && Array.isArray(data.questions) && data.questions.length > 0) {
          return { source: 'gemini', questions: data.questions };
        }
      }
    } catch {
      // Offline -> fall through to structured self-verification
    }
  }

  return {
    source: 'offline-recall',
    questions: buildOfflineProofQuiz({ subject, topic }),
  };
}
