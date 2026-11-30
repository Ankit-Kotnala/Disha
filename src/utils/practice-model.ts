export type PracticeQuestion = {
  id: string; courseId: string; topic: string; difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  prompt: string; options: { id: string; text: string }[]; answerId: string; explanation: string;
  references: { label: string; url: string }[]; status: string;
};
export type PracticeAnswers = Record<string, { optionId: string; correct: boolean }>;
export type PracticeFilters = { courseId: string; difficulty: string; mode: string };

export function restoreAnswers(raw: unknown, questions: PracticeQuestion[]): PracticeAnswers {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const restored: PracticeAnswers = {};
  for (const question of questions) {
    const candidate = (raw as Record<string, unknown>)[question.id];
    if (!candidate || typeof candidate !== 'object') continue;
    const optionId = (candidate as { optionId?: unknown }).optionId;
    if (typeof optionId !== 'string' || !question.options.some(option => option.id === optionId)) continue;
    restored[question.id] = { optionId, correct: optionId === question.answerId };
  }
  return restored;
}

export function practiceQueue(questions: PracticeQuestion[], filters: PracticeFilters, answers: PracticeAnswers): PracticeQuestion[] {
  return questions.filter(question => (filters.courseId === 'all' || question.courseId === filters.courseId)
    && (filters.difficulty === 'all' || question.difficulty === filters.difficulty)
    && (filters.mode !== 'missed' || answers[question.id]?.correct === false)
    && (filters.mode !== 'unanswered' || !answers[question.id]));
}

export function practiceScore(questions: PracticeQuestion[], answers: PracticeAnswers) {
  return questions.reduce((score, question) => {
    const answer = answers[question.id];
    if (answer) { score.answered++; if (answer.correct) score.correct++; else score.missed++; }
    return score;
  }, { total: questions.length, answered: 0, correct: 0, missed: 0 });
}

export const questionProgressId = (id: string) => 'mcq-' + id;
