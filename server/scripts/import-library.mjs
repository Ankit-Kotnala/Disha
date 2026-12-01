import { MongoClient } from 'mongodb';
import { createHash } from 'node:crypto';
import { loadLibrary } from '../../scripts/library-data.mjs';
import { loadBooks } from '../../scripts/study-guide-lib.mjs';

const library = await loadLibrary();
const books = await loadBooks();
library.files.studyBooks = { path: 'study-guides/books', sha256: createHash('sha256').update(JSON.stringify(books.map(({book,sourceSha256})=>({courseId:book.courseId,sourceSha256})))).digest('hex') };
library.counts.studyBooks = books.length;
const collections = [
  ['learning_courses', library.curriculum, library.files.curriculum],
  ['learning_lesson_plans', library.plans, library.files.curriculum],
  ['learning_lesson_drafts', library.drafts, library.files.drafts],
  ['learning_resources', library.resources, library.files.resources],
  ['learning_study_guides', library.guides, library.files.guides],
  ['learning_questions', library.questions, library.files.questions],
  ['learning_study_books', books.map(({book,sourceSha256})=>({id:book.courseId+'-study-book',...book,sourceSha256})), library.files.studyBooks],
];
if (!process.argv.includes('--apply')) {
  console.log(JSON.stringify({ mode: 'dry-run', database: 'openlearning', counts: library.counts, collections: collections.map(([name]) => name) }, null, 2));
  process.exit(0);
}
if (!process.env.MONGODB_URI) {
  console.error('Import requires MONGODB_URI in the private server environment.');
  process.exit(1);
}
let client;
try {
  client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000, connectTimeoutMS: 10000, maxPoolSize: 2 });
  await client.connect();
  const db = client.db('openlearning');
  const importedAt = new Date();
  const importId = createHash('sha256').update(JSON.stringify(library.files)).digest('hex');
  const verified = {};
  for (const [name, records, source] of collections) {
    const collection = db.collection(name);
    await collection.bulkWrite(records.map(({ id, ...record }) => ({ updateOne: {
      filter: { _id: id },
      update: { $set: { id, content: { id, ...record }, ...(record.courseId ? { courseId: record.courseId } : {}), ...(record.courseIds ? { courseIds: record.courseIds } : {}), provenance: { ...source, importId }, updatedAt: importedAt }, $setOnInsert: { createdAt: importedAt } },
      upsert: true,
    } })), { ordered: true });
    if (name === 'learning_resources') await collection.createIndex({ courseIds: 1 });
    if (['learning_lesson_plans', 'learning_lesson_drafts', 'learning_study_guides', 'learning_questions', 'learning_study_books'].includes(name)) await collection.createIndex({ courseId: 1 });
    const saved = await collection.find({ _id: { $in: records.map(record => record.id) } }, { projection: { content: 1 } }).toArray();
    const expected = new Map(records.map(record => [record.id, JSON.stringify(record)]));
    if (saved.length !== records.length || saved.some(record => JSON.stringify(record.content) !== expected.get(record._id))) throw new Error('ImportVerificationError');
    verified[name] = saved.length;
  }
  await db.collection('learning_imports').updateOne({ _id: importId }, { $set: { importedAt, files: library.files, counts: verified }, $setOnInsert: { createdAt: importedAt } }, { upsert: true });
  console.log(JSON.stringify({ status: 'verified', database: 'openlearning', importedAt: importedAt.toISOString(), collections: verified, importId }, null, 2));
} catch (error) {
  // Driver messages can contain connection details; report only a safe error type.
  console.error(JSON.stringify({ status: 'failed', error: error.name, code: typeof error.code === 'number' ? error.code : undefined }));
  process.exitCode = 1;
} finally { await client?.close().catch(() => {}); }
