import { readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { expandQuestionPacks } from '../src/utils/question-bank.mjs';

export const libraryRoot = new URL('../', import.meta.url);
const sources = {
  curriculum: ['curriculum.json', 'courses'],
  drafts: ['lesson-drafts.json', 'lessons'],
  resources: ['resources.json', 'resources'],
  guides: ['study-guides.json', 'guides'],
  questions: ['questions.json', 'questions'],
};
const identifier = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const validId = value => typeof value === 'string' && identifier.test(value);
const ensure = (condition, message) => { if (!condition) throw new Error(message); };
const url = value => { try { return new URL(value).protocol === 'https:'; } catch { return false; } };

export async function loadLibrary() {
  const library = {};
  const files = {};
  for (const [key, [name, arrayKey]] of Object.entries(sources)) {
    const raw = await readFile(new URL('content-library/' + name, libraryRoot), 'utf8');
    const parsed = JSON.parse(raw);
    const records = Array.isArray(parsed) ? parsed : parsed[arrayKey];
    ensure(Array.isArray(records) && records.length > 0, name + ' must contain ' + arrayKey);
    const ids = new Set();
    for (const record of records) {
      ensure(validId(record.id) && !ids.has(record.id), name + ': invalid or duplicate id ' + record.id);
      const label = key === 'questions' ? record.prompt : record.title;
      ensure(typeof label === 'string' && label.trim(), name + ': missing title or prompt');
      ids.add(record.id);
    }
    library[key] = records;
    files[key] = { path: 'content-library/' + name, sha256: createHash('sha256').update(raw).digest('hex') };
  }
  const expansionPath = 'content-library/question-expansions.json';
  const expansionRaw = await readFile(new URL(expansionPath, libraryRoot), 'utf8');
  const expansionData = JSON.parse(expansionRaw);
  ensure(expansionData.schemaVersion === 1 && expansionData.editorialNote && Array.isArray(expansionData.questionPacks), 'question-expansions.json must contain versioned questionPacks');
  const courseIds = new Set(library.curriculum.map(course => course.id));
  for (const pack of expansionData.questionPacks) {
    ensure(courseIds.has(pack.courseId), 'question pack has invalid course ' + pack.courseId);
    ensure(pack.reference?.label && url(pack.reference.url) && Array.isArray(pack.questions), pack.courseId + ': invalid question pack reference or question list');
    for (const [index, question] of pack.questions.entries()) {
      ensure(Array.isArray(question) && question.length === 6, pack.courseId + ': malformed question ' + (index + 1));
      const [topic, difficulty, prompt, answer, distractors, explanation] = question;
      ensure(topic?.trim() && prompt?.trim() && answer?.trim() && explanation?.trim(), pack.courseId + ': incomplete question ' + (index + 1));
      ensure(['Beginner', 'Intermediate', 'Advanced'].includes(difficulty), pack.courseId + ': invalid difficulty on question ' + (index + 1));
      ensure(Array.isArray(distractors) && distractors.length === 3 && distractors.every(item => typeof item === 'string' && item.trim()) && new Set([answer, ...distractors]).size === 4, pack.courseId + ': question needs four distinct answer choices ' + (index + 1));
    }
  }
  const expandedQuestions = expandQuestionPacks(expansionData.questionPacks);
  library.questions = [...library.questions, ...expandedQuestions];
  files.questionExpansions = { path: expansionPath, sha256: createHash('sha256').update(expansionRaw).digest('hex') };
  files.questions = {
    path: files.questions.path + ' + ' + files.questionExpansions.path,
    sha256: createHash('sha256').update(files.questions.sha256 + files.questionExpansions.sha256).digest('hex'),
  };
  const plans = [];
  for (const course of library.curriculum) {
    ensure(course.modules?.length && course.prerequisites && course.outcomes?.length, course.id + ': incomplete curriculum');
    const planIds = new Set();
    const moduleIds = new Set();
    for (const module of course.modules) {
      ensure(validId(module.id) && !moduleIds.has(module.id) && module.lessons?.length, course.id + ': invalid or duplicate module');
      moduleIds.add(module.id);
      for (const lesson of module.lessons) {
        ensure(validId(lesson.id) && !planIds.has(lesson.id), course.id + ': duplicate or invalid lesson plan');
        ensure(lesson.status === 'planned' && lesson.title && lesson.objectives?.length && lesson.practice, lesson.id + ': incomplete plan');
        ensure(lesson.referenceUrls?.length && lesson.referenceUrls.every(url), lesson.id + ': missing valid references');
        planIds.add(lesson.id);
        plans.push({ ...lesson, courseId: course.id, moduleId: module.id, id: course.id + ':' + lesson.id });
      }
    }
  }
  for (const draft of library.drafts) {
    ensure(courseIds.has(draft.courseId) && draft.status === 'draft', draft.id + ': invalid draft course/status');
    ensure(plans.some(plan => plan.courseId === draft.courseId && plan.id === draft.courseId + ':' + draft.id), draft.id + ': draft needs a matching curriculum topic');
    ensure(draft.sections?.length >= 2 && draft.sections.every(section => section.heading && section.paragraphs?.length), draft.id + ': incomplete sections');
    ensure(draft.exercise?.prompt && draft.exercise?.solution, draft.id + ': missing exercise');
    ensure(draft.references?.length && draft.references.every(reference => url(reference.url)), draft.id + ': missing references');
  }
  for (const resource of library.resources) {
    ensure(url(resource.url) && resource.courseIds?.length && resource.courseIds.every(id => courseIds.has(id)), resource.id + ': invalid resource');
    ensure(resource.rightsNote && resource.redistribution, resource.id + ': missing rights information');
  }
  const questionIds = new Set();
  for (const question of library.questions) {
    ensure(validId(question.id) && !questionIds.has(question.id), 'questions: invalid or duplicate id ' + question.id);
    questionIds.add(question.id);
    ensure(courseIds.has(question.courseId), question.id + ': invalid question course');
    ensure(typeof question.topic === 'string' && question.topic.trim(), question.id + ': missing topic');
    ensure(['Beginner', 'Intermediate', 'Advanced'].includes(question.difficulty), question.id + ': invalid difficulty');
    ensure(question.options?.length === 4 && new Set(question.options.map(option => option.id)).size === 4 && new Set(question.options.map(option => option.text)).size === 4, question.id + ': needs four distinct options');
    ensure(question.options.every(option => validId(option.id) && typeof option.text === 'string' && option.text.trim()), question.id + ': invalid option');
    ensure(question.options.some(option => option.id === question.answerId) && question.explanation?.trim(), question.id + ': invalid answer or missing explanation');
    ensure(question.references?.length && question.references.every(reference => reference.label && url(reference.url)) && question.status === 'reviewed-draft', question.id + ': missing provenance/status');
  }
  for (const guide of library.guides) {
    ensure(courseIds.has(guide.courseId) && /^\/study-guides\/[a-z0-9-]+\.pdf$/.test(guide.href), guide.id + ': invalid PDF path');
    await access(new URL('public' + guide.href, libraryRoot));
    const bytes = await readFile(new URL('public' + guide.href, libraryRoot));
    ensure(bytes.subarray(0, 5).toString() === '%PDF-', guide.id + ': invalid PDF');
  }
  return { ...library, plans, files, counts: { courses: library.curriculum.length, lessonPlans: plans.length, starterDrafts: library.drafts.length, resources: library.resources.length, studyGuides: library.guides.length, questions: library.questions.length, addedQuestions: expandedQuestions.length } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { console.log(JSON.stringify((await loadLibrary()).counts, null, 2)); }
  catch (error) { console.error('Library validation failed:', error.message); process.exitCode = 1; }
}
