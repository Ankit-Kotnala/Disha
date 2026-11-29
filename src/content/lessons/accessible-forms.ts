import type { Lesson } from "../../data/learning";

const lesson: Lesson = {
    slug: "accessible-forms", pathSlug: "build-your-first-web-app", title: "Make forms easier to use", duration: "28 min",
    summary: "Build a form with labels, helpful feedback, and a clear success state.",
    objectives: ["Connect labels to form controls", "Give useful feedback when an entry is missing"],
    prerequisite: "Semantic HTML and basic page structure.",
    sections: [
      { heading: "A label is part of the control", body: "Every input needs an understandable label. Connecting a label to its input gives the control a name and makes its clickable area easier to use." },
      { heading: "Be specific about errors", body: "Tell the learner what needs attention and how to fix it. Don’t rely on color alone: pair it with text, and keep focus near the field that needs action." },
      { heading: "Accessible by default", body: "Use native controls when they fit. They already support keyboard interaction and work with assistive technology. Add custom behavior only when it improves the experience." },
    ],
    code: { language: "html", label: "A labeled input", source: "<label for=\"email\">Email address</label>\n<input id=\"email\" name=\"email\" type=\"email\" required>\n<p id=\"email-help\">Use an address you can access.</p>" },
    check: { question: "What connects this label to its input?", options: ["The matching for and id values", "The CSS class name", "The placeholder text"], answer: 0, feedback: "The label’s for value should match the input’s id. A placeholder is not a substitute for a label." },
    exercise: { prompt: "A sign-up form rejects an empty email field. Write a short error message that tells the learner what to do.", hints: ["Name the field that needs attention.", "Say what format or value is expected.", "Avoid blame and keep the action clear."], solution: "“Enter your email address to continue.” is brief, specific, and gives the learner a next step." },
    sources: [{ label: "W3C WAI: Forms labels", url: "https://www.w3.org/WAI/tutorials/forms/labels/" }],
  };

export default lesson;
