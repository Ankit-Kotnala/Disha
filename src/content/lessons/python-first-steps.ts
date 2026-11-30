import type { Lesson } from "../../data/learning";

const lesson: Lesson = {
  slug: "python-first-steps",
  pathSlug: "python-and-data-foundations",
  title: "Meet Python",
  duration: "12 min",
  summary:
    "Read your first Python program and see how instructions, values, and names work together.",
  objectives: [
    "Explain what a program does",
    "Recognize a variable and a string",
    "Predict the output of print()",
  ],
  prerequisite: "None. Start here if Python is new to you.",
  sections: [
    {
      heading: "What is Python?",
      body: [
        "Python is a general-purpose programming language used for automation, web applications, data analysis, and many other tasks. You write instructions in a text file, and the Python interpreter executes them.",
        "A program runs statements in order unless control flow changes that order. Start by reading a short example and predicting what each line does.",
      ],
    },
    {
      heading: "Display a message",
      body: [
        "The print() function displays values. Text surrounded by quotation marks is a string; Python prints the text without the quotation marks.",
        "Parentheses are part of a function call. If a closing parenthesis or quotation mark is missing, Python reports a syntax error before the program can run.",
      ],
      code: {
        language: "python",
        label: "Your first message",
        source: 'print("Hello, Python!")',
      },
    },
    {
      heading: "Names make values useful",
      body: [
        "A variable name refers to a value. The equals sign assigns the value on the right to the name on the left. A name lets you reuse a value without typing it again.",
        "Here, topic refers to a string. The f before the second string makes it an f-string: the expression inside braces is evaluated and included in the message.",
      ],
      code: {
        language: "python",
        label: "Store and display a value",
        source: 'topic = "city parks"\nprint(f"Today I am exploring {topic}.")',
      },
    },
    {
      heading: "Experiment and read errors",
      body: [
        "Change the value of topic and predict the new output before running the program. Small changes are a practical way to see how each part works.",
        "If an error appears, read the last line of the message and check the line it points to. Errors are feedback about the program, not a sign that you cannot learn.",
      ],
    },
  ],
  check: {
    question: "What does the name topic refer to in this example?",
    options: [
      "The string value city parks",
      "A Python library",
      "A file on disk",
    ],
    answer: 0,
    feedback: "The variable topic refers to the string value “city parks”.",
  },
  exercise: {
    prompt:
      "Change topic to something you want to learn. Write a print call that includes its value in a sentence.",
    hints: [
      "Assign a quoted string to topic.",
      "Use an f-string and put the variable name in braces.",
    ],
    solution: 'topic = "rivers"\nprint(f"I want to learn about {topic}.")',
  },
  sources: [
    { label: "Python tutorial", url: "https://docs.python.org/3/tutorial/" },
  ],
};

export default lesson;
