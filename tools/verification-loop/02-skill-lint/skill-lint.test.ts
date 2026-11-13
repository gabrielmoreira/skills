import test from "node:test";
import assert from "node:assert/strict";
import {
  staticFindings,
  parseFrontmatter,
  lintSkill,
  smellQuestions,
  routingQuestions,
} from "./skill-lint.ts";

import { errorResponse, fakeFetch, okJson } from "../shared/testing.ts";
import type { JevAnswer } from "../shared/index.ts";

const ok = (answers: Record<string, JevAnswer>): typeof globalThis.fetch =>
  fakeFetch(() => okJson(answers)).fetch;
const cleanAnswers = (keys: Record<string, unknown>): Record<string, JevAnswer> =>
  Object.fromEntries(Object.keys(keys).map((key) => [key, { noul: 0.1 }]));

const goodSkill = `---
name: sample-skill
description: Reviews changes for X. Decline for Y situations.
---
Do the thing. Verify against the fixture before claiming success.
`;
const rule = {
  "keep-it.md": authoredRule("keep-it"),
};

test("parseFrontmatter reads fields and returns {} without a block", () => {
  assert.equal(parseFrontmatter(goodSkill).name, "sample-skill");
  assert.deepEqual(parseFrontmatter("no block here"), {});
});

test("static: missing description, name mismatch, and long bodies fire with locations", () => {
  const noDesc = "---\nname: sample-skill\n---\n" + "body\n".repeat(600);
  const codes = staticFindings({ skillName: "other", skill: noDesc, ruleFiles: {} }).map(
    (f) => f.checkId,
  );
  for (const c of ["MISSING_DESCRIPTION", "NAME_MISMATCH", "SKILL_BODY_TOO_LONG"])
    assert.ok(codes.includes(c), codes.join(","));
});

test("static: description over the 700 ceiling and an entry at 20,000 bytes are flagged, and the limits are exact", () => {
  const entry = (description: string, body: string) =>
    `---\nname: sample-skill\ndescription: ${description}\n---\n${body}`;
  const codes = (text: string) =>
    staticFindings({ skillName: "sample-skill", skill: text, ruleFiles: {} }).map((f) => f.checkId);
  assert.ok(codes(entry("a".repeat(701), "body\n")).includes("DESCRIPTION_OVER_CEILING"));
  assert.ok(!codes(entry("a".repeat(700), "body\n")).includes("DESCRIPTION_OVER_CEILING"));
  const over = codes(entry("a".repeat(1025), "body\n"));
  assert.ok(over.includes("DESCRIPTION_TOO_LONG") && !over.includes("DESCRIPTION_OVER_CEILING"));
  const head = entry("Short.", "");
  const fill = (bytes: number) => head + "x".repeat(bytes - Buffer.byteLength(head));
  assert.ok(codes(fill(20_000)).includes("SKILL_FILE_TOO_LARGE"));
  assert.ok(!codes(fill(19_999)).includes("SKILL_FILE_TOO_LARGE"));
  // Bytes, not characters: 6,700 three-byte characters are 20,100 bytes.
  assert.ok(codes(head + "\u20ac".repeat(6_700)).includes("SKILL_FILE_TOO_LARGE"));
});

test("static: overlong rule and empty rule fire", () => {
  const codes = staticFindings({
    skillName: "s",
    skill: goodSkill,
    ruleFiles: { big: "x\n".repeat(200), empty: "\n\n" },
  }).map((f) => f.checkId);
  for (const c of ["RULE_TOO_LONG", "EMPTY_RULE"]) assert.ok(codes.includes(c), codes.join(","));
});
test("static: a Windows path in skill instructions yields BP", () => {
  const withBackslashPath = `${goodSkill}\nThe local file is C:\\Users\\example\\private.txt.\n`;
  const findings = staticFindings({
    skillName: "sample-skill",
    skill: withBackslashPath,
    ruleFiles: {},
  });
  assert.ok(
    findings.some((finding) => finding.checkId === "BP" && finding.location === "SKILL.md"),
    JSON.stringify(findings),
  );
});

