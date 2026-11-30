import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { guideIds, guideRoot, loadBooks, bookMetrics, validateBook, escapeHtml } from '../scripts/study-guide-lib.mjs';
import { renderBook } from '../scripts/study-guide-render.mjs';

let sources;
const books = () => sources ??= loadBooks();
const expectedSubjects = ['python', 'java', 'cpp', 'aws', 'system-design', 'oop', 'computer-networks', 'operating-systems'];
const identifiers = html => [...html.matchAll(/<[a-z][^>]*\bid="([^"]+)"/gi)].map(match => match[1]);
const fragments = html => [...html.matchAll(/\bhref="#([^"]+)"/g)].map(match => match[1]);

test('all eight study books contain substantive teaching, diagrams, practice, and review material', async () => {
  assert.deepEqual(guideIds, expectedSubjects);
  const loaded = await books();
  assert.deepEqual(loaded.map(item => item.book.courseId), expectedSubjects);
  for (const { book, metrics } of loaded) {
    assert.deepEqual(bookMetrics(book), metrics, book.courseId);
    assert.ok(metrics.chapters >= 13, book.courseId + ': substantial chapter sequence');
    assert.ok(metrics.words >= 6500, book.courseId + ': prose excludes code and metadata');
    assert.ok(metrics.diagrams >= 6, book.courseId + ': original diagrams');
    assert.ok(metrics.workedExamples >= 12, book.courseId + ': worked examples');
    assert.ok(metrics.exercises >= 20, book.courseId + ': explained exercises');
    assert.ok(metrics.assessmentQuestions >= 12, book.courseId + ': retrieval checks');
    assert.ok(metrics.glossaryTerms >= 25, book.courseId + ': explain terminology');
    assert.ok(metrics.references >= 12, book.courseId + ': reading library');
    assert.ok(book.references.some(reference => reference.kind === 'video-course'), book.courseId + ': optional video resource');
  }
});

test('chapter sources, assessment answers, and glossary links resolve within their book', async () => {
  for (const { book } of await books()) {
    const chapterIds = new Set(book.chapters.map(chapter => chapter.id));
    const referenceIds = new Set(book.references.map(reference => reference.id));
    assert.equal(chapterIds.size, book.chapters.length, book.courseId);
    assert.equal(referenceIds.size, book.references.length, book.courseId);
    for (const reference of book.references) {
      assert.equal(new URL(reference.url).protocol, 'https:', reference.id);
      assert.ok(reference.provider.trim() && reference.why.trim(), reference.id);
    }
    for (const chapter of book.chapters) {
      for (const section of chapter.sections) {
        assert.ok(section.referenceIds.length, chapter.id);
        assert.ok(section.referenceIds.every(id => referenceIds.has(id)), chapter.id + ': unknown source');
      }
      for (const exercise of chapter.exercises) assert.ok(exercise.hint.trim() && exercise.solution.trim(), exercise.id);
    }
    assert.equal(new Set(book.assessment.map(question => question.id)).size, book.assessment.length, book.courseId);
    for (const question of book.assessment) {
      assert.ok(chapterIds.has(question.chapterId), question.id);
      assert.equal(new Set(question.options).size, 4, question.id);
      assert.ok(Number.isInteger(question.answerIndex) && question.answerIndex >= 0 && question.answerIndex < 4, question.id);
      assert.ok(question.explanation.trim(), question.id);
    }
    assert.ok(book.glossary.every(item => chapterIds.has(item.chapterId)), book.courseId);
  }
});

