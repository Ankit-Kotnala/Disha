import { onPageLoad } from '../utils/page-lifecycle';
import { readProgress, addProgressItem, setLastLibraryLesson } from './progress';

onPageLoad(signal => {
  const root = document.querySelector<HTMLElement>('[data-reading-workspace]');
  if (!root) return;
  const focusButton = root.querySelector<HTMLButtonElement>('[data-reading-focus]');
  const smaller = root.querySelector<HTMLButtonElement>('[data-reading-smaller]');
  const larger = root.querySelector<HTMLButtonElement>('[data-reading-larger]');
  const complete = root.querySelector<HTMLButtonElement>('[data-reading-complete]');
  const progressId = root.dataset.readingProgressId ?? '';
  const courseId = root.dataset.readingCourseId ?? '';
  const lessonId = root.dataset.readingLessonId ?? '';
  let size = 18;
  try { const saved = Number(localStorage.getItem('openlearning:reading-size')); if (saved >= 16 && saved <= 22) size = saved; } catch { /* defaults remain readable */ }
  const resize = () => {
    root.style.setProperty('--reading-font-size', (size / 16) + 'rem');
    if (smaller) smaller.disabled = size <= 16;
    if (larger) larger.disabled = size >= 22;
    try { localStorage.setItem('openlearning:reading-size', String(size)); } catch { /* preference is optional */ }
  };
  const setFocus = (enabled: boolean) => {
    document.documentElement.classList.toggle('reading-focus', enabled);
    focusButton?.setAttribute('aria-pressed', String(enabled));
    if (focusButton) focusButton.textContent = enabled ? 'Exit focus' : 'Focus mode';
  };
  focusButton?.addEventListener('click', () => setFocus(!document.documentElement.classList.contains('reading-focus')));
  smaller?.addEventListener('click', () => { size = Math.max(16, size - 1); resize(); });
  larger?.addEventListener('click', () => { size = Math.min(22, size + 1); resize(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && document.documentElement.classList.contains('reading-focus')) { setFocus(false); focusButton?.focus({preventScroll:true}); }
  }, { signal });
  signal.addEventListener('abort', () => setFocus(false), { once: true });
  const renderProgress = () => {
    if (!complete) return;
    const done = readProgress().completedLessons.includes(progressId);
    complete.disabled = done; complete.textContent = done ? 'Lesson read ✓' : 'Mark lesson as read';
  };
  complete?.addEventListener('click', () => { if (progressId) addProgressItem('completedLessons', progressId); renderProgress(); });
  window.addEventListener('dishastack:progress-change', renderProgress, { signal });
  window.addEventListener('openlearning:session-change', renderProgress, { signal });
  const sections = [...root.querySelectorAll<HTMLElement>('.research-article > section[id]')];
  const links = [...root.querySelectorAll<HTMLAnchorElement>('[data-reading-section-link]')];
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting).sort((a,b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (!visible) return;
      links.forEach(link => { if (link.hash === '#' + visible.target.id) link.setAttribute('aria-current','location'); else link.removeAttribute('aria-current'); });
    }, { rootMargin: '-100px 0px -55% 0px', threshold: 0 });
    sections.forEach(section => observer.observe(section));
    signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  }
  resize();
  if (courseId && lessonId) setLastLibraryLesson(courseId, lessonId);
  renderProgress();
});