test("static: clean skill is clean", () => {
  assert.deepEqual(
    staticFindings({
      skillName: "sample-skill",
      skill: `${goodSkill}\nRead rules/keep-it.md.`,
      ruleFiles: rule,
    }),
    [],
  );
});

test("battery keys are stable (the questions are the instrument)", () => {
  assert.deepEqual(Object.keys(smellQuestions()).sort(), [
    "buried_gotcha",
    "context_bloat",
    "missing_decision_tree",
    "no_validation_step",
    "rationalization_loophole",
    "undelegated_detail",
  ]);
  assert.deepEqual(Object.keys(routingQuestions()).sort(), [
    "activation_adequacy",
    "no_conflict_precedence",
    "no_verification_loop",
  ]);
});

test("lintSkill: planted defect (no validation step, no decline guidance) yields semantic findings", async () => {
  const defective =
    "---\nname: s\ndescription: Does X.\n---\nAlways run the full series: build, tag, publish.\n";
  const res = await lintSkill(
    { skillName: "s", skill: defective, ruleFiles: {} },
    {
      key: "k",
      fetch: ok({ ...cleanAnswers(SMELL_ANSWERS), ...cleanAnswers(ROUTING_ANSWERS) }),
    },
  );
  assert.equal(res.verdict, "clean"); // low probabilities: no findings
  const firing = await lintSkill(
    { skillName: "s", skill: defective, ruleFiles: {} },
    {
      key: "k",
      fetch: ok({
        no_validation_step: { noul: 0.9 },
        undelegated_detail: { noul: 0.1 },
        rationalization_loophole: { noul: 0.1 },
        missing_decision_tree: { noul: 0.1 },
        buried_gotcha: { noul: 0.1 },
        context_bloat: { noul: 0.1 },
        activation_adequacy: { noul: 0.9 },
        no_verification_loop: { noul: 0.9 },
      }),
    },
  );
  assert.equal(firing.verdict, "finding");
  for (const c of ["SMELL_NO_VALIDATION_STEP", "ACTIVATION_INADEQUATE", "NO_VERIFICATION_LOOP"]) {
    assert.ok(
      firing.findings.some((f) => f.checkId === c),
      firing.findings.map((f) => f.checkId).join(","),
    );
  }
});

test("lintSkill: RULE_UNVERIFIABLE fires per rule file with its location", async () => {
  const res = await lintSkill(
    { skillName: "sample-skill", skill: goodSkill, ruleFiles: rule },
    {
      key: "k",
      fetch: fakeFetch((request) => {
        const state = JSON.parse(String(request.body.state)); // assembleState returns a JSON string
        return okJson(
          state.rule === "keep-it.md" ? { failable: { noul: 0.9 } } : { failable: { noul: 0.1 } },
        );
      }).fetch,
    },
  );
  assert.ok(
    res.findings.some(
      (f) => f.checkId === "RULE_UNVERIFIABLE" && f.location === "rules/keep-it.md",
    ),
    JSON.stringify(res.findings),
  );
});

test("lintSkill: transport failure lands in unknown, verdict is honest", async () => {
  const res = await lintSkill(
    { skillName: "s", skill: goodSkill, ruleFiles: {} },
    {
      key: "k",
      fetch: fakeFetch(() => errorResponse(500, "boom")).fetch,
    },
  );
  assert.equal(res.verdict, "unknown");
  assert.ok(res.unknown.length > 0);
});

test("lintSkill: screen status stamped in meta", async () => {
  const res = await lintSkill(
    { skillName: "s", skill: goodSkill, ruleFiles: {} },
    { key: "k", fetch: ok({ ...cleanAnswers(SMELL_ANSWERS), ...cleanAnswers(ROUTING_ANSWERS) }) },
  );
  assert.equal(res.meta.status, "screen");
});

const SMELL_ANSWERS = smellQuestions();
const ROUTING_ANSWERS = routingQuestions();

test("static C-00: absent installed entry is a named input defect", () => {
  const input = { skillName: "sample-skill", skill: "", entryExists: false };
  assert.ok(staticFindings(input).some((finding) => finding.checkId === "MISSING_SKILL_ENTRY"));
  assert.deepEqual(staticFindings({ skillName: "sample-skill", skill: goodSkill }), []);
});

