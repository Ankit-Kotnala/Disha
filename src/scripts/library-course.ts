import { onPageLoad } from '../utils/page-lifecycle';
import { readProgress } from './progress';

onPageLoad(signal => {
  const root = document.querySelector<HTMLElement>('[data-library-course]');
  if (!root) return;
  const chapters = [...root.querySelectorAll<HTMLAnchorElement>('[data-library-chapter]')];
  const revealHashTarget = () => {
    if (!location.hash) return;
    const id = decodeURIComponent(location.hash.slice(1));
    const target = document.getElementById(id);
    const module = target?.closest<HTMLDetailsElement>('[data-curriculum-module]');
    if (module) module.open = true;
    if (target) requestAnimationFrame(() => target.scrollIntoView({ block: 'center' }));
  };
  const renderProgress = () => {
    const completed = readProgress().completedLessons;
    let read = 0;
    chapters.forEach(chapter => {
      const done = completed.includes('chapter-' + chapter.dataset.libraryChapter);
      if (done) read++;
      const label = chapter.querySelector('[data-library-chapter-status]');
      if (label) label.textContent = done ? 'Read ✓' : 'Expanded reading · Ready';
    });
    const target = chapters.find(chapter => !completed.includes('chapter-' + chapter.dataset.libraryChapter)) ?? chapters[0];
    const action = root.querySelector<HTMLAnchorElement>('[data-library-continue]');
    if (action && read) {
      action.href = target?.href ?? chapters[0]?.href ?? action.href;
      action.textContent = target ? 'Continue reading' : 'Review a chapter';
    }
    const progress = root.querySelector<HTMLElement>('[data-library-progress]');
    if (progress) progress.textContent = read ? read + (read === 1 ? ' expanded chapter read' : ' expanded chapters read') : progress.dataset.defaultText ?? 'Choose a chapter to begin.';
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
  window.addEventListener('hashchange', revealHashTarget, { signal });
  renderProgress();
  revealHashTarget();
});
