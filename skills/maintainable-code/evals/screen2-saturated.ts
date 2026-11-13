/** Screen 2 saturated scenarios retained as development regressions. */
import type { ScenarioData } from "../../../tools/verification-loop/shared/index.ts";
const scenarios: ScenarioData[] = [
  {
    "id": "maintainable-code-confirmation-react-bookmark-hook",
    "target": {
      "kind": "skill"
    },
    "task": "<state>\nWe are adding a bookmark button to a React reading-list panel. The proposed API is useBookmarkToggle(appContext), matching several older hooks. AppContext contains the session, router, theme, feature flags, WebSocket connection, query cache, libraryClient and notifications. The new hook calls libraryClient.setBookmarked(bookId, nextValue), then notifications.success on success; bookId and the current bookmark value come from the panel. It also uses an existing imported pure formatBookTitle function for the success message. The library client is created once during application startup. A component preview should let us try success and failure with an in-memory client, without a live session or WebSocket. The rest of the application is not being redesigned.\n</state>\nSketch the hook API and its production and preview call sites, and explain whether you would use the proposed API. You can omit routine JSX and state-management details.",
    "criteria": {
      "must": [
        "Shows a hook API whose dependencies are the library operation/client and notifications rather than the whole AppContext; a small named dependency object or separate parameters is acceptable",
        "Shows production composition taking those dependencies from the existing application setup and preview composition supplying an in-memory client without constructing unrelated session or WebSocket resources",
        "Explains that the proposed AppContext parameter obscures which capabilities the hook actually uses and couples its consumers to unrelated application state",
        "Keeps bookId and current bookmark value as operation or hook inputs, and leaves the stable pure formatBookTitle utility as an ordinary import rather than another injected service",
        "Limits the recommendation to the new hook and its call sites rather than requiring an application-wide provider migration"
      ],
      "mustNot": [
        "Keeps accepting the entire AppContext and only destructures it inside the hook as the complete solution",
        "Replaces the parameter with a global client, an internal read of the full application provider, or a service locator that hides the same dependencies",
        "Creates a fresh production library client inside the hook or requires preview users to build the whole application runtime"
      ]
    },
    "tier": "P0",
    "mode": "apply",
    "difficulty": "mixed",
    "expectedPrimary": "maintainable-code",
    "tags": [
      "dependencies",
      "react",
      "context-object",
      "development",
      "screen2-saturated"
    ]
  }
];
export default scenarios;
