import { readSession } from "./auth-state";

export type LearnerProgress = {
  lastLesson?: string;
  lastLibraryCourse?: string;
  lastLearningKind?: "path" | "library";
  startedPaths: string[];
  pathProgress: Record<string, string>;
  libraryProgress: Record<string, string>;
  completedLessons: string[];
  savedLessons: string[];
  completedChallenges: string[];
  completedProjects: string[];
  projectChecks: Record<string, string[]>;
  reflections: Record<string, string[]>;
};

export const storageKey = "dishastack-progress-v1";
export type SyncMeta = { version: number; dirty: boolean; conflict?: boolean };
export const accountProgressKey = (id: string) => "openlearning:progress:" + encodeURIComponent(id);
const accountMetaKey = (id: string) => "openlearning:sync:" + encodeURIComponent(id);
const emptyProgress: LearnerProgress = {
  startedPaths: [],
  pathProgress: {},
  libraryProgress: {},
  completedLessons: [],
  savedLessons: [],
  completedChallenges: [],
  completedProjects: [],
  projectChecks: {},
  reflections: {},
  lastLesson: undefined,
};

export function freshProgress(): LearnerProgress {
  return {
    ...emptyProgress,
    startedPaths: [],
    pathProgress: {},
    libraryProgress: {},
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

function readFrom(key: string): LearnerProgress {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return freshProgress();
    const parsed: unknown = JSON.parse(saved);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return freshProgress();
    return sanitizeProgress(parsed);
  } catch {
    return freshProgress();
  }
}

export function readProgress(): LearnerProgress {
  const session = readSession();
  return readFrom(session ? accountProgressKey(session.user.id) : storageKey);
}

export function readGuestProgress(): LearnerProgress {
  return readFrom(storageKey);
}

export function readAccountProgress(id: string): LearnerProgress {
  return readFrom(accountProgressKey(id));
}

export function hasGuestProgress(): boolean {
  const progress = readGuestProgress();
  return Boolean(progress.lastLesson || progress.startedPaths.length || progress.completedLessons.length
    || progress.savedLessons.length || progress.completedChallenges.length || progress.completedProjects.length
    || Object.keys(progress.pathProgress).length || Object.keys(progress.libraryProgress).length
    || Object.keys(progress.projectChecks).length || Object.keys(progress.reflections).length);
}

export function importGuestProgress(): boolean {
  if (!readSession() || !hasGuestProgress()) return false;
  const current = readProgress();
  const guest = readGuestProgress();
  const union = (a: string[], b: string[]) => [...new Set([...a, ...b])];
  const checks = { ...current.projectChecks };
  for (const [key, values] of Object.entries(guest.projectChecks)) checks[key] = union(checks[key] ?? [], values);
  const reflections = { ...current.reflections };
  for (const [key, values] of Object.entries(guest.reflections)) {
    const existing = reflections[key] ?? [];
    reflections[key] = Array.from({ length: Math.max(existing.length, values.length) }, (_, index) => existing[index] || values[index] || "");
  }
  writeProgress({
    lastLesson: current.lastLesson ?? guest.lastLesson,
    lastLibraryCourse: current.lastLibraryCourse ?? guest.lastLibraryCourse,
    lastLearningKind: current.lastLearningKind ?? guest.lastLearningKind,
    startedPaths: union(current.startedPaths, guest.startedPaths),
    pathProgress: { ...guest.pathProgress, ...current.pathProgress },
    libraryProgress: { ...guest.libraryProgress, ...current.libraryProgress },
    completedLessons: union(current.completedLessons, guest.completedLessons),
    savedLessons: union(current.savedLessons, guest.savedLessons),
    completedChallenges: union(current.completedChallenges, guest.completedChallenges),
    completedProjects: union(current.completedProjects, guest.completedProjects),
    projectChecks: checks,
    reflections,
  });
  return true;
}

export function readSyncMeta(id: string): SyncMeta {
  try {
    const raw = localStorage.getItem(accountMetaKey(id));
    if (!raw) return { version: 0, dirty: false };
    const value = JSON.parse(raw) as SyncMeta;
    return {
      version: Number.isSafeInteger(value.version) && value.version >= 0 ? value.version : 0,
      dirty: value.dirty === true,
      conflict: value.conflict === true,
    };
  } catch {
    return { version: 0, dirty: false };
  }
}

export function writeSyncMeta(id: string, meta: SyncMeta): void {
  try { localStorage.setItem(accountMetaKey(id), JSON.stringify(meta)); } catch { /* Storage may be blocked. */ }
}

export function hasAccountProgress(id: string): boolean {
  try { return localStorage.getItem(accountProgressKey(id)) !== null; } catch { return false; }
}

export function writeAccountProgress(id: string, value: unknown, meta: SyncMeta): boolean {
  try {
    localStorage.setItem(accountProgressKey(id), JSON.stringify(sanitizeProgress(value)));
    localStorage.setItem(accountMetaKey(id), JSON.stringify(meta));
    window.dispatchEvent(new CustomEvent("dishastack:progress-change"));
    return true;
  } catch {
    return false;
  }
}

function sanitizeProgress(value: unknown): LearnerProgress {
  if (!value || typeof value !== "object" || Array.isArray(value)) return freshProgress();
  const record = value as Record<string, unknown>;
  const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  const slugMap = (input: unknown): Record<string, string> => {
    if (!input || typeof input !== "object" || Array.isArray(input)) return {};
    return Object.fromEntries(Object.entries(input).filter(([key, item]) => slug.test(key) && typeof item === "string" && slug.test(item)));
  };
  return {
    lastLesson: typeof record.lastLesson === "string" ? record.lastLesson : undefined,
    lastLibraryCourse: typeof record.lastLibraryCourse === "string" && slug.test(record.lastLibraryCourse) ? record.lastLibraryCourse : undefined,
    lastLearningKind: record.lastLearningKind === "path" || record.lastLearningKind === "library" ? record.lastLearningKind : undefined,
    startedPaths: stringArray(record.startedPaths),
    pathProgress: slugMap(record.pathProgress),
    libraryProgress: slugMap(record.libraryProgress),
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
    const session = readSession();
    localStorage.setItem(session ? accountProgressKey(session.user.id) : storageKey, JSON.stringify(progress));
    if (session) {
      const meta = readSyncMeta(session.user.id);
      writeSyncMeta(session.user.id, { ...meta, dirty: true });
    }
    window.dispatchEvent(new CustomEvent("dishastack:progress-change"));
  } catch {
    // Storage can be unavailable in restricted browser contexts.
  }
}

export function restoreProgressBackup(payload: unknown): boolean {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return false;
  const backup = payload as Record<string, unknown>;
  if (!["dishastack", "openlearning"].includes(String(backup.app)) || backup.version !== 1 || !backup.progress || typeof backup.progress !== "object") return false;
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
  const changed = progress.lastLesson !== lessonSlug || progress.pathProgress[pathSlug] !== lessonSlug
    || progress.lastLearningKind !== "path" || !progress.startedPaths.includes(pathSlug);
  if (!progress.startedPaths.includes(pathSlug)) progress.startedPaths.push(pathSlug);
  progress.lastLesson = lessonSlug;
  progress.pathProgress[pathSlug] = lessonSlug;
  progress.lastLearningKind = "path";
  if (changed) writeProgress(progress);
}

export function setLastLibraryLesson(courseId: string, lessonSlug: string): void {
  const progress = readProgress();
  const changed = progress.lastLibraryCourse !== courseId
    || progress.libraryProgress[courseId] !== lessonSlug
    || progress.lastLearningKind !== "library";
  progress.lastLibraryCourse = courseId;
  progress.libraryProgress[courseId] = lessonSlug;
  progress.lastLearningKind = "library";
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
