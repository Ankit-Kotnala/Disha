export type LearnerProgress = {
  lastLesson?: string;
  startedPaths: string[];
  completedLessons: string[];
  savedLessons: string[];
  completedChallenges: string[];
  completedProjects: string[];
  projectChecks: Record<string, string[]>;
  reflections: Record<string, string[]>;
};

export const storageKey = "dishastack-progress-v1";
const emptyProgress: LearnerProgress = {
  startedPaths: [],
  completedLessons: [],
  savedLessons: [],
  completedChallenges: [],
  completedProjects: [],
  projectChecks: {},
  reflections: {},
  lastLesson: undefined,
};

function freshProgress(): LearnerProgress {
  return {
    ...emptyProgress,
    startedPaths: [],
    completedLessons: [],
    savedLessons: [],
    completedChallenges: [],
    completedProjects: [],
    projectChecks: {},
    reflections: {},
  };
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function stringArrayMap(value: unknown, preserveIndexes = false): Record<string, string[]> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [
    key,
    preserveIndexes && Array.isArray(item) ? item.map((entry) => typeof entry === "string" ? entry : "") : stringArray(item),
  ]));
}

export function readProgress(): LearnerProgress {
  try {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return freshProgress();
    const parsed: unknown = JSON.parse(saved);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return freshProgress();
    return sanitizeProgress(parsed);
  } catch {
    return freshProgress();
  }
}

function sanitizeProgress(value: unknown): LearnerProgress {
  if (!value || typeof value !== "object" || Array.isArray(value)) return freshProgress();
  const record = value as Record<string, unknown>;
  return {
    lastLesson: typeof record.lastLesson === "string" ? record.lastLesson : undefined,
    startedPaths: stringArray(record.startedPaths),
    completedLessons: stringArray(record.completedLessons),
    savedLessons: stringArray(record.savedLessons),
    completedChallenges: stringArray(record.completedChallenges),
    completedProjects: stringArray(record.completedProjects),
    projectChecks: stringArrayMap(record.projectChecks),
    reflections: stringArrayMap(record.reflections, true),
  };
}

export function writeProgress(progress: LearnerProgress): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress));
    window.dispatchEvent(new CustomEvent("dishastack:progress-change"));
  } catch {
    // Storage can be unavailable in restricted browser contexts.
  }
}

export function restoreProgressBackup(payload: unknown): boolean {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return false;
  const backup = payload as Record<string, unknown>;
  if (backup.app !== "dishastack" || backup.version !== 1 || !backup.progress || typeof backup.progress !== "object") return false;
  writeProgress(sanitizeProgress(backup.progress));
  return true;
}

export function addProgressItem(field: "startedPaths" | "completedLessons" | "completedChallenges" | "completedProjects", slug: string): void {
  const progress = readProgress();
  if (progress[field].includes(slug)) return;
  progress[field].push(slug);
  writeProgress(progress);
}

export function setLastLesson(lessonSlug: string, pathSlug: string): void {
  const progress = readProgress();
  const changed = progress.lastLesson !== lessonSlug || !progress.startedPaths.includes(pathSlug);
  if (!progress.startedPaths.includes(pathSlug)) progress.startedPaths.push(pathSlug);
  progress.lastLesson = lessonSlug;
  if (changed) writeProgress(progress);
}

export function toggleSavedLesson(slug: string): void {
  const progress = readProgress();
  progress.savedLessons = progress.savedLessons.includes(slug)
    ? progress.savedLessons.filter((item) => item !== slug)
    : [...progress.savedLessons, slug];
  writeProgress(progress);
}

export function toggleProjectRequirement(projectSlug: string, requirement: string): void {
  const progress = readProgress();
  const checked = progress.projectChecks[projectSlug] ?? [];
  progress.projectChecks[projectSlug] = checked.includes(requirement)
    ? checked.filter((item) => item !== requirement)
    : [...checked, requirement];
  writeProgress(progress);
}

export function saveReflection(projectSlug: string, index: number, value: string): void {
  const progress = readProgress();
  const notes = progress.reflections[projectSlug] ?? [];
  while (notes.length <= index) notes.push("");
  notes[index] = value;
  progress.reflections[projectSlug] = notes;
  writeProgress(progress);
}

export function clearProgress(): void {
  writeProgress(freshProgress());
}
