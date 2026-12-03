const productionOrigin = import.meta.env.SITE ?? "https://ankit-kotnala.github.io";
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function removeBasePath(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (basePath && (normalized === basePath || normalized.startsWith(`${basePath}/`))) {
    return normalized.slice(basePath.length) || "/";
  }
  return normalized;
}

/** Return a canonical absolute URL that respects the GitHub Pages project path. */
export function canonicalUrl(path: string): string {
  return new URL(sitePath(path), productionOrigin).href;
}

const courseLabels: Record<string, string> = {
  python: "Python programming",
  java: "Java programming",
  cpp: "C++ programming",
  aws: "AWS cloud",
  "system-design": "System design",
  oop: "Object-oriented programming",
  "computer-networks": "Computer networks",
  "operating-systems": "Operating systems",
  dsa: "Data structures and algorithms",
  sql: "SQL and databases",
  "git-linux": "Git and Linux",
  "web-development": "Web development",
  security: "Cybersecurity",
  c: "C programming",
  "javascript-typescript": "JavaScript and TypeScript",
  react: "React",
  nodejs: "Node.js",
  rust: "Rust",
  go: "Go programming",
  "computer-architecture": "Computer architecture",
  compilers: "Compiler design",
  "containers-kubernetes": "Containers and Kubernetes",
  "devops-observability": "DevOps and observability",
  "distributed-systems": "Distributed systems",
  "data-engineering": "Data engineering",
  "machine-learning": "Machine learning",
  "generative-ai": "Generative AI",
  "software-testing": "Software testing",
  "software-history": "Computing history",
};

const pathLabels: Record<string, string> = {
  "python-and-data-foundations": "Python",
  "build-your-first-web-app": "Web development",
  "ai-foundations-and-applications": "AI foundations",
};

const compactCourseLabels: Record<string, string> = {
  python: "Python",
  java: "Java",
  cpp: "C++",
  aws: "AWS",
  "system-design": "System design",
  oop: "OOP",
  "computer-networks": "Networking",
  "operating-systems": "Operating systems",
  dsa: "Algorithms",
  sql: "SQL",
  "git-linux": "Git and Linux",
  "web-development": "Web development",
  security: "Cybersecurity",
  c: "C programming",
  "javascript-typescript": "JavaScript",
  react: "React",
  nodejs: "Node.js",
  rust: "Rust",
  go: "Go",
  "computer-architecture": "Architecture",
  compilers: "Compilers",
  "containers-kubernetes": "Kubernetes",
  "devops-observability": "DevOps",
  "distributed-systems": "Distributed systems",
  "data-engineering": "Data engineering",
  "machine-learning": "Machine learning",
  "generative-ai": "Generative AI",
  "software-testing": "Software testing",
  "software-history": "Computing history",
};

export function courseTopicLabel(courseId: string, fallback: string): string {
  return courseLabels[courseId] ?? fallback;
}

export function pathTopicLabel(pathSlug: string, fallback: string): string {
  return pathLabels[pathSlug] ?? fallback;
}

export function compactCourseLabel(courseId: string, fallback: string): string {
  return compactCourseLabels[courseId] ?? fallback;
}

export function contextualTitle(title: string, context: string, brand = "OpenLearning", maxLength = 65): string {
  const withBrand = `${title} | ${context} | ${brand}`;
  if (withBrand.length <= maxLength) return withBrand;

  const withContext = `${title} | ${context}`;
  if (withContext.length <= maxLength) return withContext;

  const withBrandOnly = `${title} | ${brand}`;
  if (withBrandOnly.length <= maxLength) return withBrandOnly;

  return title.length <= maxLength ? title : `${title.slice(0, maxLength - 1).trimEnd()}…`;
}

/** Keep metadata summaries human-readable and avoid cutting through a sentence. */
export function metaDescription(value: string, maxLength = 160): string {
  const clean = value.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) return clean;

  const prefix = clean.slice(0, maxLength);
  const sentenceEnds = [...prefix.matchAll(/[.!?](?=\s|$)/g)];
  const lastSentenceEnd = sentenceEnds.at(-1)?.index;
  if (lastSentenceEnd !== undefined && lastSentenceEnd >= 70) return clean.slice(0, lastSentenceEnd + 1);

  const wordEnd = prefix.lastIndexOf(" ");
  return `${clean.slice(0, wordEnd > 0 ? wordEnd : maxLength).replace(/[,:;—-]+$/, "")}…`;
}

function sitePath(path: string): string {
  const routePath = removeBasePath(path);
  return `${basePath}${routePath}` || "/";
}