test("static C-03: a local rule omitted from both gate and prose is unreachable", () => {
  const input = { skillName: "sample-skill", skill: goodSkill, ruleFiles: rule };
  assert.ok(staticFindings(input).some((finding) => finding.checkId === "UNROUTED_RULE"));
  assert.deepEqual(staticFindings({ ...input, skill: `${goodSkill}\nRead rules/keep-it.md.` }), []);
});

test("static C-04: unresolved local and collection rule references are reported", () => {
  const input = {
    skillName: "sample-skill",
    skill: `${goodSkill}\nRead rules/missing.md and skill://neighbor/rules/absent.md.`,
    referenceExists: { "neighbor/rules/absent.md": false },
  };
  const findings = staticFindings(input);
  assert.equal(
    findings.filter((finding) => finding.checkId === "UNRESOLVED_RULE_REFERENCE").length,
    2,
  );
  assert.deepEqual(
    staticFindings({
      ...input,
      ruleFiles: { "missing.md": authoredRule("missing") },
      referenceExists: { "neighbor/rules/absent.md": true },
    }),
    [],
  );
});

test("static C-07: rule prose budget excludes metadata and bounded code examples", () => {
  const input = { skillName: "sample-skill", skill: `${goodSkill}\nRead rules/keep-it.md.` };
  assert.ok(
    staticFindings({ ...input, ruleFiles: { "keep-it.md": "word ".repeat(450) } }).some(
      (finding) => finding.checkId === "RULE_PROSE_TOO_LONG",
    ),
  );
  assert.deepEqual(
    staticFindings({
      ...input,
      ruleFiles: {
        "keep-it.md": `---\nreferences: ${"ref ".repeat(100)}\n---\n${"word ".repeat(449)}\n\`\`\`ts\n${"code ".repeat(20)}\n\`\`\``,
      },
    }).filter((finding) => ["RULE_PROSE_TOO_LONG", "RULE_READ_TOO_LONG"].includes(finding.checkId)),
    [],
  );
});

test("static C-07: total rule read budget still bounds an example", () => {
  const input = { skillName: "sample-skill", skill: `${goodSkill}\nRead rules/keep-it.md.` };
  const text = (words: number) => `Short decision.\n\`\`\`ts\n${"code ".repeat(words)}\n\`\`\``;
  assert.ok(
    staticFindings({ ...input, ruleFiles: { "keep-it.md": text(600) } }).some(
      (finding) => finding.checkId === "RULE_READ_TOO_LONG",
    ),
  );
  assert.deepEqual(
    staticFindings({ ...input, ruleFiles: { "keep-it.md": text(590) } }).filter(
      (finding) => finding.checkId === "RULE_READ_TOO_LONG",
    ),
    [],
  );
});

test("static C-08: an unclosed fence cannot swallow the following instruction", () => {
  assert.ok(
    staticFindings({ skillName: "sample-skill", skill: `${goodSkill}\n\`\`\`ts\ncode` }).some(
      (finding) => finding.checkId === "UNBALANCED_FENCE",
    ),
  );
  assert.deepEqual(
    staticFindings({ skillName: "sample-skill", skill: `${goodSkill}\n\`\`\`ts\ncode\n\`\`\`` }),
    [],
  );
});

test("static C-12: malformed frontmatter in an auxiliary document is not ignored", () => {
  const input = {
    skillName: "sample-skill",
    skill: goodSkill,
    markdownFiles: { "extra.md": '---\nname: "unterminated\n---\n' },
  };
  assert.ok(staticFindings(input).some((finding) => finding.checkId === "INVALID_FRONTMATTER"));
  assert.deepEqual(
    staticFindings({
      ...input,
      markdownFiles: {
        "extra.md": '---\nname: "quoted"\nreferences: [one, "two"]\n---\n',
      },
    }),
    [],
  );
});

