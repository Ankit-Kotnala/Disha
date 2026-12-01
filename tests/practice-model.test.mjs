import test from 'node:test';
import assert from 'node:assert/strict';
import { practiceQueue, practiceScore, restoreAnswers } from '../src/utils/practice-model.ts';

const question = (id, courseId, difficulty, answerId = 'b') => ({
  id, courseId, difficulty, topic: 'Example concept', prompt: 'Choose the correct explanation.',
  options: ['a', 'b', 'c', 'd'].map(id => ({ id, text: 'Option ' + id })),
  answerId, explanation: 'An explanation of the answer.', references: [], status: 'reviewed-draft',
});
const questions = [
  question('python-names', 'python', 'Beginner'),
  question('python-iteration', 'python', 'Intermediate', 'c'),
  question('java-references', 'java', 'Beginner', 'a'),
  question('java-contracts', 'java', 'Advanced', 'd'),
  question('python-functions', 'python', 'Beginner', 'd'),
];
const answers = restoreAnswers({
  'python-names': { optionId: 'b' },
  'python-iteration': { optionId: 'a' },
  'java-references': { optionId: 'd' },
}, questions);
const all = { courseId: 'all', difficulty: 'all', mode: 'all' };
const ids = queue => queue.map(question => question.id);

test('restoring practice answers recomputes correctness from the current answer key', () => {
  const restored = restoreAnswers({
    'python-names': { optionId: 'b', correct: false },
    'python-iteration': { optionId: 'a', correct: true },
  }, questions);
  assert.deepEqual(restored, {
    'python-names': { optionId: 'b', correct: true },
    'python-iteration': { optionId: 'a', correct: false },
  });

  const revised = questions.map(q => q.id === 'python-names' ? { ...q, answerId: 'a' } : q);
  assert.deepEqual(restoreAnswers(restored, revised)['python-names'], { optionId: 'b', correct: false });
});

test('restoring practice answers drops invalid choices and questions removed from the bank', () => {
  const restored = restoreAnswers({
    'python-names': { optionId: 'not-an-option', correct: true },
    'python-iteration': { optionId: 1 },
    'java-references': null,
    'java-contracts': 'd',
    'deleted-question': { optionId: 'b', correct: true },
    'python-functions': { optionId: 'd', correct: true },
  }, questions);
  assert.deepEqual(restored, { 'python-functions': { optionId: 'd', correct: true } });
  for (const invalid of [null, undefined, [], 'broken storage', 23, false]) {
    assert.deepEqual(restoreAnswers(invalid, questions), {});
  }
});

test('all-mode practice combines course and difficulty filters without hiding answered questions', () => {
  assert.deepEqual(ids(practiceQueue(questions, all, answers)), ids(questions));
  assert.deepEqual(ids(practiceQueue(questions, { ...all, courseId: 'python' }, answers)), ['python-names', 'python-iteration', 'python-functions']);
  assert.deepEqual(ids(practiceQueue(questions, { ...all, difficulty: 'Beginner' }, answers)), ['python-names', 'java-references', 'python-functions']);
  assert.deepEqual(ids(practiceQueue(questions, { ...all, courseId: 'java', difficulty: 'Advanced' }, answers)), ['java-contracts']);
  assert.deepEqual(practiceQueue(questions, { ...all, courseId: 'python', difficulty: 'Advanced' }, answers), []);
});

test('missed mode returns only incorrect answers within the chosen course and difficulty', () => {
  const missed = { ...all, mode: 'missed' };
  assert.deepEqual(ids(practiceQueue(questions, missed, answers)), ['python-iteration', 'java-references']);
  assert.deepEqual(ids(practiceQueue(questions, { ...missed, courseId: 'python' }, answers)), ['python-iteration']);
  assert.deepEqual(ids(practiceQueue(questions, { ...missed, difficulty: 'Beginner' }, answers)), ['java-references']);
  assert.deepEqual(practiceQueue(questions, { ...missed, courseId: 'java', difficulty: 'Advanced' }, answers), []);
  assert.deepEqual(practiceQueue(questions, missed, {}), []);
});

test('unanswered mode excludes both correct and incorrect answers and respects combined filters', () => {
  const unanswered = { ...all, mode: 'unanswered' };
  assert.deepEqual(ids(practiceQueue(questions, unanswered, answers)), ['java-contracts', 'python-functions']);
  assert.deepEqual(ids(practiceQueue(questions, { ...unanswered, courseId: 'python' }, answers)), ['python-functions']);
  assert.deepEqual(ids(practiceQueue(questions, { ...unanswered, difficulty: 'Advanced' }, answers)), ['java-contracts']);
  assert.deepEqual(practiceQueue(questions, { ...unanswered, courseId: 'java', difficulty: 'Beginner' }, answers), []);
});

test('practice scores distinguish unanswered from missed and count only the supplied question set', () => {
  const withUnknown = { ...answers, 'deleted-question': { optionId: 'a', correct: true } };
  assert.deepEqual(practiceScore(questions, withUnknown), { total: 5, answered: 3, correct: 1, missed: 2 });
  const python = practiceQueue(questions, { ...all, courseId: 'python' }, answers);
  assert.deepEqual(practiceScore(python, withUnknown), { total: 3, answered: 2, correct: 1, missed: 1 });
  assert.deepEqual(practiceScore(questions, {}), { total: 5, answered: 0, correct: 0, missed: 0 });
  assert.deepEqual(practiceScore([], withUnknown), { total: 0, answered: 0, correct: 0, missed: 0 });
});
