export type ContentStatus = "complete" | "preview" | "curated" | "coming-soon";
export type Level = "Beginner" | "Intermediate" | "Advanced";

export type Contributor = { name: string; github: string };
export type CodeExample = { language: string; label: string; source: string };

export type Lesson = {
  slug: string;
  pathSlug: string;
  title: string;
  duration: string;
  summary: string;
  objectives?: string[];
  prerequisite?: string;
  sections: { heading: string; body: string | string[]; code?: CodeExample }[];
  code?: CodeExample;
  check?: { question: string; options: string[]; answer: number; feedback: string };
  exercise?: { prompt: string; hints: string[]; solution: string };
  sources?: { label: string; url: string }[];
  contributors?: Contributor[];
  lastReviewed?: string;
};

export type LearningPath = {
  slug: string;
  title: string;
  eyebrow: string;
  description: string;
  level: Level;
  duration: string;
  category: string;
  status: ContentStatus;
  accent: "lime" | "blue" | "violet";
  skills: string[];
  outcomes: string[];
  prerequisite: string;
  projectSlug: string;
  lessonSlugs: string[];
  nextStep: string;
};

export const paths: LearningPath[] = [
  {
    slug: "build-your-first-web-app",
    title: "Build your first web app",
    eyebrow: "The web, from the ground up",
    description: "Learn how the browser works, build a responsive page, add interaction, and share a project you can keep improving.",
    level: "Beginner",
    duration: "6 lessons · about 3 hours",
    category: "Web development",
    status: "complete",
    accent: "lime",
    skills: ["HTML", "CSS", "JavaScript", "Accessibility", "Git"],
    outcomes: ["Explain how a browser requests a page", "Structure and style a responsive web page", "Add a small interaction with JavaScript", "Share your work with a clear README"],
    prerequisite: "None. You can start with a browser and curiosity.",
    projectSlug: "personal-homepage",
    lessonSlugs: ["web-and-the-browser", "semantic-html", "css-layout", "javascript-interaction", "accessible-forms", "git-and-debugging"],
    nextStep: "Build a small page about something you care about.",
  },
  {
    slug: "python-and-data-foundations",
    title: "Python and data foundations",
    eyebrow: "Make data useful",
    description: "Learn Python from the basics, practice with examples, and build a small data summary. The full project brief is still in development.",
    level: "Beginner",
    duration: "13 lessons · about 3 hours",
    category: "Python & data",
    status: "preview",
    accent: "blue",
    skills: ["Python", "Data", "Problem solving"],
    outcomes: ["Read and write small Python programs", "Use conditionals, loops, functions, and collections", "Handle common errors and work with text files", "Summarize and explain a small dataset"],
    prerequisite: "No Python experience needed.",
    projectSlug: "data-story-preview",
    lessonSlugs: ["python-first-steps", "python-setup-and-running", "python-variables-and-types", "python-strings-and-input", "python-conditionals", "python-loops", "python-functions", "python-lists", "python-dictionaries", "python-errors-and-exceptions", "python-files", "python-modules", "python-data-summary"],
    nextStep: "Practice with the lessons, then explore the data project idea.",
  },
  {
    slug: "ai-foundations-and-applications",
    title: "AI foundations & applications",
    eyebrow: "Understand before you build",
    description: "Learn what modern AI systems can and cannot do, then map the pieces of a small AI-powered product. This path is a preview.",
    level: "Beginner",
    duration: "Preview · 1 lesson",
    category: "AI & machine learning",
    status: "preview",
    accent: "violet",
    skills: ["AI literacy", "Prompting", "Evaluation"],
    outcomes: ["Explain the difference between a model and an application", "Spot a reason to verify an AI answer", "Describe a safe, useful AI feature"],
    prerequisite: "No machine-learning background needed.",
    projectSlug: "ai-feature-map-preview",
    lessonSlugs: ["what-ai-can-and-cannot-do"],
    nextStep: "Start with AI basics, then learn how to test outputs for quality.",
  },
];

