import type { Lesson } from "../../data/learning";

const lesson: Lesson = {
    slug: "css-layout", pathSlug: "build-your-first-web-app", title: "Make a layout that adapts", duration: "32 min",
    summary: "Build a simple layout that remains readable on small and large screens.",
    objectives: ["Describe the difference between flex and grid", "Use a responsive rule to adjust a layout"],
    prerequisite: "Basic HTML elements and CSS selectors.",
    sections: [
      { heading: "Start with the content", body: "A good layout gives content room to breathe and keeps the reading order clear. Decide what should sit beside what, then choose a layout tool that fits." },
      { heading: "Flexbox for a row or column", body: "Flexbox is useful when items need to line up in one direction. It can distribute space and wrap items as the available width changes." },
      { heading: "Grid for two dimensions", body: "CSS Grid is useful when you want to define rows and columns together. A small media query can switch a two-column layout into a single column on narrow screens." },
    ],
    code: { language: "css", label: "One layout, two screen sizes", source: ".cards {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 1rem;\n}\n\n@media (max-width: 42rem) {\n  .cards { grid-template-columns: 1fr; }\n}" },
    check: { question: "Which CSS tool is designed to manage rows and columns together?", options: ["CSS Grid", "HTML forms", "JavaScript events"], answer: 0, feedback: "CSS Grid manages rows and columns together. Flexbox is especially handy for one-dimensional layouts." },
    exercise: { prompt: "Plan a card section with two columns on a wide screen and one column on a phone. Which rule changes the layout?", hints: ["Use Grid for the columns.", "Use a media query to target a narrower viewport.", "Change the columns to a single 1fr track."], solution: "Use grid-template-columns: repeat(2, 1fr) by default, then set grid-template-columns: 1fr inside a max-width media query." },
    sources: [{ label: "MDN: CSS layout", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout" }],
  };

export default lesson;
