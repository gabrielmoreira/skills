# Where this is at

Not what should be. How I feel about these things right now, and most of it is
unresolved.

## What this repository is

Personal skills, improved for my own use at work and on my own projects. They
will be good in some situations and bad in others.

- **No commitment to stability.** No versioning policy. It changes when I learn
  something.
- **No commitment to token cost.** What there is instead is a balance I can live
  with, between the quality of what comes back and what it costs to get it. That
  balance is personal and it moves.
- **My preferences leak in.** I tried to keep the skills from depending on my
  harness. The models and the harness I test against are still mine; the list is
  in the [README](../README.md#what-i-run-it-on).

## What I believe about agents deciding alone

I am not yet in favour of a model making decisions on its own without good
guidelines. That is a preference, not a finding.

**Without tests I cannot know whether the guidelines are necessary.** Some may be
doing nothing. Some may be making things worse. I would rather find out than
defend them.

Part of the testing is evals and fixtures, which live in this repository. The
other part is daily use: I read back the session logs my agent writes and look at
what happened, rather than at what I remember happening.

## Why the language keeps changing

I have ADHD, and possibly other things. From time to time I go back and adjust
how the agents talk to me: what comes first, how much arrives at once, what gets
restated. Two skills here came out of that, and I have not reached anything I
would call ideal.

## What I have not settled

- **Where ephemeral work goes.** I use a `.local` folder in my projects, so I can
  see and inspect what is going on. I have no good rule for cleaning it up or for
  promoting something out of it.
- **How much to lean on the harness.** My agent's own memory and auto-learning
  compensate for a great deal, which makes it unclear how much of that job
  belongs in skills.
- **Token techniques.** I avoid compressed notation for now and prefer a shell
  output optimiser. I am wary of spending weeks tuning token cost and losing the
  thing that matters, which is whether any of this delivers value.

## Scripts, not projects

I wanted everything deterministic, with scripts for everything. They kept turning
into projects, and a project is something you maintain and become attached to.

**Attachment is what stops you experimenting.** Once a thing is organised well
enough to defend, you defend it instead of replacing it.

So now: small deterministic scripts, composed quickly and thrown away. Skills
where adaptation and a margin for error are the point. Not a framework. That
tension does not resolve. It gets managed, and I do not always manage it well.

## What I recycle, and when

Every so often the tooling, the skills and the instruction files need going
through again: reading how they were used, comparing against what other people
are doing, and throwing out what stopped earning its place.

This repository is the current pass. There will be another.