test("static C-04: rule pointers in frontmatter references must also resolve", () => {
  const input = {
    skillName: "sample-skill",
    skill: `${goodSkill}\nRead rules/keep-it.md.`,
    ruleFiles: {
      "keep-it.md": "---\nreferences: [rules/missing.md]\n---\nInspect the change.\n",
    },
  };
  assert.ok(
    staticFindings(input).some((finding) => finding.checkId === "UNRESOLVED_RULE_REFERENCE"),
  );
  assert.deepEqual(
    staticFindings({
      ...input,
      ruleFiles: {
        "keep-it.md": authoredRule("keep-it").replace(
          "references: []",
          "references: [rules/keep-it.md]",
        ),
      },
    }),
    [],
  );
});

test("static C-12: malformed quotes in block sequence elements are not accepted", () => {
  const input = {
    skillName: "sample-skill",
    skill: `${goodSkill}\nRead rules/keep-it.md.`,
    ruleFiles: {
      "keep-it.md": '---\nreferences:\n  - "unterminated\n---\nInspect the change.\n',
    },
  };
  assert.ok(staticFindings(input).some((finding) => finding.checkId === "INVALID_FRONTMATTER"));
  assert.deepEqual(
    staticFindings({
      ...input,
      ruleFiles: {
        "keep-it.md": authoredRule("keep-it").replace(
          "references: []",
          'references:\n  - "quoted"',
        ),
      },
    }),
    [],
  );
});

test("static C-12: each frontmatter rejection has a near-miss control that passes", () => {
  const findingsFor = (front: string) =>
    staticFindings({
      skillName: "sample-skill",
      skill: goodSkill,
      markdownFiles: { "extra.md": `---\n${front}\n---\nBody.\n` },
    });
  const cases: [string, string, string][] = [
    ["unclosed block", "---\nname: x\nBody.", ""],
    ["duplicate key", "name: a\nname: b", "name: a\ntitle: b"],
    ["duplicate nested key", "meta:\n  a: 1\n  a: 2", "meta:\n  a: 1\n  b: 2"],
    ["tab indentation", "description: >-\n\tfolded", "description: >-\n  folded"],
    ["plain scalar with colon", "description: Use when: always", 'description: "Use when: always"'],
    ["plain scalar indicator", "description: @handle", "description: handle@example"],
    ["unterminated quote", "name: 'open", "name: 'it''s closed'"],
    ["trailing content after quote", 'name: "a" b', 'name: "a" # comment'],
    ["unclosed flow sequence", "references: [a, b", "references: [a, 'b, c']"],
    ["mixed block", "references:\n  - a\n  b: c", "references:\n  - a\n  - b"],
    ["indented top-level key", "  name: x", "name: x"],
  ];
  for (const [label, invalid, valid] of cases) {
    const bad =
      label === "unclosed block"
        ? staticFindings({
            skillName: "sample-skill",
            skill: goodSkill,
            markdownFiles: { "extra.md": invalid },
          })
        : findingsFor(invalid);
    assert.ok(
      bad.some((finding) => finding.checkId === "INVALID_FRONTMATTER"),
      `${label}: invalid form was accepted`,
    );
    if (valid) assert.deepEqual(findingsFor(valid), [], `${label}: valid control was rejected`);
  }
});

function authoredRule(name: string) {
  return `---
id: sample-skill.${name}
owner: sample-skill
canonical: true
severity: flaw
references: []
---
Decision: Inspect the behavior.
Use when: A change needs review.
Do: Read the change.
Avoid: Unsupported claims.
Example (one instance): A bounded review.
Verify: Confirm the result.
`;
}
const authoredInput = {
  skillName: "sample-skill",
  skill: `${goodSkill}\n| Change | \`rules/alpha.md\` |\n| Boundary | \`rules/beta.md\` |\n**Default stance:** inspect first.`,
  ruleFiles: { "alpha.md": authoredRule("alpha"), "beta.md": authoredRule("beta") },
};

test("static C-01: metadata presence and identity relationships are observable", () => {
  for (const broken of [
    authoredRule("alpha").replace("owner: sample-skill\n", ""),
    authoredRule("alpha").replace("canonical: true", "canonical: "),
    authoredRule("alpha").replace("sample-skill.alpha", "sample-skill.beta"),
    authoredRule("alpha").replace("id: sample-skill.alpha", "id: other.alpha"),
    authoredRule("alpha").replace("owner: sample-skill", "owner: other"),
    authoredRule("alpha").replace("references: []", 'references: []\nbroken: "unterminated'),
    "Decision: No metadata.",
  ]) {
    assert.ok(
      staticFindings({ ...authoredInput, ruleFiles: { "alpha.md": broken } }).some(
        (finding) => finding.checkId === "RULE_METADATA_INVALID" && finding.severity === "flaw",
      ),
    );
  }
  assert.deepEqual(staticFindings(authoredInput), []);
});

