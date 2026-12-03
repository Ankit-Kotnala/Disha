const fields = ["startedPaths", "completedLessons", "savedLessons", "completedChallenges", "completedProjects"];
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function validStrings(value, maxLength = 200) {
  return Array.isArray(value) && value.length <= 5000
    && value.every((item) => typeof item === "string" && item.length <= maxLength);
}

function validMap(value, maxLength) {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    && Object.entries(value).length <= 500
    && Object.entries(value).every(([key, items]) => slug.test(key) && validStrings(items, maxLength));
}

function validSlugMap(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    && Object.entries(value).length <= 1000
    && Object.entries(value).every(([key, item]) => slug.test(key) && typeof item === "string" && slug.test(item));
}

export function validateProgress(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  if (value.lastLesson !== undefined && (typeof value.lastLesson !== "string" || !slug.test(value.lastLesson))) return false;
  if (value.lastLibraryCourse !== undefined && (typeof value.lastLibraryCourse !== "string" || !slug.test(value.lastLibraryCourse))) return false;
  if (value.lastLearningKind !== undefined && !["path", "library"].includes(value.lastLearningKind)) return false;
  if (value.pathProgress !== undefined && !validSlugMap(value.pathProgress)) return false;
  if (value.libraryProgress !== undefined && !validSlugMap(value.libraryProgress)) return false;
  if (!fields.every((key) => validStrings(value[key]) && value[key].every((item) => slug.test(item)))) return false;
  return validMap(value.projectChecks, 500) && validMap(value.reflections, 10000);
}

export function cleanProgress(value) {
  return {
    ...(value.lastLesson ? { lastLesson: value.lastLesson } : {}),
    ...(value.lastLibraryCourse ? { lastLibraryCourse: value.lastLibraryCourse } : {}),
    ...(value.lastLearningKind ? { lastLearningKind: value.lastLearningKind } : {}),
    ...Object.fromEntries(fields.map((key) => [key, value[key]])),
    pathProgress: value.pathProgress ?? {},
    libraryProgress: value.libraryProgress ?? {},
    projectChecks: value.projectChecks,
    reflections: value.reflections,
  };
}
