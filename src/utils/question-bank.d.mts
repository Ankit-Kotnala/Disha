export type QuestionPack = {
  courseId: string;
  reference: { label: string; url: string };
  questions: [string, 'Beginner' | 'Intermediate' | 'Advanced', string, string, string[], string][];
};

export function expandQuestionPacks(packs: QuestionPack[]): import('./practice-model.js').PracticeQuestion[];
