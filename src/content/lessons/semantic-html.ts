import type { Lesson } from "../../data/learning";

const lesson: Lesson = {
    slug: "semantic-html", pathSlug: "build-your-first-web-app", title: "Give your content structure", duration: "24 min",
    summary: "Use HTML elements that explain what each part of a page means.",
    objectives: ["Use headings in a meaningful order", "Choose elements by purpose rather than appearance"],
    prerequisite: "Complete “A page is a conversation” or know what HTML is for.",
    sections: [
      { heading: "Meaning before appearance", body: "A heading is not just large text. It tells people and software what a section is about. A button means an action can happen. A link takes you somewhere. Choosing the right element makes a page easier to navigate and maintain." },
      { heading: "Build a clear outline", body: "Start with one main heading for the page. Use subheadings for sections beneath it. Heading levels describe the outline; CSS can make them look however your design needs." },
      { heading: "Small markup, clear intent", body: "Prefer a real button for an action and an anchor for navigation. Use labels for form fields. These choices improve keyboard use and give assistive technology better information." },
    ],
    code: { language: "html", label: "A semantic page outline", source: "<main>\n  <h1>My learning journal</h1>\n  <section aria-labelledby=\"week-one\">\n    <h2 id=\"week-one\">Week one</h2>\n    <p>Today I built my first page.</p>\n    <a href=\"/projects\">See the project brief</a>\n  </section>\n</main>" },
    check: { question: "Which element should you use for an action that changes something on the page?", options: ["<button>", "<a>", "<span>"], answer: 0, feedback: "Use a button for an action. Use an anchor when the user is going to another location." },
    exercise: { prompt: "Write a simple outline for a page about a hobby: one main heading, two section headings, and one link.", hints: ["Start with <main>.", "Use one <h1> and two <h2> elements.", "Use an <a> element for the link."], solution: "<main><h1>My hobby</h1><section><h2>How I started</h2></section><section><h2>What I enjoy</h2><a href=\"/projects\">View my project</a></section></main>" },
    sources: [{ label: "MDN: HTML basics", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content" }],
  };

export default lesson;
