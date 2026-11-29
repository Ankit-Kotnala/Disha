import { readProgress } from "./progress";
import { siteUrl } from "../utils/paths";

type HomeModel = {
  paths: { slug: string; title: string; lessonSlugs: string[]; projectSlug: string; status: string }[];
  lessons: { slug: string; title: string; duration: string; pathSlug: string }[];
};

const root = document.querySelector<HTMLElement>("[data-home-resume]");
const modelElement = document.querySelector<HTMLScriptElement>("[data-home-model]");
if (root && modelElement) {
  const model = JSON.parse(modelElement.textContent ?? "{}") as HomeModel;
  const lessonBySlug = new Map(model.lessons.map((lesson) => [lesson.slug, lesson]));
  const render = () => {
    const progress = readProgress();
    const savedLesson = progress.lastLesson ? lessonBySlug.get(progress.lastLesson) : undefined;
    const course = (savedLesson && model.paths.find((item) => item.slug === savedLesson.pathSlug))
      ?? [...progress.startedPaths].reverse().map((slug) => model.paths.find((item) => item.slug === slug)).find(Boolean);
    const title = root.querySelector<HTMLElement>("[data-resume-title]");
    const description = root.querySelector<HTMLElement>("[data-resume-description]");
    const link = root.querySelector<HTMLAnchorElement>("[data-resume-link]");
    const kicker = root.querySelector<HTMLElement>("[data-resume-kicker]");
    const meta = root.querySelector<HTMLElement>("[data-resume-meta]");
    const progressWrap = root.querySelector<HTMLElement>("[data-resume-progress]");
    const fill = root.querySelector<HTMLElement>("[data-resume-progress-fill]");

    if (!course) {
      if (title) title.textContent = "Pick up where you left off";
      if (description) description.textContent = "Choose a course and your current lesson will be ready here next time.";
      if (link) { link.href = siteUrl("/dashboard/"); link.textContent = "My learning"; }
      if (kicker) kicker.textContent = "YOUR LEARNING";
      if (meta) meta.textContent = "Saved in this browser";
      if (progressWrap) progressWrap.hidden = true;
      return;
    }

    const completed = course.lessonSlugs.filter((slug) => progress.completedLessons.includes(slug)).length;
    const currentSlug = savedLesson && course.lessonSlugs.includes(savedLesson.slug) && !progress.completedLessons.includes(savedLesson.slug)
      ? savedLesson.slug
      : course.lessonSlugs.find((slug) => !progress.completedLessons.includes(slug));
    const currentLesson = currentSlug ? lessonBySlug.get(currentSlug) : undefined;
    if (title) title.textContent = course.title;
    if (description) description.textContent = currentLesson ? `Continue with “${currentLesson.title}”.` : course.status === "preview" ? "You’ve read the available preview. More lessons can be added by the community." : "You’ve finished the lessons. The project is your next step.";
    if (link) {
      link.href = siteUrl(currentLesson ? `/learn/${currentLesson.slug}/` : course.status === "preview" ? `/paths/${course.slug}/` : `/projects/${course.projectSlug}/`);
      link.textContent = currentLesson ? "Continue lesson" : course.status === "preview" ? "View course" : "Open project";
    }
    if (kicker) kicker.textContent = "CONTINUE LEARNING";
    if (meta) meta.textContent = `${completed} of ${course.lessonSlugs.length} lessons complete`;
    if (progressWrap) progressWrap.hidden = false;
    if (fill) fill.style.width = `${Math.round((completed / Math.max(course.lessonSlugs.length, 1)) * 100)}%`;
  };

  render();
  window.addEventListener("dishastack:progress-change", render);
  window.addEventListener("storage", render);
}
