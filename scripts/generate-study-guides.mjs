import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const source = JSON.parse(readFileSync(join(root, "study-guides/guides.json"), "utf8"));
const stylesheet = readFileSync(join(root, "study-guides/print.css"), "utf8");
const outputDir = join(root, "public/study-guides");
mkdirSync(outputDir, { recursive: true });
mkdirSync(join(root, "content-library"), { recursive: true });
const chrome = process.env.CHROME_BIN || [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome",
].find(existsSync);
if (!chrome) throw new Error("Set CHROME_BIN to an installed Chrome or Chromium executable.");
const escape = (value = "") => String(value).replace(/[&<>"']/g, character => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[character]));

const catalog = [];
const paginationErrors = [];
for (const guide of source.guides) {
  const pages = guide.pages.map((page, index) => {
    const sections = page.sections.map(section =>
      "<section><h2>" + escape(section.heading) + "</h2>" +
      (section.paragraphs || []).map(text => "<p>" + escape(text) + "</p>").join("") +
      (section.bullets ? "<ul>" + section.bullets.map(text => "<li>" + escape(text) + "</li>").join("") + "</ul>" : "") +
      (section.code ? "<pre>" + escape(section.code) + "</pre>" : "") +
      (section.note ? '<div class="note">' + escape(section.note) + "</div>" : "") + "</section>"
    ).join("");
    const references = index === guide.pages.length - 1 ?
      "<h2>Read next · primary references</h2><ul class=\"references\">" +
      guide.references.map(reference => '<li><a href="' + escape(reference.url) + '">' + escape(reference.title) + '</a><span class="url">' + escape(reference.url) + "</span></li>").join("") +
      '</ul><p class="rights-note">Original OpenLearning explanations: <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Original code examples: <a href="https://opensource.org/license/mit">MIT</a>. This guide is not an excerpt from a textbook. External references retain their own terms. Links checked ' + escape(source.reviewedAt) + ".</p>" : "";
    return '<article class="page"><div class="brand"><strong>OpenLearning</strong><span>STUDY NOTES / ' + escape(guide.subject.toUpperCase()) +
      '</span></div><p class="label">' + escape(page.label) + "</p><h1>" + escape(page.title) + '</h1><p class="intro">' + escape(page.intro) + "</p>" + sections + references +
      '<footer><span>Original text: CC BY-SA 4.0 · Code: MIT · ' + escape(source.reviewedAt) + "</span><span>" + (index + 1) + " / " + guide.pages.length + "</span></footer></article>";
  }).join("");
  const html = '<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + escape(guide.title) + " · OpenLearning</title><style>" + stylesheet + "</style></head><body>" + pages + "</body></html>";
  const htmlPath = join(root, "study-guides", guide.courseId + ".html");
  const pdfPath = join(outputDir, guide.courseId + "-study-guide.pdf");
  writeFileSync(htmlPath, html);
  const profile = mkdtempSync(join(tmpdir(), "ol-guide-chrome-"));
  try {
    const result = spawnSync(chrome, ["--headless","--disable-gpu","--no-sandbox","--disable-extensions","--no-first-run","--no-pdf-header-footer","--user-data-dir=" + profile,"--print-to-pdf=" + pdfPath,pathToFileURL(htmlPath).href], {encoding:"utf8",timeout:45000});
    if (result.error || result.status !== 0 || !existsSync(pdfPath)) throw new Error("PDF creation failed for " + guide.courseId + ": " + (result.error?.message || result.stderr));
    const pdf = readFileSync(pdfPath);
    const pageCount = (pdf.toString("latin1").match(/\/Type\s*\/Page\b/g) || []).length;
    if (pageCount !== guide.pages.length) paginationErrors.push(guide.courseId + ": " + pageCount + " pages instead of " + guide.pages.length);
    catalog.push({ id: guide.courseId + "-study-guide", courseId: guide.courseId, title: guide.title, description: guide.description, href: "/study-guides/" + guide.courseId + "-study-guide.pdf", sourcePath: "study-guides/" + guide.courseId + ".html", license: "CC-BY-SA-4.0", codeLicense: "MIT", pages: pageCount });
    console.log(guide.courseId + ": " + pageCount + " pages, " + Math.round(pdf.length / 1024) + " KiB");
  } finally { rmSync(profile, {recursive:true,force:true}); }
}
writeFileSync(join(root, "content-library/study-guides.json"), JSON.stringify({schemaVersion:1,reviewedAt:source.reviewedAt,guides:catalog},null,2) + "\n");
if (paginationErrors.length) throw new Error("Fix overflowing source pages: " + paginationErrors.join("; "));
