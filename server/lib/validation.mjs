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

export function validateProgress(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  if (value.lastLesson !== undefined && (typeof value.lastLesson !== "string" || !slug.test(value.lastLesson))) return false;
  if (!fields.every((key) => validStrings(value[key]) && value[key].every((item) => slug.test(item)))) return false;
  return validMap(value.projectChecks, 500) && validMap(value.reflections, 10000);
}

export function cleanProgress(value) {
  return {
    ...(value.lastLesson ? { lastLesson: value.lastLesson } : {}),
    ...Object.fromEntries(fields.map((key) => [key, value[key]])),
    projectChecks: value.projectChecks,
    reflections: value.reflections,
  };
}
