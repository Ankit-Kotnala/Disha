import type { Lesson } from "../../data/learning";

const lesson: Lesson = {
  slug: "python-lists",
  pathSlug: "python-and-data-foundations",
  title: "Work with lists",
  duration: "16 min",
  summary: "Store an ordered collection, select items, and make safe changes.",
  objectives: [
    "Create and index lists",
    "Add and remove items",
    "Use a slice and understand a shallow copy",
  ],
  prerequisite: "Understand variables and loops.",
  sections: [
    {
      heading: "Create and access a list",
      body: [
        "A list is an ordered, mutable collection. Use square brackets to create one and zero-based indexes to access its items. A negative index counts from the end.",
        "Accessing an index that does not exist raises IndexError. Check the length when the list may be empty.",
      ],
      code: {
        language: "python",
        label: "Read items",
        source:
          'topics = ["Python", "SQL", "Git"]\nprint(topics[0])   # Python\nprint(topics[-1])  # Git\nprint(len(topics))',
      },
    },
    {
      heading: "Change a list",
      body: [
        "append() adds one item to the end. remove() removes the first equal value and raises ValueError if it is absent. pop() removes and returns an item at an index.",
        "These methods modify the existing list; append() does not return the updated list.",
      ],
      code: {
        language: "python",
        label: "Update items",
        source:
          'topics = ["Python", "SQL"]\ntopics.append("Git")\ntopics.remove("SQL")\nprint(topics)  # [\'Python\', \'Git\']',
      },
    },
    {
      heading: "Take a slice",
      body: [
        "A slice uses a start and an excluded stop position. topics[0:2] contains the first two elements. A full slice topics[:] creates a new, shallow list.",
        "A shallow copy contains references to the same nested objects. Simply assigning another name to the original list does not create a copy.",
      ],
      code: {
        language: "python",
        label: "Copy a list",
        source:
          'topics = ["Python", "SQL", "Git"]\nfirst_two = topics[:2]\ncopy = topics[:]\ncopy.append("HTML")\nprint(first_two)\nprint(topics)',
      },
    },
    {
      heading: "Iterate over items",
      body: [
        "Use a for loop to inspect each item. Avoid changing the size of the same list while iterating over it; create a new list or iterate over a copy when appropriate.",
      ],
    },
  ],
  check: {
    question: "What does topics[0] select?",
    options: ["The first item", "The last item", "The whole list"],
    answer: 0,
    feedback:
      "Python indexes lists from zero, so index 0 is the first position.",
  },
  exercise: {
    prompt:
      "Create a list of three skills, add a fourth, and print the first two.",
    hints: ["Use append() to add an item.", "Use [:2] for the first two."],
    solution:
      'skills = ["Python", "SQL", "Git"]\nskills.append("HTML")\nprint(skills[:2])',
  },
  sources: [
    {
      label: "Python: lists",
      url: "https://docs.python.org/3/tutorial/datastructures.html#more-on-lists",
    },
  ],
};
export default lesson;
