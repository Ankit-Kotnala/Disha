const optionIds = ['a', 'b', 'c', 'd'];

/**
 * Expand the compact, reviewed authoring packs into the question shape consumed
 * by the static site and the MongoDB content importer.
 * @param {Array<{courseId:string,reference:{label:string,url:string},questions:Array<[string,string,string,string,string[],string]>}>} packs
 */
export function expandQuestionPacks(packs) {
  return packs.flatMap((pack, packIndex) => pack.questions.map((row, index) => {
    const [topic, difficulty, prompt, answer, distractors, explanation] = row;
    const answerIndex = (index * 3 + packIndex) % optionIds.length;
    let distractorIndex = 0;
    const options = optionIds.map((id, optionIndex) => ({
      id,
      text: optionIndex === answerIndex ? answer : distractors[distractorIndex++],
    }));
    const stableSlug = `${topic} ${prompt}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 56)
      .replace(/-$/g, '');

    return {
      id: `${pack.courseId}-expanded-${stableSlug}`,
      courseId: pack.courseId,
      topic,
      difficulty,
      prompt,
      options,
      answerId: optionIds[answerIndex],
      explanation,
      references: [{ ...pack.reference }],
      status: 'reviewed-draft',
    };
  }));
}