test('rendered books have unique destinations, complete internal links, and correct platform routes', async () => {
  const css = await readFile(new URL('study-guides/print.css', guideRoot), 'utf8');
  for (const { book, metrics } of await books()) {
    const html = renderBook(book, metrics, css);
    const ids = identifiers(html);
    const destinations = new Set(ids);
    assert.equal(destinations.size, ids.length, book.courseId + ': duplicate HTML or SVG ID');
    for (const fragment of fragments(html)) assert.ok(destinations.has(fragment), book.courseId + ': missing #' + fragment);
    assert.equal((html.match(/class="guide-diagram"/g) ?? []).length, metrics.diagrams, book.courseId);
    assert.equal((html.match(/<svg\b/g) ?? []).length, metrics.diagrams, book.courseId);
    for (const chapter of book.chapters) assert.ok(destinations.has(chapter.id), chapter.id);
    assert.ok(html.includes('https://ankit-kotnala.github.io/OpenLearning/courses/' + book.courseId + '/'), book.courseId);
    assert.ok(html.includes('https://ankit-kotnala.github.io/OpenLearning/practice/?course=' + book.courseId), book.courseId);
    assert.ok(html.includes('href="' + book.courseId + '-study-guide.pdf"'), book.courseId);
    assert.ok(destinations.has('solution-manual') && destinations.has('assessment-answers') && destinations.has('references'), book.courseId);
  }
});

test('rendering treats instructional text and code as text rather than executable markup', () => {
  const hostile = '</title><script>alert("book")</script><img src=x onerror="bad()"> & <value>';
  const fixture = {
    courseId: 'python', subject: hostile, title: hostile, subtitle: hostile, description: hostile,
    audience: hostile, edition: 'test', scopeNotes: [hostile], prerequisites: [hostile], outcomes: [hostile],
    chapters: [{ id: 'safe-chapter', title: hostile, summary: hostile, objectives: [hostile], recap: [hostile],
      sections: [{ heading: hostile, referenceIds: ['safe-reference'], blocks: [
        { type: 'paragraph', text: hostile },
        { type: 'code', language: hostile, caption: hostile, source: hostile, output: hostile },
        { type: 'diagram', layout: 'flow', title: hostile, alt: hostile, nodes: [{ label: hostile, detail: hostile }, { label: 'Next', detail: hostile }] },
      ] }], exercises: [{ id: 'safe-task', prompt: hostile, hint: hostile, solution: hostile }],
    }],
    assessment: [{ id: 'safe-question', chapterId: 'safe-chapter', question: hostile, options: [hostile, 'B', 'C', 'D'], answerIndex: 0, explanation: hostile }],
    glossary: [{ term: hostile, definition: hostile, chapterId: 'safe-chapter' }],
    references: [{ id: 'safe-reference', title: hostile, url: 'https://example.test/?q=" onmouseover="bad()&key=<value>', provider: hostile, why: hostile, kind: 'docs' }],
  };
  const html = renderBook(fixture, { chapters: 1, diagrams: 1, exercises: 1 }, '');
  assert.ok(html.includes(escapeHtml(hostile)));
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('<img '));
  assert.ok(!html.includes(' onmouseover="'));
  assert.ok(!html.includes(' onerror="'));
  const ids = identifiers(html);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(fragments(html).every(fragment => ids.includes(fragment)));
});

test('source validation rejects unsafe sources and broken assessment relationships', async () => {
  const original = (await books())[0].book;
  const unsafe = structuredClone(original);
  unsafe.references[0].url = 'javascript:alert(1)';
  assert.throws(() => validateBook(unsafe), /invalid reference/);
  const invalidAnswer = structuredClone(original);
  invalidAnswer.assessment[0].answerIndex = 4;
  assert.throws(() => validateBook(invalidAnswer), /invalid assessment/);
  const missingChapter = structuredClone(original);
  missingChapter.assessment[0].chapterId = 'missing-chapter';
  assert.throws(() => validateBook(missingChapter), /invalid assessment/);
  const duplicateQuestion = structuredClone(original);
  duplicateQuestion.assessment[1].id = duplicateQuestion.assessment[0].id;
  assert.throws(() => validateBook(duplicateQuestion), /invalid assessment/);
  await assert.rejects(loadBooks(['unknown-guide']), /Unknown guide/);
});
