import type { Lesson } from "../../data/learning";

const lesson: Lesson = {
  slug: "python-setup-and-running",
  pathSlug: "python-and-data-foundations",
  title: "Set up and run Python",
  duration: "12 min",
  summary:
    "Find a Python interpreter, run a file, and understand the difference between Python and your terminal.",
  objectives: [
    "Check whether Python is installed",
    "Run a Python file from a terminal",
    "Identify where Python code should be entered",
  ],
  prerequisite:
    "A computer with a terminal and permission to install Python if needed.",
  sections: [
    {
      heading: "Check your installation",
      body: [
        "Open a terminal and ask for the installed Python 3 version. On macOS and Linux, the command is commonly python3; on Windows, the Python launcher is commonly py. The exact command depends on your installation.",
        "If neither command works, follow the official Python installation instructions for your operating system, then reopen the terminal.",
      ],
      code: {
        language: "shell",
        label: "Check Python",
        source: "python3 --version\n# On Windows, try: py --version",
      },
    },
    {
      heading: "Write a program",
      body: [
        "Create a plain-text file named hello.py in a folder you can find. The .py extension identifies a Python source file. Add the following line and save the file.",
      ],
      code: {
        language: "python",
        label: "hello.py",
        source: 'print("Hello from Python!")',
      },
    },
    {
      heading: "Run the file",
      body: [
        "In your terminal, change to the folder containing hello.py, then run it with your Python command. The terminal command launches the interpreter; the contents of the file are Python code.",
        "If the terminal cannot find the file, check your current directory and the file name. On Windows, use py hello.py if that is how your Python installation is configured.",
      ],
      code: {
        language: "shell",
        label: "Run the program",
        source: "python3 hello.py\n# On Windows, try: py hello.py",
      },
    },
    {
      heading: "Use the interactive prompt",
      body: [
        "Running python3 without a file opens an interactive Python prompt. Enter a Python expression there and see the result immediately. Use exit() to leave it and return to the terminal.",
        "Do not paste terminal commands such as python3 hello.py into the Python prompt; those commands belong in the terminal.",
      ],
    },
  ],
  check: {
    question: "Where do you enter the command to run hello.py?",
    options: [
      "In a terminal",
      "Inside the Python source file",
      "Inside a string",
    ],
    answer: 0,
    feedback:
      "The terminal launches Python with the saved file as an argument.",
  },
  exercise: {
    prompt: "Create a file that prints your name and run it from the terminal.",
    hints: [
      "Save a file ending in .py.",
      "Run Python with the file name as an argument.",
    ],
    solution:
      'Create hello.py containing print("My name is Sam"), then run python3 hello.py or py hello.py.',
  },
  sources: [
    {
      label: "Python setup and usage",
      url: "https://docs.python.org/3/using/index.html",
    },
    {
      label: "Using the Python interpreter",
      url: "https://docs.python.org/3/tutorial/interpreter.html",
    },
  ],
};
export default lesson;
