# OpenLearning: platform research and content operating plan

Research date: **1 December 2026**. This is a representative review of learning patterns and primary learning sources, not a claim to have reviewed every learning platform or every page of a competitor. The resource catalog is `content-library/resources.json`; it contains references and rights metadata, not copied articles.

## What the reviewed platforms actually provide

| Platform | Evidence observed on the linked primary page | Useful pattern for OpenLearning |
| --- | --- | --- |
| [GeeksforGeeks Python](https://www.geeksforgeeks.org/python/python-programming-language-tutorial/) | A broad index groups language basics, functions, collections, OOP, exceptions, files, libraries, and applications. Sections link to projects, exercises, and quizzes. | Provide a navigable subject map and connect a concept directly to practice. Keep the reading area calmer than a portal page. |
| [W3Schools Python](https://www.w3schools.com/python/) | A persistent topic index accompanies short tutorial pages. The site offers examples, an editor, exercises, quizzes, reference material, and progress features. Paid courses and certificates are separate products. | Make one concept easy to find; place a small example and a next action beside its explanation. Offer a quick-reference route as well as a guided route. |
| [freeCodeCamp contributor guide](https://contribute.freecodecamp.org/how-to-work-on-coding-challenges/) | Its public guide distinguishes theory, workshops, labs, reviews, and quizzes, and describes a structured curriculum of chapters, modules, blocks, and challenges. The learning app itself did not expose readable page text to this research tool. | Give every content item a clear learning purpose and validate exercises before publishing them. Separate guided practice from independent assessment. |
| [The Odin Project paths](https://www.theodinproject.com/paths) and [course explanation](https://www.theodinproject.com/lessons/foundations-how-this-course-will-work) | The site supplies a foundation followed by sequenced paths, mixes curated external readings with context, and uses practical projects. | Teach how concepts connect, show prerequisites, and use projects as practice. External references can extend original lessons without being copied into them. |
| [Javatpoint](https://www.javatpoint.com/) | The homepage and requested Python/Java tutorial endpoints were inaccessible to the research tool. No current interface or content-quality finding is asserted. | Retain as a manual-review item. Do not treat an inaccessible page or third-party summary as evidence of current behavior. |

These are observations of the cited pages. The proposed OpenLearning experience below is an original product recommendation, not a claim that a particular design has been proven by comparative user testing.

## Recommended course experience

The search-first landing page remains the entry. A learner can search a precise concept such as “Java interfaces” or browse a subject. Search results should disclose whether an item is an authored lesson, a study guide, a planned topic, or an external reference.

The course overview should answer five questions immediately: what will I learn, what do I need first, what can I read now, where should I continue, and what will I build? Publish an honest count of available lessons. A curriculum outline is useful, but it must not be displayed as hundreds of finished lessons.

On desktop, use a bounded left navigation with course modules, the active lesson, progress indicators, and links to sections within that lesson. Keep the course title and overview link visible while its list scrolls. The reading column should be a comfortable text width, with descriptive headings, paragraphs, small examples, and restrained emphasis. On mobile, provide a compact contents disclosure that opens at the current lesson.

Every published lesson should contain:

1. A short purpose and explicit prerequisites.
2. Two to four concrete outcomes.
3. An original explanation with a small example before a larger example.
4. At least one worked example with expected behavior or output.
5. A common mistake and a way to diagnose it.
6. A knowledge check with explanatory feedback.
7. A practice task, progressive hints, and a readable solution.
8. A short summary, next lesson, primary references, review date, and contribution links.

Use different instructional modes when the subject requires them. Python, Java, and C++ need executable examples and tests. OOP benefits from a model followed by a refactoring exercise. Networks and operating systems benefit from packet/process traces and local labs. System design needs assumptions, a diagram, failure cases, capacity estimates, and tradeoffs. AWS needs architecture reasoning and cost-aware optional labs; reading must remain usable without creating paid resources.

## What to teach and in what order

The structured curriculum should use stable course, module, and lesson IDs, so progress and inbound links survive editorial changes. Distinguish beginner foundations from deeper tracks rather than putting every subject into a single mandatory sequence.

| Learning area | Recommended route | Evidence of learning |
| --- | --- | --- |
| Programming foundations | Python or Java or C++; values, control flow, functions, collections, errors, files, debugging | Small programs with tests and an explained data-processing project |
| OOP | Objects and state; encapsulation; composition; interfaces; inheritance tradeoffs; polymorphism; design principles | Refactor a procedural example and justify the model |
| DSA | Complexity; arrays/strings; maps; linked structures; stacks/queues; trees; heaps; graphs; searching/sorting; recursion; dynamic programming | Correctness explanation, complexity analysis, edge-case tests |
| Computer networks | Layering; addressing/subnets; Ethernet; IP; TCP/UDP; DNS; HTTP/TLS; routing; troubleshooting | Explain a browser request and inspect an authorized packet trace |
| Operating systems | Processes; threads; scheduling; memory; virtual memory; synchronization; deadlocks; files; I/O; protection | Trace a process and complete small local concurrency labs |
| Databases/SQL | Modeling; queries; joins; grouping; constraints; indexes; transactions; isolation; query plans | Design and query a small schema; explain a plan |
| System design | Requirements; SLOs; estimation; APIs; data modeling; caching; queues; replication; partitioning; consistency; observability; security | A design document that includes alternatives and failure behavior |
| AWS | Cloud concepts; identity; networking; compute; storage; databases; serverless; monitoring; reliability; security; cost | A reasoned architecture and optional lab with cleanup instructions |
| Supporting skills | Git, shell, HTTP, testing, web accessibility, containers, security foundations | Repeatable local workflow and a documented contribution |

This map is a scope plan. The actual authoring inventory and lesson publication status belong in the structured curriculum data, not in an advertising claim of complete coverage.

## A practical publication sequence

1. Finish and review a coherent beginner path in each of the eight requested areas. Prioritize navigation, runnable examples, and the first exercises before adding advanced branches.
2. Expand the shared prerequisites—Git/Linux, SQL, DSA, and web foundations—so other tracks can point to a single maintained explanation.
3. Add independent projects, deeper systems material, interview practice, and spaced review after the supporting lessons are stable.
4. Run a regular review of cloud instructions, language-version assumptions, links, answer keys, and downloadable guide metadata.

A PR should be small enough to review: one lesson, one correction, one practice task, or one source update. Content reviewers should check understanding and accuracy; code examples should also be executed in an isolated environment. Authors and reviewers receive credit on the relevant lesson. A useful contribution record describes the change and associated PR, rather than rewarding raw word count.

## Research collection and storage policy

Store **original content and structured source metadata**. Do not bulk-copy competitor articles, interview banks, drawings, or books. The [W3Schools terms](https://www.w3schools.com/about/about_copyright.asp) explicitly distinguish permitted limited uses and linking from mass copying. A free-to-read URL is not a blanket reuse license.

The catalog provides 66 external resource records across the course areas. Each record has a stable ID, provider, subject mappings, content kind, URL, access classification, and a rights note. Licenses are asserted only where a primary author/publisher page or license file was inspected. `link-only` means OpenLearning is providing a reference, not claiming ownership or mirroring permission. Some providers have paid products alongside free readings; those products are not free course requirements.

MongoDB can store courses, modules, original lesson drafts, exercises, resource metadata, review records, and PDF metadata. Keep PDF binaries in versioned public assets or object storage, and store their paths, checksums, provenance, and license information in MongoDB. Source-controlled originals should remain available for community PRs and reproducible static builds. An unavailable database should not stop a learner from reading the static course site.

## Books and downloadable reading

| Resource | Verified rights/access evidence | Collection decision |
| --- | --- | --- |
| [Think Python, third edition](https://greenteapress.com/wp/think-python-3rd-edition/) | Author page states CC BY-NC-SA 4.0 and links the online edition. | Link to the author edition; retain its noncommercial/share-alike terms if ever reused. |
| [Think Java, second edition](https://greenteapress.com/wp/think-java-2e/) | Authors provide an official PDF and state CC BY-NC-SA 4.0. | Provide the official reading/download page as an external attachment reference. |
| [Open Data Structures](https://opendatastructures.org/) | Author explicitly permits reuse, including commercial reuse, under [CC BY 2.5 Canada](https://creativecommons.org/licenses/by/2.5/ca/). | Suitable for a future attributed mirror; preserve author credit, license, and notices. Current catalog keeps the author link. |
| [Computer Networks: A Systems Approach](https://book.systemsapproach.org/) | The [book repository license](https://raw.githubusercontent.com/SystemsApproach/book/master/LICENSE) is CC BY 4.0. The reading site blocked automated access during this review. | Keep the author reading link and verified license metadata. |
| [Operating Systems: Three Easy Pieces](https://pages.cs.wisc.edu/~remzi/OSTEP/) | Authors make individual chapters freely readable and explicitly ask instructors to link to them instead of making local copies. A combined convenience PDF is sold separately. | Link to chapters; do not attach a scraped combined book. |
| [Dive Into Systems](https://diveintosystems.org/book/) | Author site states CC BY-NC-ND 4.0. | Link to the intact official edition. Do not adapt its book text into OpenLearning notes. |
| [Pro Git](https://git-scm.com/book/en/v2) | Official book page states CC BY-NC-SA 3.0 and offers ebook downloads. | Link to the official reading/download page. |
| [Composing Programs](https://composingprograms.com/3ed/) | Author page states CC BY-NC-SA 4.0. | Link to the author edition. |

Original OpenLearning study guides can be attached directly under the repository's content license. They should be labeled as concise study guides, not complete textbooks. Include a generated date, version, course scope, primary references, exercises, and attribution. Generate them from maintained source files so fixes reach both the web lesson and the downloadable guide.

## Verification and limits

Official documentation and author resources were opened during this research. Some pages are client-rendered, block automated access, or display account banners; those limits are recorded where relevant in the catalog. The JavaScript-rendered freeCodeCamp app was cross-checked through its official contributor documentation. Javatpoint was not replaced with unverified scraped mirrors.

The catalog does not prove that a cloud lab is free, that every document applies to every software version, or that a resource may be relicensed. AWS exercises must make costs, account requirements, region assumptions, and cleanup explicit. Version-specific learning material should pin and display its target version and be rechecked before publication.

Use learner feedback to refine the plan: watch where learners lose their place, which examples fail, which prerequisites are missing, and which explanations attract repeated clarification PRs. Measure successful practice and the ability to continue learning, rather than the size of the resource inventory alone.
