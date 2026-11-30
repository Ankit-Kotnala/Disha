import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadLibrary } from '../scripts/library-data.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const requested = ['python', 'java', 'cpp', 'aws', 'system-design', 'oop', 'computer-networks', 'operating-systems'];

test('each requested subject has an actionable curriculum, original reading, a PDF, and references', async () => {
  const library = await loadLibrary();
  for (const id of requested) {
    assert.ok(library.curriculum.find(course => course.id === id), id);
    const chapters = library.drafts.filter(chapter => chapter.courseId === id);
    assert.ok(chapters.length >= 2, id + ' needs starter reading');
    for (const chapter of chapters) {
      const words = chapter.sections.flatMap(section => section.paragraphs).join(' ').split(/\s+/).length;
      assert.ok(words >= 300, chapter.id + ' is too thin for a chapter');
    }
    assert.ok(library.guides.some(guide => guide.courseId === id), id + ' needs a guide');
    assert.ok(library.resources.filter(resource => resource.courseIds.includes(id)).length >= 3, id + ' needs references');
  }
});

test('database import defaults to a credential-free dry run', () => {
  const env = { ...process.env };
  delete env.MONGODB_URI;
  const summary = JSON.parse(execFileSync(process.execPath, ['server/scripts/import-library.mjs'], { cwd: root, env, encoding: 'utf8' }));
  assert.equal(summary.mode, 'dry-run');
  assert.ok(summary.collections.every(name => name.startsWith('learning_')));
  assert.ok(summary.counts.lessonPlans >= 200);
});

test('invalid database settings fail without printing credentials', () => {
  const marker = 'private-test-credential';
  const result = spawnSync(process.execPath, ['server/scripts/import-library.mjs', '--apply'], { cwd: root, env: { ...process.env, MONGODB_URI: 'invalid://' + marker }, encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.ok(!String(result.stdout + result.stderr).includes(marker));
  assert.equal(JSON.parse(result.stderr).status, 'failed');
});
