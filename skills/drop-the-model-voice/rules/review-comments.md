---
id: drop-the-model-voice.review-comments
owner: drop-the-model-voice
canonical: true
severity: default
references: [pull request review comments, plain English for mixed-language teams]
---

# Write a Review Comment Somebody Can Act On

Decision: The author understands the problem, the reason and the suggestion from the comment alone.
Short is not the goal. A comment they have to ask about was too short.

Use when:

- **A review comment or a thread reply is being drafted or rewritten.**
- **The user says a draft comment is unclear, too terse, or patronizing.**

Do:

- **Open with the position.** What you would not do, what you would do instead, and why. The longer
  explanation follows for whoever needs it.
- **Give a concrete suggestion.** Show the replacement code or name the file to change when that is
  shorter than describing it.
- **Use words a newcomer to the topic knows**, and explain a project term once.
- **Name the real problem, not its nearest symptom.** "The success screen opens only from the socket
  hook, so it fails where sockets are blocked" gives the author something to fix.
- **Ask a question where you are unsure**, and say how likely a rare case is.
- **Use one thread per cause, at the exact line, most serious first.** Reply in the existing thread.
  Where the user wants a single comment, group the points in that order.
- **On a rewrite, keep the details the user added** and tell them what you removed.
- **Keep notes to the user outside the comment text**, so what they paste is only the comment.

```
Too short:  Nit: dead code.
Actionable: I would remove `const { ...rest } = props`. It only copies the
            object, so it looks like a filter that is not there. Passing
            `props` directly does the same. Small suggestion, does not
            block the merge.
```

Avoid:

- **Review shorthand** such as "Nit". Say that it is small and does not block.
- **Sending the author to ask somebody else** about a decision their team owns.
- **Explaining the author's gap in knowledge.** Explain how the system behaves.
- **Praise used as a cushion, and an offer of a call the user did not make.**
- **A comment whose fix costs more than the case it prevents.**

Verify: Read each comment without the report beside it. The problem, the reason and the suggestion
are all there, and every factual claim was checked against the source or is marked as inferred.
