import type { Lesson } from "../../data/learning";

const lesson: Lesson = {
    slug: "javascript-interaction", pathSlug: "build-your-first-web-app", title: "Make a button do something", duration: "35 min",
    summary: "Connect a user action to a small, understandable response.",
    objectives: ["Find an element with JavaScript", "Respond to a click with an event listener"],
    prerequisite: "Basic HTML and a little JavaScript syntax.",
    sections: [
      { heading: "Behavior starts with an event", body: "A browser can report events such as clicks, typing, and form submission. JavaScript can listen for an event and run a function in response." },
      { heading: "Keep the first interaction small", body: "Find one element, listen for one event, and update one part of the page. Small steps make it easier to see what your code is doing and to debug it." },
      { heading: "Explain what changed", body: "A clear interface tells the user that an action worked. Update text, show a message, or change a visible state instead of leaving the result hidden." },
    ],
    code: { language: "js", label: "Listen for a click", source: "const button = document.querySelector('#hello');\nconst message = document.querySelector('#message');\n\nbutton.addEventListener('click', () => {\n  message.textContent = 'Nice work — your event ran.';\n});" },
    check: { question: "What does addEventListener help your code do?", options: ["Wait for a browser event", "Style a heading", "Load an image"], answer: 0, feedback: "addEventListener lets code respond when a browser event such as a click occurs." },
    exercise: { prompt: "Describe what should happen when a learner clicks a “Show tip” button. Which two page elements would your script need?", hints: ["The button is the source of the click.", "The tip needs a place to appear.", "Listen for a click, then update the tip element."], solution: "The script needs the button and a message element. It listens for a click and updates the message with the tip." },
    sources: [{ label: "MDN: Events", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Events" }],
  };

export default lesson;
