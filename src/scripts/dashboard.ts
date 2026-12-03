import { clearProgress, readProgress, restoreProgressBackup } from "./progress";
import { siteUrl } from "../utils/paths";
import { onPageLoad } from "../utils/page-lifecycle";
import { readSession } from "./auth-state";
import { readSyncStatus } from "./cloud-sync";
import { bindSyncControls } from "./sync-ui";

type DashboardModel = {
  paths: { slug: string; title: string; lessonSlugs: string[]; projectSlug: string; status: string }[];
  lessons: { slug: string; title: string; duration: string; pathSlug: string; href?: string }[];
  libraries: { id: string; title: string; chapters: { id: string; title: string; href: string }[]; questions: string[] }[];
  projects: { slug: string; title: string }[];
};

onPageLoad((signal) => {
const modelElement = document.querySelector<HTMLScriptElement>("[data-dashboard-model]");
const root = document.querySelector<HTMLElement>("[data-dashboard]");
const gate = document.querySelector<HTMLElement>("[data-dashboard-gate]");
if (modelElement && root) {
  bindSyncControls(root, signal);
  const model = JSON.parse(modelElement.textContent ?? "{}") as DashboardModel;
  const byLesson = new Map(model.lessons.map((lesson) => [lesson.slug, lesson]));
  const byProject = new Map(model.projects.map((project) => [project.slug, project]));

  const appendLink = (container: HTMLElement, href: string, label: string, meta = "") => {
    const row = document.createElement("a");
    row.className = "saved-item";
    row.href = siteUrl(href);
    const title = document.createElement("strong");
    title.textContent = label;
    row.append(title);
    if (meta) {
      const detail = document.createElement("span");
      detail.textContent = meta;
      row.append(detail);
    }
    container.append(row);
  };

  const showEmpty = (container: HTMLElement, title: string, description: string, href: string, linkLabel: string) => {
    const wrapper = document.createElement("div");
    wrapper.className = "dashboard-empty";
    const strong = document.createElement("strong");
    strong.textContent = title;
    const p = document.createElement("p");
    p.textContent = description;
    const a = document.createElement("a");
    a.className = "text-link";
    a.href = siteUrl(href);
    a.textContent = linkLabel;
    wrapper.append(strong, p, a);
    container.replaceChildren(wrapper);
  };

  const render = () => {
    const signedIn = Boolean(readSession()) && readSyncStatus() !== "expired";
    root.hidden = !signedIn;
    if (gate) gate.hidden = signedIn;
    if (!signedIn) return;
    const progress = readProgress();
    const saveNote = root.querySelector<HTMLElement>("[data-current-save]");
    if (saveNote) saveNote.textContent = readSession() ? "Account progress" : "Stored on this device";
    const lastLesson = progress.lastLesson ? byLesson.get(progress.lastLesson) : undefined;
    const inferredPath = (lastLesson && model.paths.find((path) => path.slug === lastLesson.pathSlug))
      ?? [...progress.startedPaths].reverse().map((slug) => model.paths.find((path) => path.slug === slug)).find(Boolean)
      ?? [...progress.completedLessons].reverse().map((slug) => {
        const lesson = byLesson.get(slug);
        return lesson ? model.paths.find((path) => path.slug === lesson.pathSlug) : undefined;
      }).find(Boolean);
    const rememberedLibrary = model.libraries.find(course => course.id === progress.lastLibraryCourse);
    const latestChapter = [...progress.completedLessons].reverse().find(id => id.startsWith('chapter-'));
    const inferredLibrary = model.libraries.find(course => course.chapters.some(chapter => chapter.id === latestChapter))
      ?? model.libraries.find(course => course.questions.some(id=>progress.completedChallenges.includes(id)));
    const currentPath = progress.lastLearningKind === 'library' ? undefined : inferredPath;
    const currentLibrary = progress.lastLearningKind === 'library' ? rememberedLibrary ?? inferredLibrary : currentPath ? undefined : inferredLibrary;

    const title = root.querySelector<HTMLElement>("[data-current-title]");
    const description = root.querySelector<HTMLElement>("[data-current-description]");
    const link = root.querySelector<HTMLAnchorElement>("[data-current-link]");
    const label = root.querySelector<HTMLElement>("[data-current-label]");
    const progressBox = root.querySelector<HTMLElement>("[data-current-progress]");
    const fill = root.querySelector<HTMLElement>("[data-current-fill]");
    const track = root.querySelector<HTMLElement>("[data-current-track]");
    const percentText = root.querySelector<HTMLElement>("[data-current-percent]");
    const countText = root.querySelector<HTMLElement>("[data-current-count]");

    const completedCount = currentPath?.lessonSlugs.filter((slug) => progress.completedLessons.includes(slug)).length ?? 0;
    const nextLesson = currentPath?.lessonSlugs.find((slug) => !progress.completedLessons.includes(slug));
    const rememberedPathLesson = currentPath ? progress.pathProgress[currentPath.slug] : undefined;
    const resumePathLesson = rememberedPathLesson && currentPath?.lessonSlugs.includes(rememberedPathLesson) && !progress.completedLessons.includes(rememberedPathLesson)
      ? byLesson.get(rememberedPathLesson)
      : undefined;
    const shouldResumeLast = Boolean(lastLesson && currentPath?.lessonSlugs.includes(lastLesson.slug) && !progress.completedLessons.includes(lastLesson.slug));
    const lessonToResume = resumePathLesson ?? (shouldResumeLast ? lastLesson : nextLesson ? byLesson.get(nextLesson) : undefined);
    const percent = currentPath ? Math.round((completedCount / Math.max(1, currentPath.lessonSlugs.length)) * 100) : 0;
    if (currentPath) {
      if (title) title.textContent = currentPath.title;
      if (label) label.textContent = "YOUR CURRENT COURSE";
      if (description) description.textContent = lessonToResume ? `Continue with “${lessonToResume.title}”.` : currentPath.status === "preview" ? "You’ve read the available preview. More lessons can be added by the community." : "You’ve completed the lessons. The project is your next step.";
      if (link) {
        link.href = siteUrl(lessonToResume ? `/learn/${lessonToResume.slug}/` : currentPath.status === "preview" ? `/paths/${currentPath.slug}/` : `/projects/${currentPath.projectSlug}/`);
        link.textContent = lessonToResume ? "Continue learning" : currentPath.status === "preview" ? "View course" : "Open course project";
      }
      if (progressBox) progressBox.hidden = false;
      if (fill) fill.style.width = `${percent}%`;
      if (track) track.setAttribute("aria-valuenow", String(percent));
      if (percentText) percentText.textContent = `${percent}%`;
      if (countText) countText.textContent = `${completedCount} of ${currentPath.lessonSlugs.length} lessons`;
    } else if (currentLibrary) {
      const read = currentLibrary.chapters.filter(chapter=>progress.completedLessons.includes(chapter.id)).length;
      const next = currentLibrary.chapters.find(chapter=>!progress.completedLessons.includes(chapter.id));
      const rememberedId = progress.libraryProgress[currentLibrary.id];
      const remembered = currentLibrary.chapters.find(chapter => chapter.id === `chapter-${rememberedId}`);
      const resume = remembered && !progress.completedLessons.includes(remembered.id) ? remembered : undefined;
      const target = resume ?? next ?? remembered ?? currentLibrary.chapters[0];
      const percentage = Math.round(read / Math.max(1,currentLibrary.chapters.length) * 100);
      if (title) title.textContent = currentLibrary.title;
      if (label) label.textContent = 'YOUR SUBJECT LIBRARY';
      if (description) description.textContent = target ? `Continue with “${target.title}”.` : 'You’ve read the available lessons. Put the concepts into practice.';
      if (link) { link.href = siteUrl(target?.href ?? `/practice/?course=${currentLibrary.id}`); link.textContent = target ? 'Resume course' : 'Practise questions'; }
      if (progressBox) progressBox.hidden = false;
      if (fill) fill.style.width = percentage + '%';
      if (track) track.setAttribute('aria-valuenow',String(percentage));
      if (percentText) percentText.textContent = percentage + '%';
      if (countText) countText.textContent = `${read} of ${currentLibrary.chapters.length} lessons`;
    } else {
      if (title) title.textContent = "Choose your first course.";
      if (label) label.textContent = "READY WHEN YOU ARE";
      if (description) description.textContent = "Start with a small goal and build your knowledge one lesson at a time.";
      if (link) { link.href = siteUrl("/paths/"); link.textContent = "Browse courses"; }
      if (progressBox) progressBox.hidden = true;
    }

    const countLessons = root.querySelector<HTMLElement>("[data-count-lessons]");
    const countChallenges = root.querySelector<HTMLElement>("[data-count-challenges]");
    const countProjects = root.querySelector<HTMLElement>("[data-count-projects]");
    if (countLessons) countLessons.textContent = String(progress.completedLessons.filter((slug) => byLesson.has(slug)).length);
    if (countChallenges) countChallenges.textContent = String(progress.completedChallenges.length);
    if (countProjects) countProjects.textContent = String(progress.completedProjects.filter((slug) => byProject.has(slug)).length);

    const savedList = root.querySelector<HTMLElement>("[data-saved-list]");
    if (savedList) {
      const saved = progress.savedLessons.map((slug) => byLesson.get(slug)).filter((lesson): lesson is NonNullable<typeof lesson> => Boolean(lesson));
      if (saved.length) {
        savedList.replaceChildren();
        saved.forEach((lesson) => appendLink(savedList, lesson.href ?? `/learn/${lesson.slug}/`, lesson.title, lesson.duration));
      } else showEmpty(savedList, "Nothing saved yet.", "Bookmark a lesson and it will be waiting here.", "/paths/", "Browse courses");
    }

    const completedList = root.querySelector<HTMLElement>("[data-completed-list]");
    if (completedList) {
      const completed = [...progress.completedLessons].reverse().map((slug) => byLesson.get(slug)).filter((lesson): lesson is NonNullable<typeof lesson> => Boolean(lesson));
      if (completed.length) {
        completedList.replaceChildren();
        completed.slice(0, 5).forEach((lesson) => appendLink(completedList, lesson.href ?? `/learn/${lesson.slug}/`, lesson.title, "Completed"));
      } else showEmpty(completedList, "Your first checkpoint is waiting.", "Mark a lesson complete to see it here.", "/paths/", "Choose a course");
    }

    const projectList = root.querySelector<HTMLElement>("[data-project-list]");
    if (projectList) {
      const completed = progress.completedProjects.map((slug) => byProject.get(slug)).filter((project): project is NonNullable<typeof project> => Boolean(project));
      if (completed.length) {
        projectList.replaceChildren();
        completed.forEach((project) => appendLink(projectList, `/projects/${project.slug}/`, project.title, "Completed"));
      } else showEmpty(projectList, "Your project work starts here.", "Use a project brief to bring several lessons together.", "/projects/", "Browse project briefs");
    }
  };

  const status = root.querySelector<HTMLElement>("[data-backup-status]");
  root.querySelector<HTMLButtonElement>("[data-export-progress]")?.addEventListener("click", () => {
    const payload = { app: "openlearning", version: 1, exportedAt: new Date().toISOString(), progress: readProgress() };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "openlearning-progress.json";
    anchor.click();
    URL.revokeObjectURL(url);
    if (status) status.textContent = "Backup downloaded. Keep the file somewhere you can find it.";
  });

  root.querySelector<HTMLInputElement>("[data-import-progress]")?.addEventListener("change", async (event) => {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const restored = restoreProgressBackup(JSON.parse(await file.text()) as unknown);
      if (status) status.textContent = restored ? "Backup restored in this browser." : "This file is not an OpenLearning progress backup.";
    } catch {
      if (status) status.textContent = "The selected file could not be read as a progress backup.";
    }
    input.value = "";
  });

  root.querySelector<HTMLButtonElement>("[data-reset-progress]")?.addEventListener("click", () => {
    const message = readSession() ? "Clear your account progress? This will sync to your account." : "Clear OpenLearning progress saved in this browser?";
    if (window.confirm(message)) clearProgress();
  });
  window.addEventListener("dishastack:progress-change", render, { signal });
  window.addEventListener("storage", render, { signal });
  window.addEventListener("openlearning:session-change", render, { signal });
  window.addEventListener("openlearning:sync-change", render, { signal });
  render();
}
});
