import type { Lesson } from "../../data/learning";

const lesson: Lesson = {
  slug: "python-files",
  pathSlug: "python-and-data-foundations",
  title: "Read and write files",
  duration: "16 min",
  summary:
    "Work with text files using with, explicit encoding, and careful error handling.",
  objectives: [
    "Read a text file safely",
    "Understand write and append modes",
    "Handle a missing file",
  ],
  prerequisite: "Understand strings, loops, and exceptions.",
  sections: [
    {
      heading: "Read a file",
      body: [
        "open() opens a file and returns a file object. A with block closes it when the block ends, even if an exception occurs. Specify UTF-8 when that is the file's encoding.",
        "The example expects a file named notes.txt in the program's current working directory. A missing file raises FileNotFoundError.",
      ],
      code: {
        language: "python",
        label: "Read a text file",
        source:
          'with open("notes.txt", "r", encoding="utf-8") as file:\n    contents = file.read()\nprint(contents)',
      },
    },
    {
      heading: "Read one line at a time",
      body: [
        'For a large text file, iterate over the file object instead of reading everything into one string. Each line normally includes its newline; rstrip("\\n") removes the newline character from its end.',
      ],
      code: {
        language: "python",
        label: "Visit each line",
        source:
          'with open("notes.txt", encoding="utf-8") as file:\n    for line in file:\n        print(line.rstrip("\\n"))',
      },
    },
    {
      heading: "Write deliberately",
      body: [
        'The mode "w" creates a file or truncates an existing one before writing. Use it only when replacing existing contents is intended. Mode "a" appends to an existing file or creates it if needed.',
        "Paths can be relative to the current working directory or absolute. Check which folder your program is using before writing.",
      ],
      code: {
        language: "python",
        label: "Append a note",
        source:
          'with open("notes.txt", "a", encoding="utf-8") as file:\n    file.write("One new idea\\n")',
      },
    },
    {
      heading: "Handle a missing file",
      body: [
        "Catch FileNotFoundError when a file may be absent and you can offer a useful next step. Other errors, such as permission problems, may need different handling.",
      ],
      code: {
        language: "python",
        label: "Missing file",
        source:
          'try:\n    with open("notes.txt", encoding="utf-8") as file:\n        print(file.read())\nexcept FileNotFoundError:\n    print("Create notes.txt before running this example.")',
      },
    },
  ],
  check: {
    question: 'What can opening an existing file in write mode ("w") do?',
    options: ["Replace its contents", "Only read the file", "Always append"],
    answer: 0,
    feedback:
      "Write mode truncates an existing file; append mode adds to it instead.",
  },
  exercise: {
    prompt:
      "Write a program that reads notes.txt and prints its contents, or reports that the file is missing.",
    hints: [
      'Use with open(..., encoding="utf-8").',
      "Catch FileNotFoundError.",
    ],
    solution:
      'try:\n    with open("notes.txt", encoding="utf-8") as file:\n        print(file.read())\nexcept FileNotFoundError:\n    print("notes.txt was not found.")',
  },
  sources: [
    {
      label: "Python: reading and writing files",
      url: "https://docs.python.org/3/tutorial/inputoutput.html#reading-and-writing-files",
    },
  ],
};
export default lesson;
