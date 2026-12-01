import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { guideIds, guideRoot, loadBooks } from './study-guide-lib.mjs';
import { renderBook } from './study-guide-render.mjs';

const ensure = (condition, message) => { if (!condition) throw new Error(message); };
const hash = value => createHash('sha256').update(value).digest('hex');

try {
  const [sources, catalogText, css, renderer] = await Promise.all([
    loadBooks(),
    readFile(new URL('content-library/study-guides.json', guideRoot), 'utf8'),
    readFile(new URL('study-guides/print.css', guideRoot), 'utf8'),
    readFile(new URL('scripts/study-guide-render.mjs', guideRoot), 'utf8'),
  ]);
  const catalog = JSON.parse(catalogText);
  ensure(catalog.schemaVersion === 2 && Array.isArray(catalog.guides), 'Expected the version 2 study-guide catalog.');
  ensure(catalog.guides.length === guideIds.length && new Set(catalog.guides.map(guide => guide.courseId)).size === guideIds.length, 'Catalog must contain exactly one entry per study book.');
  const renderingSha256 = hash(css + renderer);
  const verified = [];
  for (const { book, metrics, sourceSha256 } of sources) {
    const id = book.courseId;
    const entry = catalog.guides.find(guide => guide.courseId === id);
    ensure(entry, id + ': missing catalog entry');
    ensure(entry.id === id + '-study-guide' && entry.sourcePath === 'study-guides/books/' + id + '.json', id + ': incorrect source identity');
    ensure(entry.href === '/study-guides/' + id + '-study-guide.pdf' && entry.htmlHref === '/study-guides/' + id + '.html', id + ': incorrect public paths');
    for (const key of ['title', 'description', 'edition', 'reviewedAt']) ensure(entry[key] === book[key], id + ': stale catalog ' + key);
    ensure(entry.license === 'CC-BY-SA-4.0' && entry.codeLicense === 'MIT', id + ': missing original-material license');
    ensure(entry.sourceSha256 === sourceSha256, id + ': source changed; regenerate the guide');
    ensure(entry.renderingSha256 === renderingSha256, id + ': renderer or stylesheet changed; regenerate the guide');
    for (const [key, value] of Object.entries(metrics)) ensure(entry[key] === value, id + ': stale catalog metric ' + key);
    const [pdf, sourceHtml, publicHtml] = await Promise.all([
      readFile(new URL('public/study-guides/' + id + '-study-guide.pdf', guideRoot)),
      readFile(new URL('study-guides/' + id + '.html', guideRoot), 'utf8'),
      readFile(new URL('public/study-guides/' + id + '.html', guideRoot), 'utf8'),
    ]);
    ensure(pdf.subarray(0, 5).toString() === '%PDF-', id + ': invalid PDF signature');
    ensure(pdf.length === entry.bytes && entry.pdfSha256 === hash(pdf), id + ': PDF bytes or hash differ from the catalog');
    const pdfText = pdf.toString('latin1');
    const pages = (pdfText.match(/\/Type\s*\/Page\b/g) ?? []).length;
    ensure(pages >= 20 && pages === entry.pages, id + ': unexpected PDF page count');
    const documentOutline = /\/Outlines\b/.test(pdfText);
    const taggedStructure = /\/StructTreeRoot\b/.test(pdfText);
    ensure(documentOutline, id + ': PDF is missing its document outline');
    ensure(taggedStructure, id + ': PDF is missing its tagged structure');
    ensure(sourceHtml === publicHtml, id + ': public HTML differs from the tracked reading edition');
    ensure(sourceHtml === renderBook(book, metrics, css), id + ': reading edition is stale; regenerate the guide');
    const ids = [...sourceHtml.matchAll(/<[a-z][^>]*\bid="([^"]+)"/gi)].map(match => match[1]);
    const destinations = new Set(ids);
    ensure(destinations.size === ids.length, id + ': duplicate HTML or SVG destination');
    for (const [, fragment] of sourceHtml.matchAll(/\bhref="#([^"]+)"/g)) ensure(destinations.has(fragment), id + ': missing internal destination #' + fragment);
    ensure((sourceHtml.match(/class="guide-diagram"/g) ?? []).length === metrics.diagrams, id + ': missing rendered diagrams');
    ensure((sourceHtml.match(/<article class="chapter"/g) ?? []).length === metrics.chapters, id + ': missing rendered chapters');
    ensure(sourceHtml.includes('https://ankit-kotnala.github.io/OpenLearning/courses/' + id + '/'), id + ': missing platform course link');
    ensure(sourceHtml.includes('https://ankit-kotnala.github.io/OpenLearning/practice/?course=' + id), id + ': missing platform practice link');
    verified.push({ courseId: id, pages, ...metrics, bytes: pdf.length, documentOutline, taggedStructure });
  }
  const totals = verified.reduce((sum, guide) => {
    for (const key of ['pages', 'words', 'chapters', 'diagrams', 'workedExamples', 'exercises', 'assessmentQuestions', 'glossaryTerms', 'references', 'bytes']) sum[key] = (sum[key] ?? 0) + guide[key];
    return sum;
  }, {});
  console.log(JSON.stringify({ status: 'verified', guides: verified, totals }, null, 2));
} catch (error) {
  console.error('Study-guide verification failed: ' + error.message);
  process.exitCode = 1;
}
