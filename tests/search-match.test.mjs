import test from "node:test";
import assert from "node:assert/strict";
import { scoreSearch } from "../src/utils/search-match.ts";

test("Java ranks ahead of JavaScript while both match a Java prefix", () => {
  const java = scoreSearch("java", "Java", "java programming language");
  const javascript = scoreSearch("java", "JavaScript", "javascript web programming");
  assert.notEqual(java, null);
  assert.notEqual(javascript, null);
  assert.ok(java < javascript);
  assert.equal(scoreSearch("javascript", "Java", "java programming language"), null);
});

test("common aliases and typing mistakes find relevant learning material", () => {
  assert.equal(scoreSearch("js", "JavaScript", "javascript web programming"), 0);
  assert.notEqual(scoreSearch("pyhton", "Python", "python programming"), null);
  assert.ok(scoreSearch("pyhton", "Python", "python programming") < scoreSearch("pyhton", "Meet Python", "meet python programming"));
  assert.notEqual(scoreSearch("javscript", "JavaScript", "javascript web programming"), null);
  assert.notEqual(scoreSearch("python variable", "Meet Python", "python names and variable values"), null);
});

test("aliases and typo matching do not return unrelated topics", () => {
  assert.equal(scoreSearch("ml", "HTML", "html markup and web pages"), null);
  assert.equal(scoreSearch("pyhton", "Java", "java programming language"), null);
  assert.equal(scoreSearch("not-a-real-technology", "Python", "python programming"), null);
});
