import type { Lesson } from "../../data/learning";

const lesson: Lesson = {
  slug: "python-conditionals",
  pathSlug: "python-and-data-foundations",
  title: "Decisions with conditionals",
  duration: "15 min",
  summary: "Compare values and choose a branch with if, elif, and else.",
  objectives: [
    "Write comparisons",
    "Choose between branches",
    "Combine conditions and read indentation",
  ],
  prerequisite: "Know how to assign variables and work with numbers.",
  sections: [
    {
      heading: "Compare values",
      body: [
        "Comparisons such as ==, !=, <, and >= produce boolean values. Use == to compare two values; a single = is used for assignment.",
        "For numbers, the usual order comparisons apply. For strings, comparisons are case-sensitive.",
      ],
      code: {
        language: "python",
        label: "Compare",
        source:
          "temperature = 24\nprint(temperature >= 20)  # True\nprint(temperature == 20)  # False",
      },
    },
    {
      heading: "Choose a branch",
      body: [
        "An if statement runs its indented block when the condition is true. elif checks another condition only if the previous conditions were false; else handles the remaining case.",
        "Python uses indentation to define a block. Use a consistent four spaces for each level.",
      ],
      code: {
        language: "python",
        label: "A simple decision",
        source:
          'score = 72\nif score >= 80:\n    print("Excellent")\nelif score >= 60:\n    print("Passed")\nelse:\n    print("Keep practicing")',
      },
    },
    {
      heading: "Combine conditions",
      body: [
        "Use and when both conditions must be true, or when either is enough, and not to invert a condition. Parentheses can make a longer condition easier to understand.",
        "Order matters: Python evaluates conditions from left to right and may stop once the result is known.",
      ],
      code: {
        language: "python",
        label: "Combine checks",
        source:
          'age = 18\nhas_ticket = True\nif age >= 18 and has_ticket:\n    print("Entry allowed")',
      },
    },
    {
      heading: "Test the boundaries",
      body: [
        "Try values exactly on either side of a boundary. If the rule is at least 18, test 17, 18, and 19. These examples help reveal an accidental > where >= was intended.",
      ],
    },
  ],
  check: {
    question: "Which operator checks whether two values are equal?",
    options: ["==", "=", ">="],
    answer: 0,
    feedback: "== compares values; = assigns a value to a name.",
  },
  exercise: {
    prompt:
      'Print "warm" when temperature is at least 20; otherwise print "cool".',
    hints: [
      "Use >= for “at least”.",
      "Put each print call in an indented branch.",
    ],
    solution:
      'temperature = 20\nif temperature >= 20:\n    print("warm")\nelse:\n    print("cool")',
  },
  sources: [
    {
      label: "Python: if statements",
      url: "https://docs.python.org/3/tutorial/controlflow.html#if-statements",
    },
  ],
};
export default lesson;
