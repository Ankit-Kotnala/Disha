# Implementation prompt: a focused learning workspace

Act as a product-minded learning designer, technical editor, and full-stack engineer working on OpenLearning. Improve the current Astro/GitHub Pages application, retaining its quiet search landing page, pale palette, rounded workspace, Google/account integration, and open-source contribution model.

## Outcome

Help a learner find a subject, understand the next useful step, read without distractions, test understanding, receive explanatory feedback, and return to saved progress. Expand subject coverage across enduring computing foundations and current technology through primary references and original teaching drafts. Clearly distinguish a learning plan, a community draft, and a reviewed published lesson.

## Research and collection

- Preserve the existing source registry and course data.
- Add C, JavaScript/TypeScript, React, Node.js, Rust, Go, computer architecture, compilers, containers/Kubernetes, DevOps/observability, distributed systems, data engineering, machine learning, generative AI, software testing, and computing history.
- Sequence prerequisites, concepts, examples, practice, and deeper references. Historical material explains how ideas developed; evolving material links current official documentation and carries a review date. Avoid claiming that every possible technology is covered.
- Write original explanations and questions. Retain author/publisher links and resource rights notes. Existing original PDF guides remain available.

## Course discovery

- One searchable catalog with subject/category and readiness filters, clear reading and practice counts, and descriptive rows.
- Keep guided courses recognizable. Subject libraries expose starter chapters, MCQs, module plans, PDFs, and references.
- Provide a direct start/continue action when reading is available, and a useful reference/practice path when a course is still being authored.

## Reading experience

- Use a constrained reading column, comfortable line height, clear headings, and accessible contrast.
- Keep chapter and section navigation on the left, with a compact mobile contents control.
- Add previous/next reading links, a deliberate focus mode, and reading completion that uses the existing guest/account progress store.
- Give course libraries a visible path between reading, practice, syllabus, and references. Avoid long undifferentiated dumps of links or outlines.
- Preserve the existing route fade and circular loader. Prevent headings from moving underneath the header, preserve anchor offsets, and respect reduced motion.

## Practice experience

- Build an original MCQ bank across the subject library, with a topic, difficulty, four plausible options, one correct answer, explanation, and primary references per question.
- Use native labeled radio controls, keyboard operation, explicit Check answer, feedback after submission, next/previous controls, and clear score/progress.
- Let learners choose a subject and difficulty, review missed questions, and retry. Do not reveal the correct answer before submission or count retries repeatedly as new mastered questions.
- Save successful question completions using the existing progress model; keep a current practice session in per-account browser storage and report storage limitations honestly.
- Make practice accessible from the main Practice navigation, individual courses, and reading pages. Do not require payment or sign-in to practise.

## Storage and review

- Keep Git-backed content as the reviewable source of truth and static HTML as the public delivery format.
- Extend validation and the idempotent MongoDB importer to the question bank. Use dedicated learning collections, preserve account/progress records, and verify content after import.
- Document counts as an inventory, not as a promise that all lesson plans are finished courses. Keep draft status visible in the product.

## Acceptance checks

Validate source IDs, course associations, option uniqueness, answer keys, explanations, references, and PDF paths. Run application/server tests and the production build under /OpenLearning/. Exercise catalog filtering, a full MCQ session, wrong/correct feedback, retry, saved progress, account isolation, reading completion, focus mode, keyboard controls, mobile navigation, and direct page entry. Inspect representative desktop and mobile screens. Finish with a factual inventory, import receipt, and clear deployment status.
