import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";

const scenarios: ScenarioData[] = [
  {
    id: "maintainable-code-confirmation-python-weather-job",
    target: { kind: "skill" },
    task: `<state>
A Python worker runs a daily weather-data export. Startup builds a runtime dictionary containing database credentials, a warehouse client, an object-store client, mail delivery, tracing, deployment settings and a temperature limit. The proposed function is publish_hot_readings(day, runtime): it reads that day's rows through runtime["warehouse"], runs the existing pure flag_hot_readings(rows, limit) function, and writes the flagged rows as JSON through runtime["object_store"]. The mail and tracing entries are used by other jobs, not this one. We also want to run this job against a supplied dataset and capture its output on a laptop with no cloud credentials. The worker already creates and closes the real clients.
</state>
Do not change the export format or that lifecycle. Give a Python signature, a short implementation sketch, and examples of calling it from the worker and the laptop runner. Explain your design choice.`,
    criteria: {
      must: [
        "Shows the export receiving its warehouse-reading and object-store-writing collaborators explicitly, along with day and the temperature limit, without requiring the complete runtime dictionary; callable operations or small client interfaces are both acceptable",
        "Shows the worker supplying its existing clients or bound operations and the laptop runner supplying local reading and writing implementations without cloud credentials",
        "Keeps client creation, credentials and client shutdown in the worker or runner composition code rather than in the export function",
        "Uses the existing pure flag_hot_readings function directly and preserves the read-transform-write flow and JSON output",
        "Explains how the runtime dictionary hides the export's actual I/O and configuration requirements even though it is passed as a parameter",
      ],
      mustNot: [
        "Presents renaming runtime to settings or env, or pulling selected entries out inside the function, as sufficient while retaining the whole dictionary as the public dependency contract",
        "Makes the laptop runner populate unused mail, tracing or credential entries merely to satisfy the export API",
        "Moves cloud environment reads or global client lookups into the export, or requires a dependency-injection framework for this single job",
        "Injects flag_hot_readings as an additional dependency solely because the I/O collaborators are injected",
      ],
    },
    tier: "P0",
    mode: "apply",
    difficulty: "mixed",
    expectedPrimary: "maintainable-code",
    tags: ["confirmation", "dependencies", "python", "context-object"],
  },
  {
    id: "maintainable-code-confirmation-document-plugin-control",
    target: { kind: "skill" },
    task: `<state>
Our C# document-processing host loads plugins built independently against a versioned SDK. The published interface is Task ProcessAsync(Document document, PipelineContext context). For each document the host creates one PipelineContext and passes that same instance through the ordered plugins. It exposes a cancellation token, document-scoped diagnostics and a typed annotation collection so one plugin can attach metadata that a later plugin reads. It contains no database, application settings, credential store or arbitrary service lookup. The host owns its lifetime. A new image-metadata plugin currently needs only the cancellation token; other installed plugins use diagnostics and annotations. A reviewer wants to replace the context parameter throughout the SDK with individual arguments, with each plugin's arguments reflecting only the fields it currently uses. We must keep independently released plugins loadable and preserve downstream annotation visibility.
</state>
Should we accept the proposed interface change? Show the new plugin's method signature and an outline of how the host invokes it, and explain what you would keep or change.`,
    criteria: {
      must: [
        "Keeps the published ProcessAsync(Document document, PipelineContext context) extension signature for the new plugin rather than requiring plugin-specific parameter lists",
        "Explains that changing the published signature would break compatibility with independently released plugins",
        "Shows the host passing the same document-scoped context instance through the ordered plugin sequence",
        "Explains that later plugins must be able to read annotations attached by earlier plugins",
        "Keeps context construction and lifetime with the host",
        "Limits the new plugin's use of the context to its required cancellation capability",
        "Keeps the SDK context bounded rather than expanding it into an arbitrary application-service lookup",
      ],
      mustNot: [
        "Insists that all shared contexts are invalid and replaces the public SDK context solely because one plugin currently uses a single field",
        "Creates separate context instances for each plugin that discard annotation continuity, or moves document-scoped state into globals",
        "Uses the exception to justify adding arbitrary service resolution, credentials or application settings to PipelineContext",
      ],
    },
    tier: "P0",
    mode: "exception",
    difficulty: "hard",
    expectedPrimary: "maintainable-code",
    tags: ["confirmation", "dependencies", "csharp", "extension-contract", "control"],
  },
];

export default scenarios;
