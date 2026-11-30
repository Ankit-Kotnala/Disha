import type { Lesson } from "../../data/learning";

const lesson: Lesson = {
  slug: "python-modules",
  pathSlug: "python-and-data-foundations",
  title: "Modules and the standard library",
  duration: "14 min",
  summary:
    "Import reusable code and use a module from Python's standard library.",
  objectives: [
    "Import and use a module",
    "Recognize standard-library modules",
    "Understand why environments isolate dependencies",
  ],
  prerequisite: "Understand functions and lists.",
  sections: [
    {
      heading: "Import a module",
      body: [
        "A module is a file or built-in component that supplies names such as functions and constants. import makes the module available to your code.",
        "The statistics module is included in Python's standard library. mean() returns the arithmetic mean of a non-empty collection.",
      ],
      code: {
        language: "python",
        label: "Use a standard-library module",
        source:
          "import statistics\n\ncounts = [8, 12, 10]\nprint(statistics.mean(counts))  # 10",
      },
    },
    {
      heading: "Use the module name",
      body: [
        "Writing statistics.mean makes the origin of mean clear. You can import a specific name with from statistics import mean, but avoid importing everything with a wildcard in beginner projects.",
        "Avoid naming your own file statistics.py if you intend to import the standard-library module; a local file can shadow it.",
      ],
    },
    {
      heading: "Organize your own code",
      body: [
        "You can put related functions in a Python file and import that module from another file in the same project. Python searches for modules using its import path.",
        'Modules are executed when first imported in a process. Use the common if __name__ == "__main__" guard for code that should run when a file is executed directly rather than imported.',
      ],
    },
    {
      heading: "Keep project dependencies separate",
      body: [
        "The standard library comes with Python. Third-party packages are installed separately. A virtual environment gives a project its own installed packages so different projects can use different versions.",
        "Create and activate a virtual environment using the instructions for your operating system; do not commit its generated files to your repository.",
      ],
    },
  ],
  check: {
    question: "Where does the statistics module in the example come from?",
    options: [
      "Python's standard library",
      "A package you must always install separately",
      "A web browser",
    ],
    answer: 0,
    feedback: "statistics is included in Python's standard library.",
  },
  exercise: {
    prompt: "Use statistics.mean() to find the average of 4, 6, and 8.",
    hints: [
      "Import statistics first.",
      "Pass a non-empty list to statistics.mean().",
    ],
    solution: "import statistics\nprint(statistics.mean([4, 6, 8]))  # 6",
  },
  sources: [
    {
      label: "Python: modules",
      url: "https://docs.python.org/3/tutorial/modules.html",
    },
    {
      label: "Python: virtual environments",
      url: "https://docs.python.org/3/tutorial/venv.html",
    },
  ],
};
export default lesson;
