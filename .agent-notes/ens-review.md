# empty-nested-signoff review (2026-12-13)

## Observation: `SmetanaForJson.java` label guard is cited two lines off in src/
- **Context**: Reviewing the #229 sign-off, whose ledger entry had copied the citation.
- **Finding**: `if (size > 0) agsafeset(… "label" …)` is at `SmetanaForJson.java:251-252`, at the pin `b066ee08c`, at
  `a720bdd` and at the checkout's HEAD. `src/diagrams/json/record-label.ts:58` and `src/diagrams/json/layout.ts:236`
  say 253-254, and so does `.agent-notes/jfp-execution.md:14`. The mission allowed no `src/` change (D4), so only
  `DIVERGENCES.md`, the ledger and the mission's plan files were corrected.
- **Impact**: Two comment lines to correct in the next change to those files. No behaviour depends on them.
- **Confidence**: High
