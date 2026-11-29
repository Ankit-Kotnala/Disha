import type { Lesson } from "../../data/learning";

const lesson: Lesson = {
    slug: "what-ai-can-and-cannot-do", pathSlug: "ai-foundations-and-applications", title: "A useful mental model for AI", duration: "14 min",
    summary: "Distinguish a model’s generated answer from a verified fact.",
    objectives: ["Describe a model as a component in a larger product", "Name one way to check an AI output"],
    prerequisite: "None. This is a preview lesson.",
    sections: [
      { heading: "A model is one part of a system", body: "A model learns patterns from examples and can produce likely outputs for new inputs. A product around it still needs an interface, data handling, instructions, quality checks, and a clear purpose." },
      { heading: "Fluent does not mean correct", body: "A generated answer may sound confident and still be incomplete or wrong. For important work, compare it with trusted sources, test the output, and keep a human responsible for the decision." },
    ],
    code: { language: "text", label: "Think in product components", source: "Input → Instructions → Model → Output → Check\n\nA useful product decides what to check before a person relies on the result." },
    check: { question: "Why should you check an AI-generated answer?", options: ["Fluent language can still be inaccurate", "AI always refuses to answer", "A model only works with images"], answer: 0, feedback: "Models can produce plausible but inaccurate answers. Verification is part of responsible use." },
    exercise: { prompt: "Think of an AI feature that summarizes a long article. What should a learner check before sharing its summary?", hints: ["Compare it with the original source.", "Look for missing or invented claims.", "Check that the summary preserves the important context."], solution: "Compare key claims with the article, look for missing context or unsupported details, and keep a link to the original source." },
    sources: [{ label: "NIST: AI Risk Management Framework", url: "https://www.nist.gov/itl/ai-risk-management-framework" }],
  };

export default lesson;
