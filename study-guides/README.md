# OpenLearning in depth study books

Eight original illustrated books provide a coherent first pass through Python, Java, modern C++, AWS, system design, object-oriented design, computer networks, and operating systems. Each includes clear scope and prerequisites, a connected chapter sequence, original diagrams, worked examples, exercises with hints and a separate solution manual, final knowledge checks with explanations, a glossary, primary references, selected video/course links, and OpenLearning course/practice links.

The source of truth is `books/<subject>.json`. `guides.json` lists the book collection; `print.css` controls the shared reading and print design. The previous four-page revision-note content has been replaced. The generated `<subject>.html` files are reading/print artifacts, not the files to edit.

## Regenerate and verify

```sh
npm run guides:generate
npm run guides:check
npm run library:inventory
npm test
npm run check
npm run build
```

Generation requires installed Chrome or Chromium. Set `CHROME_BIN` to its executable if needed. It writes responsive HTML here and under `public/study-guides/`, preserves the established PDF URLs in `public/study-guides/`, and derives page counts, word counts, other metrics, and source/render/PDF hashes for `content-library/study-guides.json`. Use `npm run guides:generate -- --only python` for a single book while editing; a stylesheet or renderer change requires regenerating all eight.

`guides:check` needs no browser or network. It checks source depth and structure, catalog identity and metrics, generated HTML freshness, fragment destinations, file hashes, PDF page counts, bookmarks, and tagged-document structure. The production prebuild runs it so a changed source cannot silently publish a stale PDF. Generated artifacts are committed, allowing GitHub Pages builds to remain independent of Chrome.

For an additional macOS PDFKit inspection:

```sh
CLANG_MODULE_CACHE_PATH=/private/tmp/ol-clang-cache \
SWIFT_MODULECACHE_PATH=/private/tmp/ol-swift-cache \
swift scripts/check-study-guide-pdfs.swift --summary-only \
  --render-dir /private/tmp/openlearning-pdf-previews \
  public/study-guides/*-study-guide.pdf > /private/tmp/openlearning-pdf-report.json
```

The helper extracts text, pages, outlines, hyperlink annotations, and glyph bounds, and can render proof images. Low-text and margin reports are advisory: inspect diagrams and page breaks before classifying a page as defective. Tagged PDF structure is useful, but is not a certification of full PDF/UA accessibility compliance.

## Editorial requirements

Follow [the authoring prompt](../docs/research/deep-study-guide-brief.md). The source validator checks minimum substantive coverage, not whether a book has finished human technical or learner review. Keep the prose original and readable, qualify analogies, label illustrative output and pseudocode, and test executable examples. Avoid padding to meet a word or page count. Code and figures must remain legible at normal print size.

Original explanations and diagrams use CC BY-SA 4.0; original code uses MIT. Third-party references and videos stay at authorized publisher/author URLs and retain their own terms. A free-to-read book is not automatically available for redistribution.

The catalog and full structured books are upserted into dedicated `learning_study_guides` and `learning_study_books` MongoDB collections by the existing library importer. Git remains the reviewable source of truth; public reading is static and does not need a database request.
