# In depth study guide inventory

Edition 2026.12. These original books provide a connected first pass through their stated subject scope. The counts below describe actual generated artifacts; prose totals exclude code, metadata, glossary, and reference entries. References are per-book entries and can include the same source in more than one book.

| Guide | PDF pages | Chapters | Prose words | Diagrams | Worked examples | Exercises | MCQs | References |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Python: From First Program to Reliable Tools](../../public/study-guides/python-study-guide.pdf) | 88 | 16 | 9,199 | 11 | 18 | 32 | 16 | 24 |
| [Java: From Source Code to Reliable Applications](../../public/study-guides/java-study-guide.pdf) | 94 | 16 | 8,648 | 12 | 18 | 32 | 16 | 34 |
| [Modern C++: values, ownership, and reliable programs](../../public/study-guides/cpp-study-guide.pdf) | 72 | 14 | 6,826 | 9 | 15 | 28 | 14 | 20 |
| [AWS from first principles](../../public/study-guides/aws-study-guide.pdf) | 80 | 14 | 7,332 | 10 | 26 | 28 | 14 | 29 |
| [System design you can reason about](../../public/study-guides/system-design-study-guide.pdf) | 79 | 14 | 7,091 | 9 | 24 | 28 | 14 | 26 |
| [Object-oriented design: clear models, reliable behavior](../../public/study-guides/oop-study-guide.pdf) | 76 | 15 | 6,982 | 7 | 15 | 30 | 15 | 16 |
| [Computer networks, explained from the packet up](../../public/study-guides/computer-networks-study-guide.pdf) | 80 | 14 | 7,029 | 11 | 20 | 28 | 14 | 33 |
| [Operating systems, from processes to persistence](../../public/study-guides/operating-systems-study-guide.pdf) | 80 | 14 | 7,024 | 14 | 16 | 28 | 14 | 28 |
| **Total** | **649** | **117** | **60,131** | **83** | **152** | **234** | **117** | **210** |

## Read and maintain

- [Authoring prompt](deep-study-guide-brief.md): scope, teaching method, research, production and verification requirements.
- [Editable books](../../study-guides/books): original structured chapters, diagrams, examples, solutions, assessments, and references.
- [Production instructions](../../study-guides/README.md): regenerate, verify source and artifact hashes, inspect PDFs and update MongoDB.
- Public HTML editions live alongside the PDFs, and the application provides a searchable study-guide library plus course-level download/read-online links.

## Verification scope

The source validator checks coverage, references, assessments and internal relationships. Artifact checks verify the generated HTML, PDF identity, hashes, page counts, tagged structure and bookmarks. PDFKit inspection checks selectable text, outlines, link annotations and glyph bounds; visual proofs are still required for diagrams and page-break quality. Tagged structure is not a PDF/UA compliance certification.

Available Python examples and C++17 programs were executed, with code outputs and capstone checks compared against their stated results. The installed Python interpreter was 3.9.6; examples use a core subset compatible with the books’ stated Python baseline. All Java17 source files compiled without diagnostics using checksum-verified Eclipse Temurin17.0.21.1+2; the examples, capstone harness, and invalid-input cases passed. The temporary JDK was removed after verification. AWS labs make no cloud calls or billable deployments.

The collection includes links to primary documentation, original papers, lawful author-hosted books and selected authorized video/course resources. Those external resources retain their own licenses. Sources can evolve; the edition and per-book scope notes identify the assumptions used.
