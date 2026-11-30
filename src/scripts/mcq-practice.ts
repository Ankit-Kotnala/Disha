import { onPageLoad } from '../utils/page-lifecycle';
import { practiceQueue, practiceScore, restoreAnswers, questionProgressId, type PracticeQuestion, type PracticeAnswers, type PracticeFilters } from '../utils/practice-model';
import { addProgressItem, readProgress } from './progress';
import { readSession } from './auth-state';

onPageLoad((signal) => {
  const root = document.querySelector<HTMLElement>('[data-practice-player]');
  const data = root?.querySelector<HTMLScriptElement>('[data-practice-data]');
  if (!root || !data) return;
  const questions = JSON.parse(data.textContent || '[]') as PracticeQuestion[];
  const el = <T extends HTMLElement>(name: string) => root.querySelector<T>('[data-practice-' + name + ']')!;
  const subject = el<HTMLSelectElement>('subject'), difficulty = el<HTMLSelectElement>('difficulty'), mode = el<HTMLSelectElement>('mode');
  const content = el<HTMLElement>('content'), empty = el<HTMLElement>('empty'), summary = el<HTMLElement>('summary');
  const fieldset = el<HTMLFieldSetElement>('fieldset'), prompt = el<HTMLElement>('prompt'), options = el<HTMLElement>('options');
  const check = el<HTMLButtonElement>('check'), previous = el<HTMLButtonElement>('previous'), next = el<HTMLButtonElement>('next');
  const feedback = el<HTMLElement>('feedback'), again = el<HTMLButtonElement>('try-again');
  let answers: PracticeAnswers = {}, queue: PracticeQuestion[] = [], index = 0;
  let filters: PracticeFilters = { courseId: 'all', difficulty: 'all', mode: 'all' };
  let storageAvailable = true;
  const storageKey = () => {
    const session = readSession();
    return 'openlearning:practice:v1:' + (session ? 'account:' + encodeURIComponent(session.user.id) : 'guest');
  };
  const permitted = (select: HTMLSelectElement, value: unknown) => typeof value === 'string' && [...select.options].some(option => option.value === value) ? value : 'all';
  const saveNote = () => {
    el<HTMLElement>('save-note').textContent = storageAvailable
      ? 'Your current attempt is saved in this browser. Correct answers also join your learning progress.'
      : 'Browser storage is unavailable. You can keep practising during this visit.';
  };
  const save = () => {
    try { localStorage.setItem(storageKey(), JSON.stringify({ answers, filters, currentId: queue[index]?.id })); storageAvailable = true; }
    catch { storageAvailable = false; }
    saveNote();
  };
  const completedBadge = () => {
    const question = queue[index];
    el<HTMLElement>('completed').hidden = !question || !readProgress().completedChallenges.includes(questionProgressId(question.id));
  };
  const render = (focus = false) => {
    const question = queue[index];
    summary.hidden = true; empty.hidden = Boolean(question); content.hidden = !question;
    if (!question) { save(); return; }
    const answer = answers[question.id];
    const score = practiceScore(queue, answers);
    el<HTMLElement>('position').textContent = 'Question ' + (index + 1) + ' of ' + queue.length;
    el<HTMLElement>('topic').textContent = question.topic + ' · ' + question.difficulty;
    el<HTMLElement>('score').textContent = score.correct + ' correct · ' + score.answered + ' answered in this set';
    prompt.textContent = question.prompt; prompt.tabIndex = -1;
    const lines = question.prompt.split('\n');
    if (lines.length > 1) {
      const code = document.createElement('span'); code.className = 'practice-code';
      code.textContent = lines.slice(1).join('\n');
      prompt.replaceChildren(document.createTextNode(lines[0] + '\n'), code);
    }
    options.replaceChildren(); fieldset.disabled = Boolean(answer); check.disabled = true;
    question.options.forEach((option, optionIndex) => {
      const label = document.createElement('label'); label.className = 'practice-option';
      const input = document.createElement('input'); input.type = 'radio'; input.name = 'practice-answer'; input.value = option.id; input.checked = answer?.optionId === option.id;
      const letter = document.createElement('span'); letter.className = 'practice-option-letter'; letter.textContent = String.fromCharCode(65 + optionIndex); letter.setAttribute('aria-hidden', 'true');
      const text = document.createElement('span'); text.textContent = option.text;
      label.append(input, letter, text);
      if (answer && option.id === question.answerId) label.classList.add('is-correct');
      if (answer && option.id === answer.optionId && !answer.correct) label.classList.add('is-incorrect');
      input.addEventListener('change', () => { check.disabled = false; });
      options.append(label);
    });
    feedback.hidden = !answer; again.hidden = !answer;
    feedback.classList.toggle('is-correct', Boolean(answer?.correct));
    if (answer) {
      el<HTMLElement>('result').textContent = answer.correct ? 'Correct.' : 'Not quite. Correct answer: ' + question.options.find(option => option.id === question.answerId)?.text;
      el<HTMLElement>('explanation').textContent = question.explanation;
      const references = el<HTMLElement>('references'); references.replaceChildren();
      question.references.forEach(reference => { const link = document.createElement('a'); link.href = reference.url; link.target = '_blank'; link.rel = 'noreferrer'; link.textContent = reference.label; references.append(link); });
    }
    previous.disabled = index === 0;
    next.textContent = index === queue.length - 1 ? 'See results' : 'Next question';
    completedBadge(); save();
    if (focus) { content.scrollIntoView({ block: 'start', behavior: 'instant' }); prompt.focus({ preventScroll: true }); }
  };
  const applyFilters = () => {
    filters = { courseId: subject.value, difficulty: difficulty.value, mode: mode.value };
    queue = practiceQueue(questions, filters, answers); index = 0; render();
  };
  const load = () => {
    let stored: { answers?: unknown; filters?: Partial<PracticeFilters>; currentId?: string } = {};
    try { stored = JSON.parse(localStorage.getItem(storageKey()) || '{}') ?? {}; storageAvailable = true; } catch { storageAvailable = false; }
    if (typeof stored !== 'object' || Array.isArray(stored)) stored = {};
    answers = restoreAnswers(stored.answers, questions);
    const queryCourse = new URLSearchParams(location.search).get('course');
    subject.value = permitted(subject, queryCourse ?? stored.filters?.courseId);
    difficulty.value = permitted(difficulty, stored.filters?.difficulty);
    mode.value = permitted(mode, stored.filters?.mode);
    filters = { courseId: subject.value, difficulty: difficulty.value, mode: mode.value };
    queue = practiceQueue(questions, filters, answers);
    index = Math.max(0, queue.findIndex(question => question.id === stored.currentId));
    render(); root.dataset.practiceReady = 'true';
  };
  el<HTMLFormElement>('filters').addEventListener('submit', event => { event.preventDefault(); applyFilters(); });
  el<HTMLFormElement>('answer-form').addEventListener('submit', event => {
    event.preventDefault(); const question = queue[index];
    const selected = options.querySelector<HTMLInputElement>('input:checked');
    if (!question || !selected || answers[question.id]) return;
    const correct = selected.value === question.answerId;
    answers[question.id] = { optionId: selected.value, correct };
    if (correct) addProgressItem('completedChallenges', questionProgressId(question.id));
    render(); feedback.tabIndex = -1; feedback.focus({ preventScroll: true });
  });
  previous.addEventListener('click', () => { if (index > 0) { index--; render(true); } });
  next.addEventListener('click', () => {
    if (index < queue.length - 1) { index++; render(true); return; }
    const score = practiceScore(queue, answers);
    content.hidden = true; summary.hidden = false;
    el<HTMLElement>('summary-score').textContent = score.correct + ' correct out of ' + score.total + ' questions. ' + (score.total - score.answered) + ' not answered.';
    el<HTMLButtonElement>('review-missed').disabled = score.missed === 0;
    summary.scrollIntoView({ block: 'start', behavior: 'instant' }); summary.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true }); save();
  });
  again.addEventListener('click', () => { const question = queue[index]; if (question) { delete answers[question.id]; render(true); } });
  el<HTMLButtonElement>('review-missed').addEventListener('click', () => { mode.value = 'missed'; applyFilters(); content.scrollIntoView({block:'start',behavior:'instant'}); prompt.focus({preventScroll:true}); });
  el<HTMLButtonElement>('restart').addEventListener('click', () => { queue.forEach(question => { delete answers[question.id]; }); mode.value = 'all'; applyFilters(); content.scrollIntoView({block:'start',behavior:'instant'}); prompt.focus({preventScroll:true}); });
  el<HTMLButtonElement>('show-all').addEventListener('click', () => { subject.value = difficulty.value = mode.value = 'all'; applyFilters(); });
  window.addEventListener('openlearning:session-change', load, { signal });
  window.addEventListener('dishastack:progress-change', completedBadge, { signal });
  load();
});
