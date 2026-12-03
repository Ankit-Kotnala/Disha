import { onPageLoad } from '../utils/page-lifecycle';
import { readProgress } from './progress';

onPageLoad(signal => {
  const root = document.querySelector<HTMLElement>('[data-library-course]');
  if (!root) return;
  const courseId = root.dataset.libraryCourse ?? '';
  const lessons = [...root.querySelectorAll<HTMLAnchorElement>('[data-library-lesson]')];
  const revealHashTarget = () => {
    if (!location.hash) return;
    const id = decodeURIComponent(location.hash.slice(1));
    const target = document.getElementById(id);
    const module = target?.closest<HTMLDetailsElement>('[data-curriculum-module]');
    if (module) module.open = true;
    if (target) requestAnimationFrame(() => target.scrollIntoView({ block: 'center' }));
  };
  const renderProgress = () => {
    const progressState = readProgress();
    const completed = progressState.completedLessons;
    let read = 0;
    lessons.forEach(lesson => {
      const lessonId = lesson.dataset.libraryLesson ?? '';
      const done = completed.includes('chapter-' + lessonId);
      if (done) read++;
      const label = lesson.closest<HTMLElement>('[data-curriculum-topic]')?.querySelector<HTMLElement>('[data-library-lesson-status]');
      if (label) label.textContent = done ? 'Read ✓' : label.dataset.expandedReading === 'true' ? 'Expanded reading · Ready' : 'Lesson guide · Ready';
    });
    const rememberedId = progressState.libraryProgress[courseId];
    const remembered = lessons.find(lesson => lesson.dataset.libraryLesson === rememberedId);
    const rememberedDone = rememberedId ? completed.includes('chapter-' + rememberedId) : false;
    const next = lessons.find(lesson => !completed.includes('chapter-' + lesson.dataset.libraryLesson));
    const target = remembered && !rememberedDone ? remembered : next ?? remembered ?? lessons[0];
    const started = Boolean(rememberedId) || read > 0;
    const action = root.querySelector<HTMLAnchorElement>('[data-library-continue]');
    if (action && target) {
      action.href = target.href;
      action.textContent = read === lessons.length && lessons.length ? 'Review course' : started ? 'Resume course' : 'Start course';
    }
    const progress = root.querySelector<HTMLElement>('[data-library-progress]');
    if (progress) progress.textContent = read ? `${read} of ${lessons.length} lessons completed` : progress.dataset.defaultText ?? 'Choose a lesson to begin.';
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
  window.addEventListener('storage', renderProgress, { signal });
  window.addEventListener('hashchange', revealHashTarget, { signal });
  renderProgress();
  revealHashTarget();
});
