# Original OpenLearning study guides

Eight concise guides cover Python, Java, C++, AWS, system design, OOP, computer networks, and operating systems. Each PDF has four pages of original explanations, examples, exercises, and primary references. They are revision material, not full textbooks.

Edit `guides.json` and `print.css`, then regenerate from the repository root:

```sh
node scripts/generate-study-guides.mjs
npm run library:check
```

The generator requires installed Chrome or Chromium. Set `CHROME_BIN` to its executable when it is not found automatically. It writes print-ready HTML here, PDF files in `public/study-guides`, and the catalog in `content-library/study-guides.json`. Generated PDFs are committed so builds and learners do not need Chrome installed. Re-import the registry after changing metadata.

Original explanations use CC BY-SA 4.0; original code uses MIT. External references retain their own terms. Authoring should keep source links current, code readable, page breaks deliberate, and the text within the page footer. Check at least the densest code page and the references page after each layout change.
