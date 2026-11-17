import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { lintPrompt, extractState } from "./prompt-lint.ts";
import { verdict } from "../shared/index.ts";

describe("Phase 3: Prompt Lint", () => {
  it("P-01: flags state exceeding hard cap (30k chars)", () => {
    const largeState = "x".repeat(31_000);
    const prompt = `<state>${largeState}</state>`;
    const findings = lintPrompt(prompt);
    const p01 = findings.filter((f) => f.checkId === "P-01");
    assert.ok(p01.length >= 1);
    assert.equal(p01[0].severity, "defect");
    assert.match(String(p01[0].message), /exceeds hard budget/i);
  });

  it("P-01: warns on state exceeding warn cap (24k chars)", () => {
    const warnState = "x".repeat(25_000);
    const prompt = `<state>${warnState}</state>`;
    const findings = lintPrompt(prompt);
    const p01 = findings.filter((f) => f.checkId === "P-01");
    assert.ok(p01.length >= 1);
    assert.equal(p01[0].severity, "flaw");
    assert.match(String(p01[0].message), /warn threshold/i);
  });

  it("P-02: detects unclosed XML tags", () => {
    // The closing tag is absent, not commented out: a comment containing
    // </state> still balances the pair and the old fixture passed for that
    // reason rather than because the check works.
    const prompt = `
      <state>
        Some code content here
    `;
    const findings = lintPrompt(prompt);
    const p02 = findings.filter((f) => f.checkId === "P-02");
    assert.ok(p02.length >= 1);
    assert.equal(p02[0].severity, "defect");
    assert.match(String(p02[0].message), /Unbalanced <state> tags/);
  });

  it("P-03: flags multiple questions in single call", () => {
    const prompt = `
      const call = {
        state: "<state>hello</state>",
        questions: {
          q1: { type: "choice", instructions: "First" },
          q2: { type: "choice", instructions: "Second" }
        }
      };
    `;
    const findings = lintPrompt(prompt);
    const p03 = findings.filter((f) => f.checkId === "P-03");
    assert.ok(p03.length >= 1);
    assert.equal(p03[0].severity, "flaw");
    assert.match(String(p03[0].message), /Multiple questions/);
  });

  it("P-04: flags prompt lacking state delimiters and using template vars", () => {
    const longPromptWithoutState =
      "This is a prompt that does not have any state tags. ".repeat(6) +
      "Here is {{unescaped_var}} and ${another_var}.";
    const findings = lintPrompt(longPromptWithoutState);
    const p04 = findings.filter((f) => f.checkId === "P-04");
    assert.ok(p04.length >= 1);
  });

  it("P-04: an agent task is not asked for state delimiters, an unfilled variable still fires", () => {
    const task = "Get the export setup ready and tell me where we end up. ".repeat(6);
    assert.deepEqual(lintPrompt(task, { task: true }), []);
    assert.equal(lintPrompt(task).filter((f) => f.checkId === "P-04").length, 1);
    const unfilled = lintPrompt(`${task} Use {{branch}}.`, { task: true });
    assert.deepEqual(
      unfilled.map((f) => f.checkId),
      ["P-04"],
    );
  });

  it("P-05: detects conversational boilerplate", () => {
    const prompt = `
      <state>valid state</state>
      Please evaluate the following code as an AI assistant.
      Let's think step by step.
    `;
    const findings = lintPrompt(prompt);
    const p05 = findings.filter((f) => f.checkId === "P-05");
    assert.ok(p05.length >= 1);
    assert.equal(p05[0].severity, "note");
  });

  it("extractState extracts from <state> tags, manifest fixture, and property", () => {
    // From tag
    assert.equal(extractState("<state>tag content</state>").trim(), "tag content");

    // From property
    assert.ok(
      extractState("const x = { state: 'prop content', questions }").includes("prop content"),
    );

    // Fallback to full content
    assert.equal(extractState("raw content"), "raw content");
  });

  it("clean prompt produces zero findings and passes verdict", () => {
    const cleanPrompt = `<state>function add(a, b) { return a + b; }</state>`;
    const findings = lintPrompt(cleanPrompt);
    assert.equal(findings.length, 0);

    const v = verdict("prompt-lint", findings);
    assert.equal(v.verdict, "clean");
  });
});
