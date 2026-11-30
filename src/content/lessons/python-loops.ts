import type { Lesson } from "../../data/learning";

const lesson: Lesson = {
  slug: "python-loops",
  pathSlug: "python-and-data-foundations",
  title: "Repeat work with loops",
  duration: "15 min",
  summary: "Use for and while loops to repeat work and keep track of results.",
  objectives: [
    "Iterate over a sequence",
    "Use range() and enumerate()",
    "Stop a loop safely",
  ],
  prerequisite: "Understand variables and if statements.",
  sections: [
    {
      heading: "Visit each item",
      body: [
        "A for loop takes each item from an iterable and runs an indented block. In this example, the name park refers to a different string on each pass.",
        "A descriptive loop variable helps explain what each item represents.",
      ],
      code: {
        language: "python",
        label: "Iterate over a list",
        source:
          'parks = ["Oak", "River", "Hill"]\nfor park in parks:\n    print(park)',
      },
    },
    {
      heading: "Count with range",
      body: [
        "range(3) produces 0, 1, and 2. The stop value is excluded. range(1, 4) produces 1, 2, and 3.",
        "Use enumerate() when you need both an index and the item; its optional start argument changes the displayed count.",
      ],
      code: {
        language: "python",
        label: "Number items",
        source:
          'parks = ["Oak", "River", "Hill"]\nfor position, park in enumerate(parks, start=1):\n    print(position, park)',
      },
    },
    {
      heading: "Build a result",
      body: [
        "Initialize an accumulator before the loop, update it inside the loop, and use the final result afterwards. Here total starts at zero and increases for each daily count.",
      ],
      code: {
        language: "python",
        label: "Add counts",
        source:
          "counts = [8, 12, 10]\ntotal = 0\nfor count in counts:\n    total += count\nprint(total)  # 30",
      },
    },
    {
      heading: "While loops and stopping",
      body: [
        "A while loop continues while its condition is true. Make sure something in the loop can change that condition, or the loop may never stop. break exits the nearest loop; continue skips to its next iteration.",
      ],
      code: {
        language: "python",
        label: "Count down",
        source:
          'remaining = 3\nwhile remaining > 0:\n    print(remaining)\n    remaining -= 1\nprint("Done")',
      },
    },
  ],
  check: {
    question: "Which numbers are produced by range(3)?",
    options: ["0, 1, 2", "1, 2, 3", "0, 1, 2, 3"],
    answer: 0,
    feedback: "range starts at zero by default and excludes the stop value.",
  },
  exercise: {
    prompt: "Use a loop to add the numbers in [4, 6, 2] and print the total.",
    hints: [
      "Start a total at zero.",
      "Add each number to total inside the loop.",
    ],
    solution:
      "total = 0\nfor number in [4, 6, 2]:\n    total += number\nprint(total)  # 12",
  },
  sources: [
    {
      label: "Python: for statements",
      url: "https://docs.python.org/3/tutorial/controlflow.html#for-statements",
    },
  ],
};
export default lesson;
