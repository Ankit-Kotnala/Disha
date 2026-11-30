import type { Lesson } from "../../data/learning";

const lesson: Lesson = {
  slug: "python-dictionaries",
  pathSlug: "python-and-data-foundations",
  title: "Dictionaries and tuples",
  duration: "16 min",
  summary:
    "Describe a record with key-value pairs and group related values in tuples.",
  objectives: [
    "Read and update dictionary entries",
    "Handle missing keys",
    "Recognize when a tuple is useful",
  ],
  prerequisite: "Understand variables, lists, and loops.",
  sections: [
    {
      heading: "Store a record",
      body: [
        "A dictionary maps unique keys to values. Keys let you describe the meaning of each value, such as the name and number of visitors for a park.",
        "Use a key in square brackets to read or update its value. Reading a missing key this way raises KeyError.",
      ],
      code: {
        language: "python",
        label: "A dictionary",
        source:
          'park = {"name": "Oak", "visitors": 42}\nprint(park["name"])\npark["visitors"] = 45\nprint(park["visitors"])',
      },
    },
    {
      heading: "Handle a missing key",
      body: [
        "get() returns a default when a key is absent; without a supplied default, that value is None. Check whether a key is present when a missing value needs a different action.",
        "Do not assume that a returned value is present merely because it is truthy: zero and empty strings can be valid values.",
      ],
      code: {
        language: "python",
        label: "Use a default",
        source:
          'park = {"name": "Oak"}\nvisitors = park.get("visitors", 0)\nprint(visitors)  # 0',
      },
    },
    {
      heading: "Visit keys and values",
      body: [
        "items() provides key-value pairs that can be unpacked in a loop. Dictionary insertion order is preserved, but use keys rather than relying on position to find a value.",
      ],
      code: {
        language: "python",
        label: "Iterate over a record",
        source:
          'park = {"name": "Oak", "visitors": 42}\nfor key, value in park.items():\n    print(key, value)',
      },
    },
    {
      heading: "Use a tuple",
      body: [
        "A tuple is an ordered collection whose items cannot be reassigned in place. It is useful for a small fixed group, such as coordinates. A tuple can still contain a mutable object.",
        "A one-item tuple needs a trailing comma, as in (3,).",
      ],
      code: {
        language: "python",
        label: "Unpack a tuple",
        source:
          "location = (28.61, 77.21)\nlatitude, longitude = location\nprint(latitude, longitude)",
      },
    },
  ],
  check: {
    question:
      "What happens when a missing dictionary key is accessed with square brackets?",
    options: [
      "Python raises KeyError",
      "Python always returns zero",
      "Python creates the key",
    ],
    answer: 0,
    feedback:
      "Square-bracket access raises KeyError for an absent key; get() can provide a default.",
  },
  exercise: {
    prompt:
      "Create a dictionary for a book with a title and page count. Print its title.",
    hints: [
      "Use braces with keys and values.",
      "Use the title key in square brackets.",
    ],
    solution:
      'book = {"title": "The River", "pages": 120}\nprint(book["title"])',
  },
  sources: [
    {
      label: "Python: dictionaries",
      url: "https://docs.python.org/3/tutorial/datastructures.html#dictionaries",
    },
    {
      label: "Python: tuples",
      url: "https://docs.python.org/3/tutorial/datastructures.html#tuples-and-sequences",
    },
  ],
};
export default lesson;