test("static C-02: ordered blocks and the optional-example window are preserved", () => {
  for (const broken of [
    authoredRule("alpha").replace(/^Verify:.*\n/m, ""),
    authoredRule("alpha").replace(
      "Do: Read the change.\nAvoid: Unsupported claims.",
      "Avoid: Unsupported claims.\nDo: Read the change.",
    ),
    authoredRule("alpha").replace("Example (one instance): A bounded review.\n", "") +
      "Example: Too late.\n",
    authoredRule("alpha").replace("Decision:", "Exceptions: Too early.\nDecision:"),
  ]) {
    assert.ok(
      staticFindings({ ...authoredInput, ruleFiles: { "alpha.md": broken } }).some(
        (finding) => finding.checkId === "RULE_BLOCKS_INVALID" && finding.severity === "flaw",
      ),
    );
  }
  assert.deepEqual(staticFindings(authoredInput), []);
});

test("static C-05: local Decision demarcations must be reciprocated", () => {
  const alpha = authoredRule("alpha").replace(
    "Inspect the behavior.",
    "Unlike rules/beta.md, inspect the behavior.",
  );
  assert.ok(
    staticFindings({
      ...authoredInput,
      ruleFiles: { ...authoredInput.ruleFiles, "alpha.md": alpha },
    }).some((finding) => finding.checkId === "UNRECIPROCATED_DEMARCATION"),
  );
  const beta = authoredRule("beta").replace(
    "Inspect the behavior.",
    "Unlike rules/alpha.md, inspect the behavior.",
  );
  assert.deepEqual(
    staticFindings({ ...authoredInput, ruleFiles: { "alpha.md": alpha, "beta.md": beta } }),
    [],
  );
  assert.deepEqual(
    staticFindings({
      ...authoredInput,
      ruleFiles: {
        ...authoredInput.ruleFiles,
        "alpha.md": authoredRule("alpha").replace(
          "Inspect the behavior.",
          "Read rules/alpha.md and neighbor/rules/beta.md.",
        ),
      },
      referenceExists: { "neighbor/rules/beta.md": true },
    }),
    [],
  );
});

test("static C-09: the legacy hedge phrases fire outside paired backtick spans", () => {
  for (const phrase of [
    "Consider using",
    "consider adding",
    "consider making",
    "consider whether",
    "consider the",
    "you may want to",
    "you might want to",
    "it is recommended",
    "where appropriate",
    "as needed",
    "Try to",
    "if possible",
    "generally speaking",
  ]) {
    assert.ok(
      staticFindings({
        ...authoredInput,
        skill: `${authoredInput.skill}\n${phrase} inspect this.`,
      }).some((finding) => finding.checkId === "HEDGED_GUIDANCE" && finding.severity === "flaw"),
    );
  }
  assert.deepEqual(
    staticFindings({
      ...authoredInput,
      skill: `${authoredInput.skill}\n\`\`\`text\nTry to inspect this.\n\`\`\``,
    }),
    [],
  );
  assert.deepEqual(
    staticFindings({ ...authoredInput, markdownFiles: { "extra.md": "Try to inspect this." } }),
    [],
  );
});

test("static C-10: whole-word uppercase PASS is rule-only, including examples", () => {
  assert.ok(
    staticFindings({
      ...authoredInput,
      ruleFiles: {
        ...authoredInput.ruleFiles,
        "alpha.md": `${authoredRule("alpha")}\n\`\`\`text\nPASS\n\`\`\``,
      },
    }).some((finding) => finding.checkId === "RULE_STATUS_CLAIM"),
  );
  assert.deepEqual(
    staticFindings({
      ...authoredInput,
      skill: `${authoredInput.skill}\nPASS`,
      ruleFiles: {
        ...authoredInput.ruleFiles,
        "alpha.md": `${authoredRule("alpha")}\npass BYPASS`,
      },
    }),
    [],
  );
});

