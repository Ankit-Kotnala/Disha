# Knowledge expansion evidence

Research snapshot: **1 December 2026**. This records the repository's learning inventory and editorial evidence, not a claim that every outlined course is complete or that every technology has been covered. Recalculate counts with `npm run library:check` and `npm run library:inventory` after editing the manifests.

## Scope and delivery state

| Inventory | Snapshot count | Meaning |
| --- | ---: | --- |
| Subject curricula | 29 | Prerequisites, outcomes, and sequenced modules |
| Planned lessons | 467 | Learning objectives, a practice task, and references; not published lesson bodies |
| Original chapter drafts | 40 | Readable teaching drafts with examples and exercises, awaiting the full editorial process |
| MCQs | 126 | Original introductory concept checks with answer explanations and source links |
| External references | 142 | Reading links with per-record access and redistribution metadata |
| Original PDF study guides | 8 | Downloadable revision aids, not complete textbooks |

The expansion preserves the original 13 curricula, 249 lesson plans, and 66 reference records. It adds 16 subjects, 218 plans, and 76 distinct reference records. Existing reference records can serve additional subjects without duplicating the URL. Each new subject has five mapped reference sources.

The added subjects are C; JavaScript/TypeScript; React; Node.js; Rust; Go; computer architecture; compilers; containers/Kubernetes; DevOps/observability; distributed systems; data engineering; machine learning; generative AI; software testing; and software history. They complement the existing Python, Java, C++, AWS, system design, OOP, networks, operating systems, DSA, SQL, Git/Linux, web development, and security tracks.

## Source families actually consulted

The new research uses primary documentation, original papers, university material, and author-hosted books. The retained reference catalog also contains separately labeled community learning sites; being listed does not make a site a primary authority for every claim.

- **Languages and runtimes:** [ECMAScript specification](https://tc39.es/ecma262/), [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html), [React Learn](https://react.dev/learn), [Node.js scheduling documentation](https://nodejs.org/learn/asynchronous-work/event-loop-timers-and-nexttick), [Rust book](https://doc.rust-lang.org/book/), and [Go specification](https://go.dev/ref/spec).
- **Hardware and language implementation:** [ratified RISC-V specifications](https://riscv.org/specifications/ratified/), [MIT Computation Structures archive](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/), [LLVM tutorial](https://llvm.org/docs/tutorial/), and the author's [Crafting Interpreters](https://craftinginterpreters.com/contents.html).
- **Infrastructure and distributed systems:** [Kubernetes concepts](https://kubernetes.io/docs/concepts/), [OpenTelemetry concepts](https://opentelemetry.io/docs/concepts/), [Google SRE workbook](https://sre.google/workbook/table-of-contents/), [Raft resources](https://raft.github.io/), [Lamport's 1978 paper](https://lamport.azurewebsites.net/pubs/time-clocks.pdf), and [Spanner's original research](https://research.google/pubs/spanner-googles-globally-distributed-database/).
- **Data, AI, and testing:** [Apache Beam guide](https://beam.apache.org/documentation/programming-guide/), [scikit-learn guide](https://scikit-learn.org/stable/user_guide.html), [PyTorch tutorials](https://docs.pytorch.org/tutorials/), [Hugging Face LLM course](https://huggingface.co/learn/llm-course/chapter1/1), [OWASP GenAI risks](https://genai.owasp.org/llm-top-10/), [pytest](https://docs.pytest.org/en/stable/), and [Playwright](https://playwright.dev/docs/intro).
- **Historical evidence:** [Ritchie's C history](https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html), [W3C's Web timeline](https://www.w3.org/History.html), and [RFC 791 with update notices](https://www.rfc-editor.org/info/rfc791/).

## Snapshot and version policy

Git-backed manifests are the reviewable source of truth. The public library is built into static pages; a MongoDB editorial copy does not turn this snapshot into automatically updated teaching material. A source's `reviewedAt` date records this research pass, not a guarantee that every linked example was executed or remains unchanged.

Stable concepts and changing tools are taught separately. Before promoting a programming draft, record the tested language/runtime, dependency versions, commands, and observed output. Pin versioned documentation when behavior depends on a release. Links containing `latest`, `stable`, or `current` can change after this snapshot; their future contents must not silently become evidence for an old example.

Historical references retain their dates and limitations. [N1570](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf) is a 2011 C11 committee draft, not the latest C standard. The 2017 MIT course and 2024 xv6 archive are teaching snapshots. [Effective Go](https://go.dev/doc/effective_go) remains useful for core ideas but explicitly excludes later developments such as modules and generics. Original distributed-systems papers describe their own assumptions, not universal production guarantees.

Name the edition when citing a numbered risk list: OWASP identifies [misinformation as LLM09 in its 2025 material](https://genai.owasp.org/llmrisk/llm092025-misinformation/) and exposes [a separate 2026 page numbered LLM07](https://genai.owasp.org/llm2026/llm072026-misinformation/). Do not mix those identifiers or infer an edition's publication status from its URL alone.

## Rights and access

New external resources use **link-only** redistribution. Free reading does not grant permission to mirror text, figures, questions, PDFs, or entire sites. For example, Ritchie's author-provided reprint retains ACM publication rights. Author-hosted books remain at their authorized hosts. No third-party textbook was downloaded into the repository for redistribution.

Original study guides and teaching text follow `CONTENT_LICENSE.md`; original code follows its stated code license. Those licenses do not relicense external references. Free documentation also does not imply free hosted AI inference, cloud resources, certificates, or commercial book editions.

## Gaps and review priorities

Most of the 467 lessons are outlines. Forty chapters and introductory MCQs do not establish complete subject mastery. Runnable browser sandboxes, advanced projects, comprehensive assessments, translations, and continuously refreshed provider coverage remain separate work.

Prioritize completing coherent beginner sequences, executing examples, improving plausible MCQ distractors, checking edge-case wording, and mapping questions to specific lesson objectives. Review security, cloud operations, AI-provider behavior, framework guidance, and prices more frequently than classical concepts. Verify answer-source fit: [HTTP idempotent methods](https://www.rfc-editor.org/info/rfc9110/) and [caller-identified, atomically deduplicated operations](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/) are related concepts with different implementation obligations. Community changes still need technical and learner review before publication.

## Implementation and verification

The [implementation brief](learning-experience-brief.md) has been executed in the local application. Course discovery includes all subjects, reading pages have chapter/section navigation, focus mode and text size controls, and course outlines support topic filtering. MCQ practice supports subject/difficulty filters, feedback after checking, retries, missed/unanswered sets, results and browser persistence. Chapter completion appears in the signed-in dashboard. Correct question completions and read chapters use the existing account progress model; the full practice attempt stays local to the browser and account.

Validation passed: 14 frontend tests, 13 account-service tests, Astro type checks with no diagnostics, and a 107-page production build under `/OpenLearning/`. Chrome checks covered catalog search and category filtering, topic-map filtering, reading controls and completion, a complete practice attempt, wrong/correct feedback, retry/result flows, restored attempts, account isolation, dashboard gating/resume, unavailable storage, legacy Python lessons, PDF downloads, and mobile layouts down to 320px. External authentication/API calls were blocked in browser QA; existing service tests cover those contracts rather than a fresh live sign-in.

Python examples were executed; C/C++ examples were compiled; SQL traces and JavaScript syntax were checked. Java, Go and Rust compilers were unavailable locally, so their examples still need runtime verification. The MongoDB importer read back all expanded records for exact comparison; see the [import receipt](library-import-receipt.json). Application changes are local until the branch is pushed and merged for GitHub Pages publication.
