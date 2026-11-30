import type { Lesson } from "../../data/learning";

const lesson: Lesson = {
  slug: "python-strings-and-input",
  pathSlug: "python-and-data-foundations",
  title: "Strings and input",
  duration: "15 min",
  summary: "Work with text, format messages, and receive input from a user.",
  objectives: [
    "Format and inspect text",
    "Use common string methods",
    "Convert and validate user input",
  ],
  prerequisite: "Understand variables and basic types.",
  sections: [
    {
      heading: "Create and combine text",
      body: [
        "A string is a sequence of characters. Use single or double quotes consistently, and choose the other kind when it makes a quoted character easier to read.",
        "An f-string inserts the value of an expression inside braces. This makes messages easier to read than converting every value by hand.",
      ],
      code: {
        language: "python",
        label: "Format a message",
        source:
          'name = "Mira"\nbooks = 3\nprint(f"{name} borrowed {books} books.")',
      },
    },
    {
      heading: "Inspect and transform strings",
      body: [
        "len() counts the characters in a string, including spaces. String methods such as strip() and lower() return new strings; they do not change the original string.",
        "Indexing starts at zero. Before accessing an index, make sure the string is long enough.",
      ],
      code: {
        language: "python",
        label: "Clean text",
        source:
          'raw = "  Python  "\nclean = raw.strip().lower()\nprint(clean)       # python\nprint(len(clean))  # 6',
      },
    },
    {
      heading: "Read a response",
      body: [
        "input() displays a prompt and reads a line of text. Its result is always a string, even when a person types digits. Convert numeric text before doing arithmetic.",
        "This example waits for input when run in a terminal. int() raises ValueError if the entered text is not a valid integer, so real programs should handle invalid input.",
      ],
      code: {
        language: "python",
        label: "Ask for a number",
        source:
          'answer = input("How many books? ")\ncount = int(answer)\nprint(f"Next time, try {count + 1}.")',
      },
    },
    {
      heading: "Be careful with assumptions",
      body: [
        "An empty response is still a string. Use strip() when leading and trailing spaces do not matter, and decide what your program should do when the response is empty.",
        "Checking input and handling errors are covered again in the files and exceptions lesson.",
      ],
    },
  ],
  check: {
    question: "What type does input() return?",
    options: ["A string", "Always an integer", "A boolean"],
    answer: 0,
    feedback:
      "input() returns text; convert it when you need a different type.",
  },
  exercise: {
    prompt:
      "Ask for a favorite topic and print it without surrounding whitespace.",
    hints: ["Store the result of input().", "Call strip() on the response."],
    solution:
      'topic = input("Favorite topic? ").strip()\nprint(f"You chose {topic}.")',
  },
  sources: [
    {
      label: "Python: strings",
      url: "https://docs.python.org/3/tutorial/introduction.html#text",
    },
    {
      label: "Python: input()",
      url: "https://docs.python.org/3/library/functions.html#input",
    },
  ],
};
export default lesson;
