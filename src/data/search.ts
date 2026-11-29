import { getPath, lessons, paths, topics } from "./learning";

// Keep the full search page and the landing-page suggestions in sync as the library grows.
export const searchEntries = [
  ...lessons.map((lesson) => ({
    title: lesson.title,
    description: lesson.summary,
    type: "Lesson",
    href: `/learn/${lesson.slug}/`,
    context: getPath(lesson.pathSlug)?.title ?? "Lesson",
    external: false,
    search: [lesson.title, lesson.summary, lesson.prerequisite, ...(lesson.objectives ?? []), getPath(lesson.pathSlug)?.title, ...lesson.sections.flatMap((section) => [section.heading, ...(Array.isArray(section.body) ? section.body : [section.body])])].join(" ").toLowerCase(),
  })),
  ...paths.map((path) => ({
    title: path.title,
    description: path.description,
    type: "Course",
    href: `/paths/${path.slug}/`,
    context: path.status === "preview" ? "Preview course" : "Starter course",
    external: false,
    search: `${path.title} ${path.category} ${path.description} ${path.skills.join(" ")}`.toLowerCase(),
  })),
  ...topics.map((topic) => ({
    title: topic.name,
    description: topic.description,
    type: "Topic",
    href: topic.pathSlug ? `/paths/${topic.pathSlug}/` : topic.resource ?? "/contribute/",
    context: topic.pathSlug ? topic.category : topic.resource ? "External resource" : "Coming soon · suggest this topic",
    external: !topic.pathSlug && Boolean(topic.resource),
    search: `${topic.name} ${topic.category} ${topic.description}`.toLowerCase(),
  })),
];
