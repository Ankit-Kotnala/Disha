import type { Lesson } from "../../data/learning";

const lesson: Lesson = {
    slug: "python-first-steps", pathSlug: "python-and-data-foundations", title: "Meet Python", duration: "12 min",
    summary: "Read a tiny Python program and see how values and names work.",
    objectives: ["Recognize a variable and a string", "Describe the output of a print call"],
    prerequisite: "None. This is a preview lesson.",
    sections: [
      { heading: "A program gives instructions", body: "Python is a programming language with readable syntax. A program is a set of instructions that a computer follows, one step at a time." },
      { heading: "Names make values useful", body: "A variable gives a name to a value. The name can help describe what the value means, so the next line of code is easier to understand." },
    ],
    code: { language: "python", label: "Store and display a value", source: "topic = \"city parks\"\nprint(f\"Today I am exploring {topic}.\")" },
    check: { question: "What does the name topic refer to in this example?", options: ["The string value city parks", "A Python library", "A file on disk"], answer: 0, feedback: "The variable topic refers to the string value “city parks”." },
    exercise: { prompt: "Write a sentence about something you want to measure, then name the piece of data you would need.", hints: ["Start with a question you care about.", "For example: which day had the most visitors?", "Think about what value you would record for each day."], solution: "For “Which day had the most visitors?”, you need a date and a visitor count for each day." },
    sources: [{ label: "Python tutorial", url: "https://docs.python.org/3/tutorial/" }],
  };

export default lesson;
