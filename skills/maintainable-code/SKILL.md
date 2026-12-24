---
name: maintainable-code
description: >-
  Use when deciding where code goes and which direction it points: where a new
  module belongs, whether a dependency may flow that way, what stays behind a
  boundary, whether an abstraction has been earned yet, or whether a long flow
  should stay in one piece. Use when the user says "where should this live", "is
  this the right structure", "should I split this", "this file is doing too
  much", or "clean this up", and when code hides I/O, passes a broad context
  object, hardcodes one caller into a generic mechanism, or grows a second
  architecture beside the first. Not for judging a change that already exists,
  and not for language-specific idiom.
---

# Maintainable Code

**Core principle.** Make real complexity visible, and remove the complexity nothing required.

- **The repository's proven conventions come first.** Apply these defaults only where they improve flow, boundaries, testing, or re-entry.
- **The weight sits in *Investigate before changing* and *Make effects and dependencies explicit*.** The other eight are easier to apply, and easier to skip, once those two hold.
- **You opened this in the middle of something.** This is how to do that work, not a replacement for it. Name what you were doing before you start, and return to it when this is done.

## Language

- **Reply in the user's language.**
- **Keep persistent repository content in the project's established language.**
- **Default to clear international English** where no convention exists.

## Which section applies

**Read every row, then act on the matches, hardest to undo first.** Ten sections follow and a task rarely wants more than two. The sections are already loaded, so reaching one costs nothing. Skimming all ten and landing nowhere is what costs.

- **Sections 1 and 2 come before the rest.** Investigate, then prove the unknown; structure chosen with a question still open is a guess in the costume of design.
- **Sections 3 to 10 are concerns, not steps.** Their numbers order the page, not the work.

| If you see... | Read |
| --- | --- |
| a change about to be made to code nobody has read end to end; behaviour assumed from a name | §1 Investigate before changing |
| a structure picked while a technical unknown is still open; a library chosen from its docs rather than from a run | §2 Design from observable proof |
| the happy path buried under guards; a function you read twice to find what it does | §3 Keep the main flow obvious |
| I/O, a clock, `Math.random`, or a global reached from inside something whose signature does not say so; a broad context object passed down; work still running after whatever started it is gone | §4 Make effects and dependencies explicit |
| one caller's name hardcoded into a shared mechanism; a dependency added for a single call site | §5 Keep mechanisms generic |
| files grouped by kind rather than by what changes together; one feature edit touching six folders | §6 Organize around the axis of change |
| a file whose name no longer describes half of it; a module doing two jobs that change for different reasons | §7 Keep units cohesive |
| a long file about to be split; a tree of layers drawn before the first version runs | §8 Layer a file before you divide it |
| two names for the same thing; a framework's word used where the domain has its own | §9 Use stable domain language |
| a design or a change about to be explained to someone; an answer that buries the decision under its detail | §10 Communicate progressively |

## 1. Investigate before changing

- **Trace what is already there** before touching it.
  - Current behaviour.
  - Entry points.
  - Dependencies.
  - Tests.
  - Local patterns.
- **Reuse a pattern that fits.**
- **Do not create a second architecture beside the first.**
- **Where the existing architecture forces a placement you would not choose, write that down as you make it**, with the placement you would have preferred. Recorded at the compromise it becomes an item; left in the conversation it is never the improvement proposed once the work is green.
- **Do not abstract every similarity you notice.** Two things looking alike is not evidence they change together.

## 2. Design from observable proof

- **Decide how the result will be demonstrated before implementing it.**
- **Sketch the main path, build the smallest coherent core, then wire the boundaries.**
- **Treat the plan as provisional.** Revise it when the implementation reveals a better contract, data shape, or user experience.
- **When the unknown is technical, prove it before choosing where the code lives.** An isolated probe answers the question without paying for placement twice.
- **When the unknown is only structural, the target is already known**, so restructure first and then build into it. The common error is restructuring first while the unknown is still technical, which refactors confidently in the wrong direction.
- **A probe may be harvested, but never its status.** Keep the working path through a hostile integration if rederiving it is expensive; the code can survive, the fact that nothing has proven it cannot.

## 3. Keep the main flow obvious

- **Use as few layers as the problem needs.**
- **Keep the essential decisions and their context close together.**
- **Move secondary detail behind a well-named unit.**

For service-style applications, a useful default is:

```text
composition root -> route -> use case -> focused subtask -> connector
```

- **Do not impose that spine where the native structure is clearer.** Libraries, framework-led applications, pipelines, and small scripts each have one.

## 4. Make effects and dependencies explicit

- **Keep these at visible boundaries.**
  - Network and files.
  - Process state.
  - Time and randomness.
  - External services.
