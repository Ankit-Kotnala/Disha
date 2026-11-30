import type { Lesson } from "../../data/learning";

const lesson: Lesson = {
  slug: "python-variables-and-types",
  pathSlug: "python-and-data-foundations",
  title: "Variables and data types",
  duration: "15 min",
  summary:
    "Store values, inspect common types, and distinguish a number from text.",
  objectives: [
    "Assign and update names",
    "Recognize strings, integers, floats, and booleans",
    "Convert between compatible values",
  ],
  prerequisite: "You can run a small Python program.",
  sections: [
    {
      heading: "Assign a value to a name",
      body: [
        "Assignment connects a name to a value. Names can contain letters, digits, and underscores, but cannot begin with a digit. Python is case-sensitive: score and Score are different names.",
        "Use descriptive names. Assigning a new value to a name changes what that name refers to.",
      ],
      code: {
        language: "python",
        label: "Assignment",
        source: "visitors = 12\nvisitors = visitors + 3\nprint(visitors)  # 15",
      },
    },
    {
      heading: "Common built-in types",
      body: [
        "An int is a whole number, a float represents a floating-point number, a str holds text, and a bool is either True or False. type() tells you the type of a value.",
        'Quotation marks matter: 12 is an integer, while "12" is a string. They are different values even though they may look similar when printed.',
      ],
      code: {
        language: "python",
        label: "Inspect values",
        source:
          'count = 12\nprice = 3.5\nname = "Mira"\nis_open = True\nprint(type(count))\nprint(type(name))',
      },
    },
    {
      heading: "Convert deliberately",
      body: [
        'Functions such as int(), float(), and str() convert compatible values. Conversions can fail: int("twelve") raises ValueError because that text is not a valid integer.',
        "Floating-point arithmetic can have small rounding effects. For money, consider decimal.Decimal rather than assuming a float is exact.",
      ],
      code: {
        language: "python",
        label: "Convert a value",
        source:
          'count_text = "12"\ncount = int(count_text)\nprint(count + 1)  # 13\nprint(str(count) + " visitors")',
      },
    },
    {
      heading: "Choose clear names",
      body: [
        "Use lowercase words separated by underscores, such as visitor_count. Avoid names that hide meaning or reuse built-ins such as list, str, and sum.",
        "A comment starts with # and is ignored by Python. Comments are useful for explaining why a decision was made.",
      ],
    },
  ],
  check: {
    question: 'What is the result of int("12") + 1?',
    options: ["13", '"121"', "A string"],
    answer: 0,
    feedback:
      'int("12") converts the text to an integer, so addition produces 13.',
  },
  exercise: {
    prompt:
      "Store a book title and a page count, then print a sentence containing both.",
    hints: [
      "Use a string for the title and an integer for the count.",
      "An f-string can include both values.",
    ],
    solution:
      'title = "The River"\npages = 120\nprint(f"{title} has {pages} pages.")',
  },
  sources: [
    {
      label: "Python: informal introduction",
      url: "https://docs.python.org/3/tutorial/introduction.html",
    },
  ],
};
export default lesson;
