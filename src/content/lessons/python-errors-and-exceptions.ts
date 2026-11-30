import type { Lesson } from "../../data/learning";

const lesson: Lesson = {
  slug: "python-errors-and-exceptions",
  pathSlug: "python-and-data-foundations",
  title: "Understand errors and exceptions",
  duration: "14 min",
  summary:
    "Read an error message and handle an expected failure without hiding unrelated problems.",
  objectives: [
    "Distinguish syntax errors from exceptions",
    "Read a traceback",
    "Handle an expected exception",
  ],
  prerequisite: "Understand variables, input, and conditionals.",
  sections: [
    {
      heading: "Read the traceback",
      body: [
        "A syntax error means Python cannot interpret the code as written, often because punctuation or indentation is wrong. An exception is raised while a syntactically valid program is running.",
        "A traceback shows the chain of calls leading to an exception. Start with the final line for the exception type and message, then look for the relevant line in your own code.",
      ],
    },
    {
      heading: "Handle an expected failure",
      body: [
        "Use try around the operation that may fail and catch the specific exception you can handle. int() raises ValueError when the string is not a valid integer.",
        "Keep the try block small. Catching every exception can hide an unrelated programming error.",
      ],
      code: {
        language: "python",
        label: "Handle invalid numeric text",
        source:
          'text = "many"\ntry:\n    count = int(text)\nexcept ValueError:\n    print("Enter a whole number.")\nelse:\n    print(f"Count: {count}")',
      },
    },
    {
      heading: "Use finally for cleanup",
      body: [
        "A finally block runs as execution leaves the try statement, including when an exception occurs. It can be useful for cleanup, but a context manager such as with is usually clearer for files.",
        "Handling an error should leave the program in a sensible state or explain what the person can do next.",
      ],
    },
    {
      heading: "Practice debugging",
      body: [
        "Reproduce the problem with the smallest input you can, inspect the values involved, and change one thing at a time. Re-run both the failing example and a case that was already working.",
      ],
    },
  ],
  check: {
    question: 'Which exception does int("many") raise?',
    options: ["ValueError", "KeyError", "IndexError"],
    answer: 0,
    feedback:
      "The string is not a valid integer representation, so int() raises ValueError.",
  },
  exercise: {
    prompt:
      "Convert a text value to an integer. If it is invalid, print a helpful message.",
    hints: ["Put int() inside a try block.", "Catch ValueError."],
    solution:
      'text = "twelve"\ntry:\n    value = int(text)\nexcept ValueError:\n    print("Please use digits.")\nelse:\n    print(value)',
  },
  sources: [
    {
      label: "Python: errors and exceptions",
      url: "https://docs.python.org/3/tutorial/errors.html",
    },
  ],
};
export default lesson;
