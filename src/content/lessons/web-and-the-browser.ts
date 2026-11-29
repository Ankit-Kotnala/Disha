import type { Lesson } from "../../data/learning";

const lesson: Lesson = {
    slug: "web-and-the-browser", pathSlug: "build-your-first-web-app", title: "A page is a conversation", duration: "18 min",
    summary: "See what happens between entering a URL and reading a page.",
    objectives: ["Name the browser, server, and URL in a web request", "Describe the roles of HTML, CSS, and JavaScript"],
    prerequisite: "None. This lesson starts at the beginning.",
    sections: [
      { heading: "A request and a response", body: "A browser is a program that asks another computer for a resource. The address bar holds a URL; the browser sends a request; a server replies with files. Your browser then interprets those files and draws the page." },
      { heading: "Three layers make a page", body: "HTML describes the content and its structure. CSS describes its appearance and layout. JavaScript can respond to actions and update the page. They work together, but each has a different job." },
      { heading: "A useful mental model", body: "Think of a web page like a small venue: HTML is the rooms and signs, CSS is the layout and decoration, and JavaScript is the person who responds when someone presses a button." },
    ],
    code: { language: "text", label: "A browser request, simplified", source: "Browser  →  Request for a URL\nServer   →  HTML, CSS, images, and other files\nBrowser  →  Turns those files into a page" },
    check: { question: "Which technology describes the structure and meaning of page content?", options: ["CSS", "HTML", "JavaScript"], answer: 1, feedback: "HTML provides structure and meaning. CSS styles it, and JavaScript adds behavior." },
    exercise: { prompt: "Pick a page you use often. Find one heading, one visual style, and one interaction. Which layer is responsible for each?", hints: ["A heading is content structure.", "Think about what changes color, size, or position.", "A menu opening after a click is an interaction."], solution: "The heading is HTML, its appearance is CSS, and a menu that opens after a click is usually controlled by JavaScript." },
    sources: [{ label: "MDN: How the web works", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Web_standards/How_the_web_works" }],
  };

export default lesson;
