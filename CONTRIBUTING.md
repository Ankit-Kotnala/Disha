# Contributing to OpenLearning

OpenLearning is a place to learn together. A clearer sentence, a working example, a correction, or a new explanation can all help. You do not have to be an expert to contribute.

Please be welcoming and constructive. Explain your reasoning, be open to questions and review, and respect other contributors. Do not include personal information, secrets, or material you do not have permission to share.

## Suggest an improvement

Use **Suggest an improvement** on a lesson to open a GitHub issue with the lesson identified, or [open an issue](https://github.com/Ankit-Kotnala/OpenLearning/issues/new) for a new topic, a site problem, or an idea. Describe what you expected and what would help. A suggestion does not require code.

## Improve a lesson on GitHub

1. Open a lesson and select **Edit this lesson**. GitHub opens its source file. If prompted, fork the repository.
2. Make your change. Each lesson has its own file in `src/content/lessons/`.
3. If you would like to be credited, add your name and GitHub handle to the lesson's `contributors` array. Preserve the existing names. Add yourself only once per lesson:

   ```ts
   contributors: [
     { name: "Your name", github: "your-github-handle" },
   ],
   ```

4. Propose the change and open a pull request against `main`. Explain what changed and link the related issue if there is one.
5. Respond to review. Pull requests run the project checks and build on GitHub. Once the change is merged and the site is rebuilt and published, the lesson shows its contributors, and the contributor directory lists the lessons each person helped improve.

Lesson credit is maintained in lesson files; it is not automatically imported from GitHub. People who prefer not to be listed can omit their name. All merged changes remain in the repository's Git history.

## Add a lesson

1. Fork and clone the repository. Use Node.js 22.22 or newer and run `npm install`.
2. Create `src/content/lessons/<slug>.ts`. Use a short, unique, lowercase, hyphenated slug matching the file name. Export one typed lesson, using an existing file as a starting point:

   ```ts
   import type { Lesson } from "../../data/learning";

   const lesson: Lesson = {
     slug: "a-clear-topic",
     pathSlug: "build-your-first-web-app",
     title: "A clear topic",
     duration: "15 min",
     summary: "A short description of what the lesson explains.",
     sections: [
       {
         heading: "The idea",
         body: ["Start with a clear explanation.", "Add as much context as the reader needs."],
         code: { language: "js", label: "A small example", source: "console.log('Hello');" },
       },
     ],
     contributors: [{ name: "Your name", github: "your-github-handle" }],
     sources: [{ label: "A useful reference", url: "https://example.com/" }],
   };

   export default lesson;
   ```

3. Add the slug to the correct path's `lessonSlugs` in `src/data/learning.ts`, in the order it should appear. Update the path's duration or preview description if the change affects them. A new topic or course can be proposed in an issue first.
4. Run `npm run check` and `npm run build`. Use `npm run dev` to review the lesson in a browser.
5. Open a pull request describing your change. Include links to primary sources when they support a factual claim, and explain or test code examples.

## Announce new learning material

When a substantial addition is published—such as a new chapter, practice set, project, or study guide—add a release note to `src/data/content-updates.ts` in the same pull request. Give it a permanent unique ID, the course ID, a short title and summary, the internal course or topic path, and the publication date (`YYYY-MM-DD`). The deployed site shows that note to learners who follow the course. Avoid announcements for routine typo or wording fixes.

Learners can follow a course from its overview page. Their followed courses and read/unread state are stored in their existing account record, so this feature does not add another MongoDB collection. Signed-out preferences stay in that browser; they sync to the account after sign-in.

Lessons can have any number of sections and paragraphs. Put an optional code example on each section using `code`; a top-level `code` field is also available. Objectives, prerequisites, sources, checks, and exercises are optional. Existing lessons demonstrate the optional `check` and `exercise` shapes. There is no required lesson length or locked reading order. The build checks lesson filenames and course references, checks answer indexes, and rejects duplicate or invalid contributor handles.

## Local development

```sh
npm install
npm run dev
npm run check
npm run build
```

The dev command prints a local address. The site is generated as static files in `dist/`; learner progress is saved in the browser.

## Licenses and attribution

Original software and code examples are submitted under the [MIT License](LICENSE). Original learning text, questions, exercises, and project briefs are submitted under [CC BY-SA 4.0](CONTENT_LICENSE.md). By submitting a contribution, you agree to license your contribution under the applicable terms. Link and credit any compatible third-party material, and do not paste copyrighted material without permission.