- **Pass a dependency explicitly when it is stateful, replaceable, lifecycle-sensitive, or does I/O.**
- **Do not inject a stable pure utility or a constant just to satisfy a pattern.**
- **Avoid globals and broad context objects**, which hide what a unit actually needs.
- **When existing services receive a broad context, pass only the dependencies the new unit uses.** Extract them in its caller or composition root. Do not rewrite existing services merely to introduce the new unit. The bounded extension-contract exception below still applies.
- **A shared context is fine where it is the deliberate extension contract**: a versioned plugin or engine interface whose capabilities are bounded on purpose, not a request bag of every service the application has.
- **Explicit in a signature is not the same as answerable while running.** Every dependency can be injected correctly and the system still have no way to say what is in flight, who started it, or where to stop it. Where effects outlive the call that started them, as retries, subscriptions and background refresh do, give them one place that can be asked and told to stop, rather than a cancel path per call site and none for the whole.
- **Name the direction each module may depend in, and let a tool refuse the rest.** Two files with one responsibility each and one direction between them is already a module; a package is the same boundary when it must be enforced rather than agreed.
- **Prefer a cycle check the project runs over a rule people remember.** Bidirectional dependency has no legitimate exception, which makes it the cheapest boundary to enforce and the first one worth wiring into the build.

## 5. Keep mechanisms generic and dependencies deliberate

- **A generic engine must not absorb business values belonging to one caller.**
- **Put the variability in a contract, configuration, data, or an extension point.**
- **Adopt a maintained library where it removes meaningful complexity.**
- **Avoid a dependency for trivial work**, and avoid a homemade substitute for a hard problem that is already solved.
- **Contain a library where its vocabulary should not become the application's vocabulary.**

## 6. Organize around the axis of change

- **Prefer feature or domain folders in product applications.** They reveal behaviour and keep related changes together.
- **Prefer technical or capability-based organisation in libraries, infrastructure, and framework packages**, where that is the natural public boundary.
- **In a repository already organised by kind, a new feature follows that layout.** Moving to feature folders is a decision for the repository, raised with its cost before any code is written, never one feature's island beside the rest.

## 7. Keep units cohesive

- **A function, class, or module needs one coherent purpose**, not one tiny step.
- **Extract a concern where it clarifies the main flow.** Parsing, validation, transitions, retries, formatting.
- **Do not scatter one decision across helpers to make functions shorter.**
- **Keep small deterministic support functions pure by default.**
- **Isolate mini engines from business values and hidden I/O.** State machines, schedulers, retry controllers.

## 8. Layer a file before you divide it

- **Auxiliary tooling is the exception.** A script that supports the work rather than being it earns nothing from layers: one file that can be read, moved, copied or deleted whole is what keeps it cheap. Everything below is for the system being built.
- **Follow the repository's local order.**
- **Newspaper Metaphor.** Without a convention the main path goes at the top and what supports it follows in the order it is needed, so whoever stops after the first screen has read the most important thing.
- **A region is a split not yet made.** The modular monolith argument at file scale: the boundary is logical before it is physical. A sub-use-case, a port, the thing implementing it can each be a named layer while the shape settles.
- **A boundary you cannot yet defend is one you will breach.** The experiments that would prove the shape are the same ones that bend it: a layer is crossed to get something running, the repair is deferred because straightening it is never the current task, and the next experiment bends somewhere else. The bends compound, and each one still looks like architecture. A single file bends too, visibly, as ordinary mess, and straightens in one edit.
- **When the shape does arrive, name what is there before cutting.** List what the file actually does: decisions, state, transitions, effects, transport, mapping. Cut between those, not at whatever line the file grew to. Reaching for a split without that list divides one responsibility and leaves two halves that only make sense together.
- **Preparatory refactoring, never speculative.** Cut once the flow and its pieces are clear. The Rule of Three exists because the third occurrence is where the shape becomes visible, and choosing a layout before that is a guess.
- **Locality of Behaviour.** A split is a bet the reader finds both halves. With an editor and years in the codebase it usually pays; for a reader assembling context by retrieval it pays less often, and losing it is silent.
- **Classitis.** Ousterhout's name for decomposition that yields many shallow units: each one is simple and the system is harder, because the interfaces come to cost more than the implementations they hide.
- **Information hiding, not flowchart steps.** Parnas's criterion: divide by what each part conceals from the rest, never by the order in which things happen. A subsystem someone can describe is a unit; a fragment rarely is.
- **Treat a blank-line group as a prompt to inspect cohesion**, never as an automatic extraction rule.

## 9. Use stable domain language

- **Reuse the domain's established vocabulary.**
- **Choose familiar precise terms.**
- **Name related operations symmetrically**, so a nearby name is predictable.
- **Do not rename a valid framework or domain term to enforce stylistic uniformity.**

## 10. Communicate progressively

- **Present the useful answer or decision first**, then the supporting detail, then the risk.
- **Say the reason, never the section number.** The reader has never seen this page, so `§8` tells them nothing.
- **For full response-style guidance, use `progressive-reading`.**

## The test every section above has to pass

**A decomposition can satisfy all ten of these and still leave a working developer lost.** This skill cannot see that from the inside. Each rule is checkable alone. None of them asks the question that matters afterwards.

- **Can somebody who did not write it find the important behaviour?** Not derive it, not reconstruct it from a diagram. Find it.
- **Does a small change start with archaeology?** Boundaries can be pure and layering elegant while every edit still opens with a week of reading.
- **Where the answer is no, the structure loses.** It does not matter how well it scores above. Elegance that needs a guided tour is not maintainable. It is initiated.

## Before applying any of this

- **Ask whether the principle fits this project's scale, framework, and existing contracts.**
- **A justified exception beats ceremonial compliance.**
- **Make the reason visible** so the next reader does not undo it.
- **A direct instruction from the user outranks anything here.**
