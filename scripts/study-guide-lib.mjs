import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import manifest from '../study-guides/guides.json' with { type: 'json' };

export const guideRoot = new URL('../', import.meta.url);
export const guideIds = manifest.books.map(book=>book.courseId);
export const escapeHtml = (value='') => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const words = value => (String(value ?? '').match(/\S+/g) ?? []).length;
const ensure = (condition,message) => { if (!condition) throw new Error(message); };
const text = value => typeof value === 'string' && value.trim();
const https = value => { try { return new URL(value).protocol === 'https:'; } catch { return false; } };
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const validSlug = value => typeof value === 'string' && slug.test(value);
export function blockProse(block) {
  switch(block.type) {
    case 'paragraph': return block.text;
    case 'analogy': return [block.text,block.limit].join(' ');
    case 'list': return block.items.join(' ');
    case 'callout': return block.text;
    case 'example': return [...block.steps,block.result].join(' ');
    default: return '';
  }
}
export function bookMetrics(book) {
  const blocks=book.chapters.flatMap(chapter=>chapter.sections.flatMap(section=>section.blocks));
  const prose=book.chapters.map(chapter=>[...chapter.sections.flatMap(section=>section.blocks.map(blockProse)),...chapter.exercises.flatMap(exercise=>[exercise.prompt,exercise.hint,exercise.solution])].join(' ')).join(' ');
  return { chapters:book.chapters.length, words:words(prose), diagrams:blocks.filter(b=>b.type==='diagram').length, workedExamples:blocks.filter(b=>b.type==='code'||b.type==='example').length, exercises:book.chapters.reduce((n,c)=>n+c.exercises.length,0), assessmentQuestions:book.assessment.length, glossaryTerms:book.glossary.length, references:book.references.length };
}
export function validateBook(book) {
  const label=book.courseId ?? 'book';
  for(const key of ['courseId','subject','title','subtitle','description','audience','edition','reviewedAt'])ensure(text(book[key]),label+': missing '+key);
  ensure(guideIds.includes(book.courseId),label+': unexpected course ID');
  for(const key of ['prerequisites','outcomes','scopeNotes'])ensure(Array.isArray(book[key])&&book[key].length&&book[key].every(text),label+': missing '+key);
  ensure(Array.isArray(book.chapters)&&book.chapters.length>=13,label+': needs a substantial chapter sequence');
  const chapters=new Set(),references=new Set();
  ensure(Array.isArray(book.references),label+': missing references');
  for(const reference of book.references){ensure(validSlug(reference.id)&&!references.has(reference.id)&&https(reference.url)&&text(reference.title)&&text(reference.why)&&text(reference.provider),label+': invalid reference '+reference.id);references.add(reference.id);}
  for(const chapter of book.chapters){
    ensure(validSlug(chapter.id)&&!chapters.has(chapter.id)&&text(chapter.title)&&text(chapter.summary),label+': invalid chapter '+chapter.id);chapters.add(chapter.id);
    ensure(chapter.objectives?.length&&chapter.recap?.length&&chapter.sections?.length>=2,label+': incomplete chapter '+chapter.id);
    for(const section of chapter.sections){
      ensure(text(section.heading)&&section.blocks?.length&&section.referenceIds?.length&&section.referenceIds.every(id=>references.has(id)),label+'/'+chapter.id+': invalid section/references');
      for(const block of section.blocks){
        const name=label+'/'+chapter.id+'/'+block.type;
        if(block.type==='paragraph')ensure(text(block.text),name+': empty text');
        else if(block.type==='list')ensure(block.items?.length&&block.items.every(text),name+': empty list');
        else if(block.type==='analogy')ensure(text(block.title)&&text(block.text)&&text(block.limit),name+': incomplete analogy');
        else if(block.type==='code')ensure(text(block.source)&&text(block.language)&&text(block.caption),name+': incomplete code');
        else if(block.type==='callout')ensure(text(block.title)&&text(block.text)&&['note','pitfall','tip'].includes(block.tone),name+': incomplete callout');
        else if(block.type==='example')ensure(text(block.title)&&block.steps?.length&&block.steps.every(text)&&text(block.result),name+': incomplete example');
        else if(block.type==='table')ensure(block.headers?.length&&block.rows?.length&&block.rows.every(row=>row.length===block.headers.length&&row.every(text)),name+': malformed table');
        else if(block.type==='diagram'){
          ensure(text(block.title)&&text(block.alt),name+': missing accessible explanation');
          if(block.layout==='sequence')ensure(block.actors?.length>=2&&block.actors.length<=4&&block.messages?.length&&block.messages.every(m=>Number.isInteger(m.from)&&Number.isInteger(m.to)&&m.from>=0&&m.to>=0&&m.from<block.actors.length&&m.to<block.actors.length&&text(m.label)),name+': invalid sequence');
          else ensure(['flow','stack','comparison'].includes(block.layout)&&block.nodes?.length>=2&&block.nodes.length<=6&&block.nodes.every(n=>text(n.label)&&text(n.detail)),name+': invalid diagram');
        } else throw new Error(name+': unsupported block');
      }
    }
    ensure(chapter.exercises?.length>=1&&chapter.exercises.every(e=>validSlug(e.id)&&text(e.prompt)&&text(e.hint)&&text(e.solution)),label+'/'+chapter.id+': incomplete exercises');
    const exerciseIds=chapter.exercises.map(e=>e.id);ensure(new Set(exerciseIds).size===exerciseIds.length,label+'/'+chapter.id+': duplicate exercises');
  }
  ensure(Array.isArray(book.assessment)&&Array.isArray(book.glossary),label+': missing review material');
  const questionIds=new Set();
  for(const q of book.assessment){ensure(validSlug(q.id)&&!questionIds.has(q.id)&&text(q.question)&&q.options?.length===4&&new Set(q.options).size===4&&q.options.every(text)&&Number.isInteger(q.answerIndex)&&q.answerIndex>=0&&q.answerIndex<4&&text(q.explanation)&&chapters.has(q.chapterId),label+': invalid assessment '+q.id);questionIds.add(q.id);}
  for(const item of book.glossary)ensure(text(item.term)&&text(item.definition)&&chapters.has(item.chapterId),label+': invalid glossary entry');
  const metrics=bookMetrics(book);
  for(const [key,min] of Object.entries({words:6500,diagrams:6,workedExamples:12,exercises:20,assessmentQuestions:12,glossaryTerms:25,references:12}))ensure(metrics[key]>=min,label+': '+key+' '+metrics[key]+' below '+min);
  ensure(book.references.some(r=>r.kind==='video-course'),label+': needs a verified optional video/course resource');
  return metrics;
}
export async function loadBooks(ids=guideIds){
  return Promise.all(ids.map(async id=>{ensure(guideIds.includes(id),'Unknown guide '+id);const raw=await readFile(new URL('study-guides/books/'+id+'.json',guideRoot),'utf8');const book=JSON.parse(raw);ensure(book.courseId===id,'Mismatched guide source');return {book,metrics:validateBook(book),sourceSha256:createHash('sha256').update(raw).digest('hex')};}));
}