const lessonModules = import.meta.glob<{ default: Lesson }>("../content/lessons/*.ts", { eager: true });
export const lessons: Lesson[] = Object.entries(lessonModules).map(([file, module]) => {
  const lesson = module.default;
  const expectedSlug = file.split("/").pop()?.replace(/\.ts$/, "");
  if (!lesson || lesson.slug !== expectedSlug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(lesson.slug)) {
    throw new Error(`Lesson slug must match its lowercase, hyphenated file name: ${file}`);
  }
  if (!lesson.sections.length) throw new Error(`Lesson ${lesson.slug} needs at least one section.`);
  if (lesson.check && (!Number.isInteger(lesson.check.answer) || lesson.check.answer < 0 || lesson.check.answer >= lesson.check.options.length)) {
    throw new Error(`Lesson ${lesson.slug} has an invalid knowledge-check answer.`);
  }
  const handles = new Set<string>();
  for (const contributor of lesson.contributors ?? []) {
    const handle = contributor.github.replace(/^@/, "");
    if (!contributor.name.trim() || !/^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(handle) || handle.includes("--")) {
      throw new Error(`Lesson ${lesson.slug} has an invalid contributor name or GitHub handle.`);
    }
    if (handles.has(handle.toLowerCase())) throw new Error(`Lesson ${lesson.slug} lists @${handle} more than once.`);
    handles.add(handle.toLowerCase());
  }
  return lesson;
});

for (const path of paths) {
  if (new Set(path.lessonSlugs).size !== path.lessonSlugs.length) throw new Error(`Course ${path.slug} lists a lesson more than once.`);
  for (const slug of path.lessonSlugs) {
    if (!lessons.some((lesson) => lesson.slug === slug && lesson.pathSlug === path.slug)) {
      throw new Error(`Course ${path.slug} refers to missing or mismatched lesson ${slug}.`);
    }
  }
}
for (const lesson of lessons) {
  if (!paths.some((path) => path.slug === lesson.pathSlug && path.lessonSlugs.includes(lesson.slug))) {
    throw new Error(`Lesson ${lesson.slug} must be listed in its course's lessonSlugs.`);
  }
}

