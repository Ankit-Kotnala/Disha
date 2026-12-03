import { getPath, lessons, paths, topics } from "./learning";
import { curriculumCourses, starterChapters, studyGuides } from './library';

// Keep the full search page and the landing-page suggestions in sync as the library grows.
export const searchEntries = [
  {title:'Study guides',description:'Illustrated technology books with worked examples, exercises, solutions, and video references.',type:'Library',href:'/study-guides/',context:'Read online or download PDF',external:false,search:'study guides pdf books illustrated diagrams offline download notes'},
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
    href: topic.courseHref ?? (topic.pathSlug ? `/paths/${topic.pathSlug}/` : topic.resource ?? "/contribute/"),
    context: topic.courseHref ? 'Learning library' : topic.pathSlug ? topic.category : topic.resource ? "External resource" : "Coming soon · suggest this topic",
    external: !topic.courseHref && !topic.pathSlug && Boolean(topic.resource),
    search: `${topic.name} ${topic.category} ${topic.description}`.toLowerCase(),
  })),
  ...curriculumCourses.map(course => ({ title: course.title, description: course.description, type: 'Library', href: `/courses/${course.id}/`, context: 'Curriculum & references', external: false, search: [course.title,course.description, ...course.modules.flatMap(module => module.lessons.map(lesson => lesson.title))].join(' ').toLowerCase() })),
  ...curriculumCourses.flatMap(course => course.modules.flatMap(module => module.lessons.map(lesson => {
    const chapter = starterChapters.find(item => item.courseId === course.id && item.id === lesson.id);
    const description = chapter?.summary ?? lesson.practice;
    return {
      title: lesson.title,
      description,
      type: chapter ? 'Chapter' : 'Course lesson',
      href: `/courses/${course.id}/${lesson.id}/`,
      context: `${course.title} · ${module.title}`,
      external: false,
      search: [course.title, module.title, lesson.title, description, ...lesson.objectives, lesson.practice].join(' ').toLowerCase(),
    };
  }))),
  ...studyGuides.map(guide => ({ title: guide.title, description: guide.description, type: 'PDF', href: guide.href, context: 'Downloadable study guide', external: false, search: [guide.title,guide.courseId,'pdf study guide notes download'].join(' ').toLowerCase() })),
];
