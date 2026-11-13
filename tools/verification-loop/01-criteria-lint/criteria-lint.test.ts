import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { lintCriteria } from "./criteria-lint.ts";
import { verdict } from "../shared/index.ts";

describe("Phase 1: Criteria Lint", () => {
  it("C-01: detects invalid criteria count for choice type (< 2)", () => {
    const code = `
      const q = {
        type: "choice",
        instructions: "Pick one",
        criteria: {
          only_one: "Single option"
        }
      };
    `;
    const findings = lintCriteria(code);
    const c01 = findings.filter((f) => f.checkId === "C-01");
    assert.ok(c01.length >= 1);
    assert.equal(c01[0].severity, "defect");
    assert.match(String(c01[0].message), /Choice question has 1 option/);
  });

  it("C-01: detects invalid criteria count for score type (< 2)", () => {
    const code = `
      const q = {
        type: "score",
        instructions: "Rate it",
        criteria: ["single level"]
      };
    `;
    const findings = lintCriteria(code);
    const c01 = findings.filter((f) => f.checkId === "C-01");
    assert.ok(c01.length >= 1);
    assert.equal(c01[0].severity, "defect");
    assert.match(String(c01[0].message), /Score question has 1 criteria level/);
  });

  it("C-02: detects duplicate criterion keys", () => {
    const code = `
      const q = {
        type: "choice",
        criteria: {
          foo: "First foo",
          bar: "Bar option",
          foo: "Duplicate foo"
        }
      };
    `;
    const findings = lintCriteria(code);
    const c02 = findings.filter((f) => f.checkId === "C-02");
    assert.ok(c02.length >= 1);
    assert.equal(c02[0].severity, "defect");
    assert.match(String(c02[0].message), /Duplicate criterion key 'foo'/);
  });

  it("C-03: detects instructions mentioning label without criteria key", () => {
    const code = `
      const q = {
        type: "choice",
        instructions: "Classify as accepted or rejected based on quality",
        criteria: {
          accepted: "Meets standards",
          pending: "Needs more info"
        }
      };
    `;
    const findings = lintCriteria(code);
    const c03 = findings.filter((f) => f.checkId === "C-03");
    assert.ok(c03.length >= 1);
    assert.equal(c03[0].severity, "flaw");
    assert.match(String(c03[0].message), /rejected/);
  });

  it("C-04: detects empty criteria description", () => {
    const codeArray = `
      const q = {
        type: "score",
        criteria: ["low", "", "high"]
      };
    `;
    const findingsArray = lintCriteria(codeArray);
    const c04Array = findingsArray.filter((f) => f.checkId === "C-04");
    assert.ok(c04Array.length >= 1);

    const codeObj = `
      const q = {
        type: "choice",
        criteria: {
          good: "Valid",
          bad: ""
        }
      };
    `;
    const findingsObj = lintCriteria(codeObj);
    const c04Obj = findingsObj.filter((f) => f.checkId === "C-04");
    assert.ok(c04Obj.length >= 1);
  });

  it("C-05: detects non-monotonic score criteria", () => {
    const code = `
      const q = {
        type: "score",
        criteria: ["low quality", "high quality", "low quality"]
      };
    `;
    const findings = lintCriteria(code);
    const c05 = findings.filter((f) => f.checkId === "C-05");
    assert.ok(c05.length >= 1);
    assert.equal(c05[0].severity, "flaw");
    assert.match(String(c05[0].message), /Duplicate level description/);
  });

  it("clean criteria produces zero findings and passes verdict", () => {
    const cleanChoice = `
      const q = {
        type: "choice",
        instructions: "Classify as pass or fail",
        criteria: {
          pass: "Meets all criteria",
          fail: "Fails one or more criteria"
        }
      };
    `;
    const findings = lintCriteria(cleanChoice);
    assert.equal(findings.length, 0);

    const v = verdict("criteria-lint", findings);
    assert.equal(v.verdict, "clean");
  });

  it("multiple files evaluated together produce combined verdict", () => {
    const badCode1 = `const q = { type: "choice", criteria: { single: "one" } };`;
    const badCode2 = `const q = { type: "score", criteria: [""] };`;

    const f1 = lintCriteria(badCode1, { filepath: "evals/test1.js" });
    const f2 = lintCriteria(badCode2, { filepath: "evals/test2.js" });
    const allFindings = [...f1, ...f2];

    const v = verdict("criteria-lint", allFindings);
    assert.equal(v.verdict, "finding");
    assert.ok(v.findings.length >= 2);
  });
});
