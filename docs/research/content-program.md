# OpenLearning content program

This is a maintained publishing plan, not a claim to cover every technology or to have completed every planned lesson. Read the [platform research](platform-analysis.md) for observed patterns and source links. Run `npm run library:check` for the current inventory.

## What learners receive

The platform has three complementary paths into a subject:

1. **Guided lessons**: the existing Python, web, and AI lessons, with progress, checks, exercises, and contributor links.
2. **Subject libraries**: original starter chapters, downloadable study guides, and verified references for the broader curriculum. Community drafts are labeled as such. Every original chapter can be improved through a pull request.
3. **Learning sequences**: sequenced module outlines with objectives, a practice task, and a primary reference. Planned topics never masquerade as finished lessons or link to an empty lesson page.

Keep the landing page focused on search. Course discovery uses the existing topic and course lists. A subject library groups **Start reading**, **Study guides**, **Learning sequence**, and **Books & references**. Original articles use a left navigation column and section anchors; mobile layouts keep these links readable without narrowing the article.

## Curriculum scope and order

The registry covers 29 subjects, from programming and classical computer science through modern frameworks, cloud infrastructure, data engineering, machine learning, and generative AI. Each course records prerequisites, outcomes, modules, objectives, practice tasks, and primary references in `content-library/curriculum.json`. See the [generated inventory](library-inventory.md) and [expansion evidence](knowledge-expansion.md) for the exact scope and remaining gaps.

- **Programming foundations**: Python or Java/C++, then control flow, functions, collections, debugging, tests, files, and small projects. Teach OOP with examples across languages, and explain composition and interfaces alongside inheritance.
- **Computer science foundations**: DSA, networks, and operating systems. Connect complexity to measured workloads; connect processes, memory, and sockets to code learners can inspect.
- **Building services**: SQL and web foundations, then APIs, state, security, and deployment. Teach data integrity and failure handling before large architecture diagrams.
- **Architecture and cloud**: system design after foundational programming, data, and networks. AWS follows the same ideas through identity, VPCs, compute, storage, observability, and cost-aware operations.

These are branching prerequisites, not mandatory gates. Learners can open any topic. Course pages should explain helpful background and link to it.

## Standard lesson format

Each promoted lesson should contain:

1. A concrete goal and helpful prior knowledge.
2. A short explanation of one idea, with meaningful headings.
3. A worked example, setup instructions, and expected output where appropriate.
4. A misconception or failure case, explaining why it happens.
5. A knowledge check with explanatory feedback.
6. A practical task, progressive hints, and an example solution.
7. A recap, next lesson, references, review date, and contributor credits.

Show code in copyable blocks. Do not promise that a code block runs in the browser unless a real runtime is connected. Large diagrams, long outputs, optional depth, and solutions belong behind deliberate controls or further-reading links.

## Free access and reading material

Core explanations, practice prompts, references, progress, and original PDF guides remain readable without payment. Sign-in adds account sync. AWS reading is free; a cloud-provider resource is not automatically free. Any future live cloud lab must explain account requirements, potential charges, cleanup steps, and a local or conceptual alternative before a learner starts it.

Study books provide a substantial first pass through eight subjects. They include connected explanations, original diagrams, code and worked examples, exercises with solutions, assessments, glossaries, primary references, and selected video links. Each states its scope and version assumptions. The repository keeps editable structured sources and a reproducible PDF/HTML generator; source and artifact checks run before publication. PDF links preserve the GitHub Pages base path and remain static files. See [the authoring prompt](deep-study-guide-brief.md) and [book production instructions](../../study-guides/README.md).

Third-party books remain at their author/publisher URLs unless explicit distribution permission and attribution requirements have been checked. The resource registry records rights separately for each title. Free-to-read, open-source, noncommercial-only, and public-domain are different states. In particular, OSTEP's authors request that instructors link their chapters instead of copying them locally. Original OpenLearning material follows `CONTENT_LICENSE.md`; that license does not relicense external books.

## Editorial pipeline

**Research → outline → original draft → technical review → learner review → published lesson → maintenance.**

- Research records the primary references and concrete learning outcomes.
- A draft is useful teaching text but does not imply technical or learner review is complete.
- Technical review runs examples, checks quiz answers, verifies versions, and validates external references.
- Learner review checks prerequisites, reading flow, unclear jargon, keyboard navigation, and small screens.
- Publication promotes a draft into the established lesson system, adds progress and next/previous links, and updates the course status honestly.
- Maintenance responds to corrections and checks fast-changing sources such as AWS more frequently than stable foundational topics.

Publish programming and CS foundations first, then deeper projects, then advanced distributed systems and cloud labs. Prefer a coherent sequence of reviewed lessons over a large count of thin pages. Retain contributor names through promotion and credit substantive edits on the lesson.

## Storage and delivery

Git-backed JSON and lesson files are the reviewable source of truth. Astro builds the public site into static HTML for GitHub Pages. MongoDB stores a searchable editorial copy of the curriculum, drafts, source registry, and PDF metadata; the public reading experience does not depend on a database request on every visit.

The importer creates only these collections in `openlearning`:

- `learning_courses`
- `learning_lesson_plans`
- `learning_lesson_drafts`
- `learning_resources`
- `learning_study_guides`
- `learning_study_books`
- `learning_questions`
- `learning_imports`

It upserts stable IDs, records source hashes and import provenance, verifies the imported IDs, and never deletes records or modifies users, sessions, or progress. PDF binaries stay in static storage; MongoDB stores their metadata and relative URLs. A later editorial tool can export approved changes back into a pull request, preserving the open-source review process.

## Quality checks and future work

Run the library validator, application tests, type checks, and static build before publishing. Check PDFs for usable links, pagination, and small text. Review the new routes under `/OpenLearning/`, including direct entry, search, keyboard navigation, downloads, and narrow screens.

Future work includes full lesson conversion for each roadmap, more reviewed exercises, runnable programming sandboxes, and a contributor-facing editorial queue. These features are planned; the initial resource collection does not claim to implement them.

The [learning experience brief](learning-experience-brief.md) describes the implemented reading and practice workflow. Current attempts, filters, and question position save in browser storage separately for guests and each signed-in account. Correct MCQ completion and read chapters also use the existing progress service; the complete attempt history is not a cross-device assessment record.
