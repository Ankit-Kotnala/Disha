# Learning library registry

This directory stores original curriculum plans, original draft chapters, an external reference catalog, and study-guide metadata. Plans and drafts retain their explicit editorial status. See [the content program](../docs/research/content-program.md) and [the research report](../docs/research/platform-analysis.md).

- `curriculum.json`: course prerequisites/outcomes and module/lesson plans.
- `lesson-drafts.json`: original starter chapters awaiting review.
- `resources.json`: authoritative external references, including book rights notes.
- `study-guides.json`: downloadable original PDFs and editable source locations.
- `questions.json`: original MCQs, stable answer IDs, explanations, difficulty, primary sources, and review status.
- `question-expansions.json`: compact authored question packs. The shared question-bank helper expands these into the same question records used by the site and MongoDB importer.

Original instructional text follows [CC BY-SA 4.0](../CONTENT_LICENSE.md). Third-party resources retain their own licenses; the catalog grants no additional rights to mirror them.

## Validate and import

```sh
npm run library:check
npm run import-library --prefix server
npm run import-library --prefix server -- --apply
```

The first importer command is a dry run. The apply command reads `MONGODB_URI` privately from `server/.env` or the process environment and upserts the registry into dedicated `learning_*` collections in the `openlearning` database. It verifies the imported IDs and prints counts only. It does not delete data or change accounts/progress. Re-running it updates the same IDs. Import errors return a nonzero status and should be fixed before publication.

Keep canonical edits in these source files, then import again. PDFs are stored under `public/study-guides`, not as database binaries. The application renders the registry at build time, so reading remains fast and works on GitHub Pages even if MongoDB is temporarily unavailable.

The reading desk supports chapter/section navigation, text size, focus mode, and explicit chapter completion. Practice is one question at a time, with subject/difficulty filters, feedback after checking, retries, and a missed-question view. The question bank combines the original records with course-specific authored packs; each added question carries a linked reference, explanation, and stable generated ID. Attempts stay in account-isolated browser storage; successful questions and chapter completion use the existing account progress sync. The current attempt itself does not yet sync between devices.

Study books are authored in `study-guides/books/*.json` and rendered into PDF and responsive HTML with `npm run guides:generate`. The catalog records actual content/page metrics and source, render, and PDF hashes. `npm run guides:check` verifies that committed artifacts match their sources. Full structured book records are also imported into `learning_study_books`; the public reading experience remains static.

MongoDB stores each source record in a canonical `content` object, with query fields and provenance alongside it. A re-import replaces that object and reads it back for equality verification; it preserves unrelated document fields and never removes records that disappeared from a source file. Retiring content requires a separate reviewed change.

The import is resumable rather than a transaction across collections. A failed run can leave some collections updated; fix the reported issue and re-run it. The successful receipt is recorded only after all imported content has been read back and verified.

To add a reference, use an author, publisher, standards body, or official project page; provide an HTTPS URL, subject IDs, and a plain-language rights note. A book being readable online does not itself permit local redistribution. To add a chapter, write your own explanation, name the prerequisites, include an exercise and solution, and cite the references used to verify it. Do not paste platform articles or a textbook chapter into the registry.
