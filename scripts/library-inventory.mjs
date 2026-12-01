import { writeFile } from 'node:fs/promises';
import { loadLibrary, libraryRoot } from './library-data.mjs';

const library = await loadLibrary();
const lines = [
  '# Learning library inventory', '',
  'Generated from the source registry. Plans describe future lessons; community drafts are readable original material awaiting review. Practice questions are original reviewed drafts with explanations and source links. Existing guided lessons remain separate from this inventory.', '',
  'Reference counts per subject include shared resources. The totals row counts distinct registry resources and guide files.', '',
  '| Subject | Modules | Planned topics | Starter chapters | MCQs | References | Study guide |',
  '| --- | ---: | ---: | ---: | ---: | ---: | --- |',
];
for (const course of library.curriculum) {
  const guides = library.guides.filter(guide => guide.courseId === course.id);
  lines.push('| ' + [course.title, course.modules.length, library.plans.filter(plan => plan.courseId === course.id).length, library.drafts.filter(chapter => chapter.courseId === course.id).length, library.questions.filter(question => question.courseId === course.id).length, library.resources.filter(resource => resource.courseIds.includes(course.id)).length, guides.map(guide => '[PDF · ' + guide.pages + ' pages](../../public' + guide.href + ')').join(', ') || 'Planned'].join(' | ') + ' |');
}
lines.push('| ' + ['**Total · ' + library.curriculum.length + ' subjects**', library.curriculum.reduce((count, course) => count + course.modules.length, 0), library.plans.length, library.drafts.length, library.questions.length, library.resources.length + ' unique', library.guides.length + ' PDFs'].join(' | ') + ' |');
lines.push('', '## Subject sequences', '');
for (const course of library.curriculum) {
  lines.push('### ' + course.title, '', course.description, '', '**Helpful background:** ' + (course.prerequisites.join('; ') || 'None specified.') + '.', '', ...course.modules.map((module, index) => String(index + 1) + '. ' + module.title), '');
}
lines.push('## Book shelf', '', 'These links open the official author or publisher edition. Rights notes are recorded for each resource; this inventory does not claim that external books can be relicensed.', '');
for (const resource of library.resources.filter(resource => resource.kind === 'book')) lines.push('- [' + resource.title + '](' + resource.url + ') — ' + resource.rightsNote);
lines.push('', '## Maintain the collection', '', 'Run `npm run library:check` to validate content and files, and `npm run library:inventory` to regenerate this report. See [the publishing plan](content-program.md) for the review process and [the import receipt](library-import-receipt.json) for the verified MongoDB snapshot.', '');
await writeFile(new URL('docs/research/library-inventory.md', libraryRoot), lines.join('\n'));
console.log('Wrote docs/research/library-inventory.md');
