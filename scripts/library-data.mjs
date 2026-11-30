import { readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

export const libraryRoot = new URL('../', import.meta.url);
const sources = {
  curriculum: ['curriculum.json', 'courses'],
  drafts: ['lesson-drafts.json', 'lessons'],
  resources: ['resources.json', 'resources'],
  guides: ['study-guides.json', 'guides'],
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
      ensure(typeof record.title === 'string' && record.title.trim(), name + ': missing title');
      ids.add(record.id);
    }
    library[key] = records;
    files[key] = { path: 'content-library/' + name, sha256: createHash('sha256').update(raw).digest('hex') };
  }
  const courseIds = new Set(library.curriculum.map(course => course.id));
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
    ensure(draft.sections?.length >= 2 && draft.sections.every(section => section.heading && section.paragraphs?.length), draft.id + ': incomplete sections');
    ensure(draft.exercise?.prompt && draft.exercise?.solution, draft.id + ': missing exercise');
    ensure(draft.references?.length && draft.references.every(reference => url(reference.url)), draft.id + ': missing references');
  }
  for (const resource of library.resources) {
    ensure(url(resource.url) && resource.courseIds?.length && resource.courseIds.every(id => courseIds.has(id)), resource.id + ': invalid resource');
    ensure(resource.rightsNote && resource.redistribution, resource.id + ': missing rights information');
  }
  for (const guide of library.guides) {
    ensure(courseIds.has(guide.courseId) && /^\/study-guides\/[a-z0-9-]+\.pdf$/.test(guide.href), guide.id + ': invalid PDF path');
    await access(new URL('public' + guide.href, libraryRoot));
    const bytes = await readFile(new URL('public' + guide.href, libraryRoot));
    ensure(bytes.subarray(0, 5).toString() === '%PDF-', guide.id + ': invalid PDF');
  }
  return { ...library, plans, files, counts: { courses: library.curriculum.length, lessonPlans: plans.length, starterDrafts: library.drafts.length, resources: library.resources.length, studyGuides: library.guides.length } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { console.log(JSON.stringify((await loadLibrary()).counts, null, 2)); }
  catch (error) { console.error('Library validation failed:', error.message); process.exitCode = 1; }
}
