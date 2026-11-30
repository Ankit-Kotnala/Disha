import type { Lesson } from "../../data/learning";

const lesson: Lesson = {
  slug: "python-data-summary",
  pathSlug: "python-and-data-foundations",
  title: "Build a small data summary",
  duration: "20 min",
  summary:
    "Combine lists, dictionaries, loops, and functions to answer a question about a small dataset.",
  objectives: [
    "Read a small collection of records",
    "Compute a total and average",
    "Handle an empty collection",
  ],
  prerequisite: "Understand loops, functions, lists, and dictionaries.",
  sections: [
    {
      heading: "Start with a question",
      body: [
        "Suppose you want to know how many visitors came to a park over three days. Each dictionary represents one day, and each visitors value is a non-negative count.",
        "Real datasets can contain missing or invalid values. This small example assumes each record has a visitors key holding a number.",
      ],
      code: {
        language: "python",
        label: "A small dataset",
        source:
          'days = [\n    {"day": "Monday", "visitors": 12},\n    {"day": "Tuesday", "visitors": 18},\n    {"day": "Wednesday", "visitors": 15},\n]\nprint(len(days))  # 3',
      },
    },
    {
      heading: "Calculate a total",
      body: [
        "Start at zero and add each record's visitors value. For these three days, the total is 45.",
        "Put reusable logic in a function so you can try it with other collections.",
      ],
      code: {
        language: "python",
        label: "Sum the records",
        source:
          'def total_visitors(records):\n    total = 0\n    for record in records:\n        total += record["visitors"]\n    return total\n\nsample = [{"visitors": 12}, {"visitors": 18}, {"visitors": 15}]\nprint(total_visitors(sample))  # 45',
      },
    },
    {
      heading: "Calculate an average safely",
      body: [
        "An average is the total divided by the number of records. Dividing by zero raises ZeroDivisionError, so decide what an empty collection should mean before calculating.",
        "This example returns None when there are no records. A caller can then show a helpful message instead of treating missing data as zero.",
      ],
      code: {
        language: "python",
        label: "Handle an empty dataset",
        source:
          'def average_visitors(records):\n    if not records:\n        return None\n    total = sum(record["visitors"] for record in records)\n    return total / len(records)\n\nprint(average_visitors([{"visitors": 12}, {"visitors": 18}]))  # 15.0\nprint(average_visitors([]))  # None',
      },
    },
    {
      heading: "Explain the result",
      body: [
        "A useful summary answers the question and mentions what the data does not show. Three days do not establish a long-term trend, and an average alone does not explain why the counts changed.",
        "Try a different set of counts, a single record, and an empty list. Check your result by hand before trusting the program.",
      ],
    },
  ],
  check: {
    question: "Why does average_visitors check for an empty list?",
    options: [
      "To avoid dividing by zero and represent missing data",
      "To turn all counts into strings",
      "To add an extra record",
    ],
    answer: 0,
    feedback:
      "An empty dataset has no meaningful average, and dividing its total by zero would fail.",
  },
  exercise: {
    prompt:
      "Add a fourth day with 20 visitors to the first dataset and calculate the new total.",
    hints: [
      "Append a dictionary with a day and visitors key.",
      "Add 20 to the original total of 45.",
    ],
    solution:
      'days = [\n    {"day": "Monday", "visitors": 12},\n    {"day": "Tuesday", "visitors": 18},\n    {"day": "Wednesday", "visitors": 15},\n]\ndays.append({"day": "Thursday", "visitors": 20})\nprint(sum(day["visitors"] for day in days))  # 65',
  },
  sources: [
    {
      label: "Python: looping techniques",
      url: "https://docs.python.org/3/tutorial/datastructures.html#looping-techniques",
    },
  ],
};
export default lesson;