export const topics = [
  { name: "Web development", category: "Build for the web", level: "Beginner" as Level, status: "complete" as ContentStatus, description: "HTML, CSS, JavaScript, accessibility, and responsive interfaces.", resource: "https://developer.mozilla.org/en-US/docs/Learn_web_development", pathSlug: "build-your-first-web-app" },
  { name: "JavaScript", category: "Web development", level: "Beginner" as Level, status: "preview" as ContentStatus, description: "Add interactivity to web pages using JavaScript.", resource: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide", pathSlug: "build-your-first-web-app" },
  { name: "Java", category: "Programming languages", level: "Beginner" as Level, status: "preview" as ContentStatus, description: "Java starter chapters, exercises, a learning sequence, and official references.", courseHref: "/courses/java/" },
  { name: "C++", category: "Programming languages", level: "Beginner" as Level, status: "preview" as ContentStatus, description: "Types, functions, memory, ownership, and modern C++ practices.", courseHref: "/courses/cpp/" },
  { name: "AWS", category: "Cloud infrastructure", level: "Beginner" as Level, status: "preview" as ContentStatus, description: "Cloud fundamentals, identity, networking, storage, and architecture.", courseHref: "/courses/aws/" },
  { name: "System design", category: "Architecture", level: "Intermediate" as Level, status: "preview" as ContentStatus, description: "Requirements, data flow, scaling, reliability, and architectural tradeoffs.", courseHref: "/courses/system-design/" },
  { name: "Object-oriented programming", category: "Programming foundations", level: "Beginner" as Level, status: "preview" as ContentStatus, description: "OOP and OOPS: objects, encapsulation, composition, interfaces, and polymorphism.", courseHref: "/courses/oop/" },
  { name: "Computer networks", category: "Computer science", level: "Beginner" as Level, status: "preview" as ContentStatus, description: "Packets, addressing, routing, DNS, TCP, HTTP, and network troubleshooting.", courseHref: "/courses/computer-networks/" },
  { name: "Operating systems", category: "Computer science", level: "Beginner" as Level, status: "preview" as ContentStatus, description: "Processes, threads, scheduling, virtual memory, concurrency, and file systems.", courseHref: "/courses/operating-systems/" },
  { name: "Data structures & algorithms", category: "Computer science", level: "Beginner" as Level, status: "curated" as ContentStatus, description: "DSA learning sequence, practice tasks, and authoritative references.", courseHref: "/courses/dsa/" },
  { name: "Python", category: "Python & data", level: "Beginner" as Level, status: "preview" as ContentStatus, description: "Readable programming basics, automation, data work, and beyond.", resource: "https://docs.python.org/3/tutorial/", pathSlug: "python-and-data-foundations" },
  { name: "Data analysis", category: "Python & data", level: "Beginner" as Level, status: "curated" as ContentStatus, description: "Ask useful questions, inspect data, and communicate what you find.", resource: "https://www.kaggle.com/learn" },
  { name: "AI foundations", category: "AI & machine learning", level: "Beginner" as Level, status: "preview" as ContentStatus, description: "Understand modern AI, its limits, evaluation, and responsible use.", resource: "https://huggingface.co/learn", pathSlug: "ai-foundations-and-applications" },
  { name: "AI applications", category: "AI & machine learning", level: "Intermediate" as Level, status: "preview" as ContentStatus, description: "Learn how models, prompts, data, tools, and evaluation fit together.", resource: "https://huggingface.co/learn", pathSlug: "ai-foundations-and-applications" },
  { name: "Databases & SQL", category: "Data & backend", level: "Beginner" as Level, status: "curated" as ContentStatus, description: "Model information, ask questions with SQL, and keep data consistent.", resource: "https://www.postgresql.org/docs/current/tutorial.html" },
  { name: "Backend & APIs", category: "Data & backend", level: "Intermediate" as Level, status: "coming-soon" as ContentStatus, description: "Create services that receive requests and return useful data." },
  { name: "Cloud & DevOps", category: "Infrastructure", level: "Intermediate" as Level, status: "curated" as ContentStatus, description: "Understand deployment, containers, automation, and cloud building blocks.", resource: "https://learn.microsoft.com/en-us/training/" },
  { name: "Cybersecurity foundations", category: "Infrastructure", level: "Beginner" as Level, status: "curated" as ContentStatus, description: "Learn defensive security, privacy, safe defaults, and threat awareness.", resource: "https://owasp.org/www-project-top-ten/" },
  { name: "Computer science", category: "Foundations", level: "Beginner" as Level, status: "curated" as ContentStatus, description: "Algorithms, operating systems, networks, and the ideas under the tools.", resource: "https://teachyourselfcs.com/" },
  { name: "Mobile development", category: "Build for people", level: "Intermediate" as Level, status: "coming-soon" as ContentStatus, description: "Plan and build responsive apps for phones and tablets." },
  { name: "Git & collaboration", category: "Foundations", level: "Beginner" as Level, status: "preview" as ContentStatus, description: "Keep a history of your work and collaborate with confidence.", resource: "https://git-scm.com/doc", pathSlug: "build-your-first-web-app" },
];

export const projects = [
  { slug: "personal-homepage", title: "A homepage that tells your story", pathSlug: "build-your-first-web-app", status: "complete" as ContentStatus, level: "Beginner", time: "2–4 hours", description: "Create a responsive personal homepage with a clear introduction, one project, and a way to get in touch.", skills: ["HTML", "CSS", "JavaScript", "Accessibility"], requirements: ["Use semantic headings and sections", "Adapt the layout for small screens", "Include one interactive detail", "Write a short README with a project description"], reflection: ["What part of the page are you most proud of?", "What did you change after testing on a smaller screen?"] },
  { slug: "data-story-preview", title: "Find a story in a small dataset", pathSlug: "python-and-data-foundations", status: "preview" as ContentStatus, level: "Beginner", time: "Coming soon", description: "Ask a clear question, inspect a small dataset, and explain one useful pattern.", skills: ["Python", "Data"], requirements: ["Choose a question", "Summarize the data", "Explain one finding"] , reflection: ["What surprised you?", "What would you collect next?"]},
  { slug: "ai-feature-map-preview", title: "Map a useful AI feature", pathSlug: "ai-foundations-and-applications", status: "preview" as ContentStatus, level: "Beginner", time: "Coming soon", description: "Describe where a model could help, what it should not decide, and how you would check its output.", skills: ["AI literacy", "Evaluation"], requirements: ["Name the user problem", "Describe the input and output", "Add a human check"] , reflection: ["What could go wrong?", "What evidence would build trust?"]},
];

export const statusLabels: Record<ContentStatus, string> = {
  complete: "Starter course", preview: "Preview", curated: "Curated resources", "coming-soon": "Coming soon",
};

export const getPath = (slug: string) => paths.find((path) => path.slug === slug);
export const getLesson = (slug: string) => lessons.find((lesson) => lesson.slug === slug);
export const getProject = (slug: string) => projects.find((project) => project.slug === slug);
