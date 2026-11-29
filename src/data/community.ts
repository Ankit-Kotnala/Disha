export const repositoryUrl = import.meta.env.PUBLIC_REPOSITORY_URL || "https://github.com/Ankit-Kotnala/OpenLearning";
export const repositoryBranch = "main";
export const contributionGuideUrl = `${repositoryUrl}/blob/${repositoryBranch}/CONTRIBUTING.md`;

export function lessonSourceUrl(slug: string): string {
  return `${repositoryUrl}/blob/${repositoryBranch}/src/content/lessons/${encodeURIComponent(slug)}.ts`;
}

export function lessonEditUrl(slug: string): string {
  return `${repositoryUrl}/edit/${repositoryBranch}/src/content/lessons/${encodeURIComponent(slug)}.ts`;
}

export function lessonIssueUrl(slug: string, title: string): string {
  const params = new URLSearchParams({
    title: `Improve lesson: ${title}`,
    body: `Lesson: ${title}\nSource: ${lessonSourceUrl(slug)}\n\nWhat could be clearer or more complete?\n\n`,
  });
  return `${repositoryUrl}/issues/new?${params.toString()}`;
}

export function githubProfileUrl(handle: string): string {
  const normalized = handle.replace(/^@/, "");
  return /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(normalized)
    ? `https://github.com/${normalized}`
    : repositoryUrl;
}
