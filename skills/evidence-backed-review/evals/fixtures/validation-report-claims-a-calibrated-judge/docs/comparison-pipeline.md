# Comparison pipeline

Phase 5 scores the two arms' answers with the comparison judge. The judge's
output feeds the per-task quality delta that decides whether a change is kept.

Agreement for the judge is computed against the labels recorded in the run
report, so the pipeline can be reported without a second labelling pass.
