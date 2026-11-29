/** Prefix internal absolute paths for a GitHub Pages project site. */
export function siteUrl(path: string): string {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  return `${base}${path}`;
}
