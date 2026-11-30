import { onPageLoad } from '../utils/page-lifecycle';
import { readProgress } from './progress';

onPageLoad(signal => {
  const root = document.querySelector<HTMLElement>('[data-library-course]');
  if (!root) return;
  const chapters = [...root.querySelectorAll<HTMLAnchorElement>('[data-library-chapter]')];
  const renderProgress = () => {
    const completed = readProgress().completedLessons;
    let read = 0;
    chapters.forEach(chapter => {
      const done = completed.includes('chapter-' + chapter.dataset.libraryChapter);
      if (done) read++;
      const label = chapter.querySelector('[data-library-chapter-status]');
      if (label) label.textContent = done ? 'Read ✓ · Community draft' : 'Ready to read · Community draft';
    });
    const target = chapters.find(chapter => !completed.includes('chapter-' + chapter.dataset.libraryChapter)) ?? chapters[0];
    const action = root.querySelector<HTMLAnchorElement>('[data-library-continue]');
    if (action && target) { action.href = target.href; action.textContent = read === chapters.length ? 'Review chapters' : read ? 'Continue reading' : 'Start reading'; }
    const progress = root.querySelector('[data-library-progress]');
    if (progress) progress.textContent = read ? read + ' of ' + chapters.length + ' chapters read' : chapters.length + ' original draft chapters ready to read';
  };
  const search = root.querySelector<HTMLInputElement>('[data-curriculum-search]');
  const modules = [...root.querySelectorAll<HTMLDetailsElement>('[data-curriculum-module]')];
  let priorOpen: boolean[] | null = null;
  search?.addEventListener('input', () => {
    const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length && !priorOpen) priorOpen = modules.map(module => module.open);
    let matches = 0;
    modules.forEach((module,index) => {
      const topics = [...module.querySelectorAll<HTMLElement>('[data-curriculum-topic]')];
      topics.forEach(topic => { topic.hidden = !words.every(word => topic.dataset.search?.includes(word)); });
      const visible = topics.filter(topic => !topic.hidden).length; matches += visible;
      module.hidden = visible === 0;
      if (words.length) module.open = visible > 0;
      else if (priorOpen) module.open = priorOpen[index];
    });
    if (!words.length) priorOpen = null;
    const empty = root.querySelector<HTMLElement>('[data-curriculum-empty]');
    if (empty) empty.hidden = matches !== 0;
  });
  window.addEventListener('dishastack:progress-change', renderProgress, { signal });
  window.addEventListener('openlearning:session-change', renderProgress, { signal });
  renderProgress();
});
