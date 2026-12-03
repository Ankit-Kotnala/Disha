import curriculumData from '../../content-library/curriculum.json';
import draftData from '../../content-library/lesson-drafts.json';
import resourceData from '../../content-library/resources.json';
import guideData from '../../content-library/study-guides.json';
import questionData from '../../content-library/questions.json';
import questionExpansionData from '../../content-library/question-expansions.json';
import { expandQuestionPacks, type QuestionPack } from '../utils/question-bank.mjs';
import type { PracticeQuestion } from '../utils/practice-model';

export type CurriculumLesson = { id: string; title: string; objectives: string[]; practice: string; referenceUrls: string[]; status: 'planned' };
export type CurriculumCourse = { id: string; title: string; category: string; level: string; description: string; prerequisites: string[]; outcomes: string[]; modules: { id: string; title: string; lessons: CurriculumLesson[] }[] };
export type StarterChapter = { id: string; courseId: string; title: string; summary: string; objectives: string[]; sections: { heading: string; paragraphs: string[]; code?: { language: string; source: string } }[]; exercise: { prompt: string; solution: string }; references: { label: string; url: string }[]; status: 'draft' };
export type LearningResource = { id: string; title: string; provider: string; url: string; courseIds: string[]; kind: string; rightsNote: string; redistribution: string; licenseUrl?: string };
export type StudyGuide = {
  id: string; courseId: string; title: string; description: string; href: string; pages: number; license: string;
  htmlHref?: string; sourcePath?: string; codeLicense?: string; edition?: string; reviewedAt?: string;
  chapters?: number; words?: number; diagrams?: number; workedExamples?: number; exercises?: number;
  assessmentQuestions?: number; glossaryTerms?: number; references?: number; bytes?: number;
};

const records = <T>(value: unknown, key: string): T[] => Array.isArray(value) ? value as T[] : (value as Record<string, T[]>)[key];
export const curriculumCourses = records<CurriculumCourse>(curriculumData, 'courses');
export const starterChapters = records<StarterChapter>(draftData, 'lessons');
export const learningResources = records<LearningResource>(resourceData, 'resources');
export const studyGuides = records<StudyGuide>(guideData, 'guides');
// JSON imports widen nested arrays, so restore the reviewed tuple contract here.
// scripts/library-data.mjs validates the source data before production builds.
const expandedQuestionPacks = questionExpansionData.questionPacks as unknown as QuestionPack[];
export const questionBank = [
  ...records<PracticeQuestion>(questionData, 'questions'),
  ...expandQuestionPacks(expandedQuestionPacks),
];
export const courseQuestions = (courseId: string) => questionBank.filter(question => question.courseId === courseId);
export const courseChapters = (courseId: string) => starterChapters.filter(chapter => chapter.courseId === courseId);
export const courseResources = (courseId: string) => learningResources.filter(resource => resource.courseIds.includes(courseId));
export const courseGuides = (courseId: string) => studyGuides.filter(guide => guide.courseId === courseId);
export const plannedLessonCount = (course: CurriculumCourse) => course.modules.reduce((total, module) => total + module.lessons.length, 0);
