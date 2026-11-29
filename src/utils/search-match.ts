// Search the actual library; aliases and small typing mistakes should still find it.
const aliases: Record<string, string> = {
  js: "javascript",
  py: "python",
  ml: "machine learning",
  a11y: "accessibility",
};

const normalize = (value: string) => value.toLowerCase().trim().replace(/\s+/g, " ");

// Optimal-string-alignment distance treats an adjacent transposition as one typo.
function typoDistance(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  const rows = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) rows[i][0] = i;
  for (let j = 0; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      rows[i][j] = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
  }
  return rows[a.length][b.length];
}

/** Lower scores are more relevant; null means the entry does not match. */
export function scoreSearch(query: string, title: string, searchable: string): number | null {
  const normalizedQuery = normalize(query);
  if (!normalizedQuery) return 0;
  const normalizedTitle = normalize(title);
  const haystack = normalize(searchable);
  const terms = normalizedQuery.split(" ");
  const canonicalQuery = terms.map((term) => aliases[term] ?? term).join(" ");
  let typoCost = 0;
  let words: string[] | undefined;

  for (const term of terms) {
    const expanded = aliases[term] ?? term;
    if (haystack.includes(expanded)) continue;
    if (term.length < 4 || term.length > 32) return null;

    // Only compare whole words, to avoid fuzzy matches against arbitrary substrings.
    words ??= haystack.match(/[a-z0-9]+/g) ?? [];
    const limit = term.length >= 8 ? 2 : 1;
    let best = limit + 1;
    for (const word of words) {
      if (word.length < 4 || word.length > 32) continue;
      best = Math.min(best, typoDistance(term, word, limit));
      if (best === 1) break;
    }
    if (best > limit) return null;
    typoCost += best;
  }

  if (typoCost) {
    if (terms.length === 1) {
      const term = terms[0];
      const limit = term.length >= 8 ? 2 : 1;
      if (typoDistance(term, normalizedTitle, limit) <= limit) return 10 + typoCost;
      const titleWords = normalizedTitle.match(/[a-z0-9]+/g) ?? [];
      if (titleWords.some((word) => typoDistance(term, word, limit) <= limit)) return 12 + typoCost;
    }
    return 20 + typoCost;
  }
  if (normalizedTitle === canonicalQuery) return 0;
  if (normalizedTitle.startsWith(canonicalQuery)) return 1;
  if (normalizedTitle.includes(canonicalQuery)) return 2;
  if (terms.every((term) => normalizedTitle.includes(aliases[term] ?? term))) return 3;
  return 4;
}
