import type { Lesson } from "../../data/learning";

const lesson: Lesson = {
    slug: "git-and-debugging", pathSlug: "build-your-first-web-app", title: "Keep a trail of your work", duration: "36 min",
    summary: "Use Git to record progress and a simple method to investigate bugs.",
    objectives: ["Explain what a Git commit records", "Use a repeatable debugging loop"],
    prerequisite: "A small page or code example you can change.",
    sections: [
      { heading: "A commit is a checkpoint", body: "Git records a snapshot of selected file changes. A useful commit has a focused change and a message that says what changed. Checkpoints let you review how your project evolved." },
      { heading: "Debug in small steps", body: "First reproduce the issue. Then describe what you expected and what happened. Inspect the relevant code and browser console, change one thing, and try again." },
      { heading: "Share context with your future self", body: "A README can explain what the project does, how to open it, and what you learned. A clear project page makes your work easier for another person to understand." },
    ],
    code: { language: "bash", label: "A small Git checkpoint", source: "git status\ngit add index.html styles.css\ngit commit -m \"Add responsive homepage layout\"" },
    check: { question: "What makes a commit message useful?", options: ["It describes the change in a focused way", "It repeats the project title", "It includes every file name"], answer: 0, feedback: "A focused message helps you and collaborators understand why a checkpoint exists." },
    exercise: { prompt: "A button works in one browser but not another. Write down the first three things you would check before changing code.", hints: ["Make the issue happen again.", "Record what you expected and what happened.", "Inspect the browser console and the event code."], solution: "Reproduce it, note the expected and actual result, then inspect the console and the relevant event handler before changing one thing at a time." },
    sources: [{ label: "Git documentation", url: "https://git-scm.com/doc" }, { label: "Chrome DevTools: Debug JavaScript", url: "https://developer.chrome.com/docs/devtools/javascript" }],
  };

export default lesson;
