import type { Lesson } from "../../data/learning";

const lesson: Lesson = {
  slug: "python-functions",
  pathSlug: "python-and-data-foundations",
  title: "Functions and return values",
  duration: "18 min",
  summary:
    "Give a reusable operation a name, pass it inputs, and return a result.",
  objectives: [
    "Define and call a function",
    "Distinguish parameters from arguments",
    "Return a value to the caller",
  ],
  prerequisite: "Understand variables, decisions, and loops.",
  sections: [
    {
      heading: "Define and call a function",
      body: [
        "A function groups instructions under a name. def introduces the function, followed by parameters in parentheses and an indented body.",
        "The body runs when you call the function. An argument is the value passed to a parameter in that call.",
      ],
      code: {
        language: "python",
        label: "Define a function",
        source:
          'def greet(name):\n    print(f"Hello, {name}!")\n\ngreet("Mira")\ngreet("Sam")',
      },
    },
    {
      heading: "Return a result",
      body: [
        "return sends a value back to the caller and ends the function. Printing shows a value; returning lets the caller store it, combine it, or test it.",
        "A function that reaches the end without an explicit return returns None.",
      ],
      code: {
        language: "python",
        label: "Return a value",
        source:
          "def area(width, height):\n    return width * height\n\nroom_area = area(4, 3)\nprint(room_area)  # 12",
      },
    },
    {
      heading: "Defaults and names",
      body: [
        "A parameter can have a default used when the caller omits that argument. Local names created inside a function are separate from names in the caller.",
        "Avoid using a mutable object such as a list as a default argument unless you intend to share it between calls.",
      ],
      code: {
        language: "python",
        label: "Use a default",
        source:
          'def greeting(name, prefix="Hello"):\n    return f"{prefix}, {name}!"\n\nprint(greeting("Mira"))\nprint(greeting("Sam", prefix="Welcome"))',
      },
    },
    {
      heading: "Keep responsibilities clear",
      body: [
        "Give a function one clear job and a name that describes it. Test normal cases and boundary cases, such as zero or an empty list, when those inputs are valid.",
      ],
    },
  ],
  check: {
    question: "What does return do inside a function?",
    options: [
      "Sends a value to the caller and exits the function",
      "Always prints the value",
      "Repeats the function",
    ],
    answer: 0,
    feedback:
      "return provides a result to the caller; printing is a separate action.",
  },
  exercise: {
    prompt:
      "Write a function that returns the total price for a quantity and a price per item.",
    hints: ["Use two parameters.", "Return their product."],
    solution:
      "def total_price(quantity, price):\n    return quantity * price\n\nprint(total_price(3, 5))  # 15",
  },
  sources: [
    {
      label: "Python: defining functions",
      url: "https://docs.python.org/3/tutorial/controlflow.html#defining-functions",
    },
  ],
};
export default lesson;
