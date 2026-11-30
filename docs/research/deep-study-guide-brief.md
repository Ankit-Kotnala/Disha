# OpenLearning in depth study guide authoring prompt

Act as a technical educator, subject specialist, learning designer, and book production engineer. Replace OpenLearning’s eight short PDF revision notes with substantial original study books for Python, Java, modern C++, AWS, system design, object-oriented design, computer networks, and operating systems. Produce useful teaching material and working downloadable files, rather than a proposal or a bundle of copied links.

## Learning outcome and scope

Take a motivated beginner from the prerequisites to a practical foundation they can explain, use, and test. Name the language, runtime, platform, and version assumptions. Cover the subject as a coherent learning sequence, including its important boundaries and next steps. A single book should support a complete first pass and later revision; do not claim it replaces every advanced specialist reference.

For each book, write at least 6,500 substantive prose words, 13 coherent chapters, six explanatory diagrams, twelve worked examples or code traces, twenty exercises with hints and reasoned solutions, twelve MCQs with explanations, and twenty-five glossary entries. These are minimum coverage checks, not reasons to pad the prose or repeat a template. Add a capstone that combines earlier ideas, shows expected results, and tests boundary and failure cases.

## Teaching method

Explain one idea at a time in familiar language. Introduce the problem before the abstraction. For each difficult concept, explain how it works, why it matters, an analogy, where that analogy stops being accurate, a worked example, a common misconception, and a way to check understanding. Connect related chapters explicitly. Prefer connected explanation over lists of definitions.

Examples must state their inputs, assumptions, steps, expected output, and what the result means. Clearly distinguish runnable code, pseudocode, illustrative commands, and representative output. Keep credentials and paid resources out of default labs. AWS exercises should work as local reasoning/simulation tasks; any optional real deployment must explain cost, access, cleanup, and verification requirements beside the instructions.

Draw original diagrams with readable labels and explanatory captions. Use a flow for a process, a sequence for communication, a stack for layers, and a comparison for alternatives. Every diagram must have a useful text description. Never use decoration as a substitute for explanation.

## Research and references

Verify details using official documentation, standards, original papers, university courses, and author-hosted books. Link each chapter’s sources to the claims or examples they support. Cite editions for historical or version-sensitive material. Use original teaching prose, examples, questions, and figures; link to third-party books and videos at their authorized hosts instead of copying them.

Add selected official lecture or video-course pages with a sentence explaining when to use them and any account/access conditions. Include links to the corresponding OpenLearning course, reading pages, and practice. All core explanations must remain useful offline; links provide optional depth rather than filling gaps in the book.

## Book structure and production

Provide a clear cover, scope and prerequisites, study plan, clickable contents, numbered chapters, readable code, original vector diagrams, chapter practice, a separated solution manual, a final assessment and explained answer key, a glossary, selected references, and platform links. Use comfortable A4 typography, ample line spacing, page numbers, running headers, working hyperlinks, PDF bookmarks, and selectable text. Make the HTML edition responsive and accessible too.

Keep editable source files in Git. Use the shared structured book schema and reproducible renderer. Derive catalog page counts and content metrics from the actual output; preserve the established PDF URLs so downloads keep working. Update course metadata and MongoDB’s editorial copy after verification.

## Verification and handoff

Validate source relationships, substantive coverage, diagrams, references, answer keys, and output files. Execute available example runtimes, and record which examples were only reviewed. Inspect representative PDF pages for overflow, tiny text, broken diagrams, and page-break problems. Check text extraction, bookmarks, page counts, and hyperlinks. Run the application checks and production build. Finish with factual book metrics, source locations, verified database state, and deployment status.