test("static C-15: rule and INDEX gates require the literal default-stance label", () => {
  for (const skill of [
    authoredInput.skill.replace("**Default stance:** inspect first.", ""),
    `${goodSkill}\n| Boundary | \`topic/INDEX.md\` |`,
  ]) {
    assert.ok(
      staticFindings({ skillName: "sample-skill", skill }).some(
        (finding) => finding.checkId === "MISSING_DEFAULT_STANCE",
      ),
    );
  }
  assert.deepEqual(
    staticFindings({
      ...authoredInput,
      skill: authoredInput.skill.replace(
        "**Default stance:**",
        "**Default stance for this change:**",
      ),
    }),
    [],
  );
  assert.deepEqual(staticFindings({ skillName: "sample-skill", skill: goodSkill }), []);
});

test("static C-18: nine gate alternatives fire, eight and comma clusters do not", () => {
  const alternatives = Array.from({ length: 9 }, (_, i) => `signal${i}`);
  for (const target of ["`rules/alpha.md`", "`skill://topic/INDEX.md`", "§ 2 Boundaries"]) {
    for (const separator of [";", "\u2014"]) {
      assert.ok(
        staticFindings({
          skillName: "sample-skill",
          skill: `${goodSkill}\n| ${alternatives.join(separator)} | ${target} |\n**Default stance:** inspect.`,
        }).some(
          (finding) => finding.checkId === "GATE_ROW_TOO_DENSE" && finding.severity === "flaw",
        ),
      );
    }
  }
  for (const signals of [
    alternatives.slice(0, 8).join(";"),
    alternatives.join(","),
    "missing coverage",
  ]) {
    assert.deepEqual(
      staticFindings({
        skillName: "sample-skill",
        skill: `${goodSkill}\n| ${signals} | \`topic/INDEX.md\` |\n**Default stance:** inspect.`,
      }),
      [],
    );
  }
});

test("static C-06: vendor names in rule instructions are rejecting portability defects", () => {
  for (const vendor of ["github", "GiThUb", "circleci"]) {
    const findings = staticFindings({
      ...authoredInput,
      ruleFiles: {
        ...authoredInput.ruleFiles,
        "alpha.md": authoredRule("alpha").replace(
          "Avoid: Unsupported claims.",
          `Avoid: Skipping the check the ${vendor} workflow already performs.`,
        ),
      },
    });
    assert.ok(
      findings.some(
        (finding) =>
          finding.checkId === "RULE_VENDOR_COUPLING" &&
          finding.location === "rules/alpha.md" &&
          finding.severity === "defect" &&
          finding.detail?.includes(vendor.toLowerCase()),
      ),
      JSON.stringify(findings),
    );
  }
});

test("static C-06: references, worked examples, and unrelated words are portable controls", () => {
  const cleanRule = authoredRule("alpha")
    .replace("references: []", "references: [github, circleci]")
    .replace("Do: Read the change.", "Do: Read the mygithub adapter and github-like identifier.");
  assert.deepEqual(
    staticFindings({
      ...authoredInput,
      ruleFiles: {
        ...authoredInput.ruleFiles,
        "alpha.md": `${cleanRule}\n\`\`\`text\ngithub actions and circleci\n\`\`\`\n`,
      },
    }),
    [],
  );
});

test("static C-13: an absent or empty entry name is a rejecting activation defect", () => {
  for (const skill of [
    goodSkill.replace("name: sample-skill\n", ""),
    goodSkill.replace("name: sample-skill", "name: "),
    goodSkill.replace("name: sample-skill", 'name: ""'),
  ]) {
    const findings = staticFindings({ skillName: "sample-skill", skill });
    assert.ok(
      findings.some(
        (finding) =>
          finding.checkId === "MISSING_NAME" &&
          finding.location === "SKILL.md frontmatter" &&
          finding.severity === "defect",
      ),
      JSON.stringify(findings),
    );
  }
});

test("static C-13: a declared routing name preserves the clean activation surface", () => {
  assert.deepEqual(staticFindings({ skillName: "sample-skill", skill: goodSkill }), []);
});
