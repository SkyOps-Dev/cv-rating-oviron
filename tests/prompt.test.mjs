import test from "node:test";
import assert from "node:assert/strict";
import { buildAnalysisPrompt } from "../src/prompt.js";

test("buildAnalysisPrompt contains role and cv text", () => {
  const prompt = buildAnalysisPrompt("Backend Engineer role", "Candidate has Node.js and AWS experience");

  assert.match(prompt, /Backend Engineer role/);
  assert.match(prompt, /Node\.js and AWS experience/);
  assert.match(prompt, /"score"/);
});
