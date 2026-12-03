import type { APIRoute } from "astro";
import { curriculumCourses, studyGuides } from "../data/library";
import { lessons, paths, projects } from "../data/learning";
import { canonicalUrl } from "../utils/seo";

export const prerender = true;

const publicPages = [
  "/",
  "/about/",
  "/topics/",
  "/paths/",
  "/practice/",
  "/projects/",
  "/contributors/",
  "/contribute/",
  "/study-guides/",
];

const contentPages = [
  ...paths.map((path) => `/paths/${path.slug}/`),
  ...lessons.map((lesson) => `/learn/${lesson.slug}/`),
  ...projects.map((project) => `/projects/${project.slug}/`),
  ...studyGuides.flatMap((guide) => guide.htmlHref ? [guide.htmlHref] : []),
  ...curriculumCourses.flatMap((course) => [
    `/courses/${course.id}/`,
    ...course.modules.flatMap((module) => module.lessons.map((lesson) => `/courses/${course.id}/${lesson.id}/`)),
  ]),
];

const escapeXml = (value: string) => value
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&apos;");

export const GET: APIRoute = () => {
  const locations = [...new Set([...publicPages, ...contentPages])]
    .map((path) => `  <url><loc>${escapeXml(canonicalUrl(path))}</loc></url>`)
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${locations}\n</urlset>\n`;

  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
