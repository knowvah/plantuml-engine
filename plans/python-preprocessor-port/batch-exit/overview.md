# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T26 | Final gates, status comment on #214, mission summary | orchestrator | `plans/python-preprocessor-port/README.md`, journal, `docs/catalog.md`, `docs/parity-report.md`, `.agent-notes/ppp-*.md` | T25 | [ ] |

## T26

1. README gates; `npm run build` then `diff -r /tmp/ppp-base-dts dist` (empty); `npm run catalog`,
   `npm run parity:dashboard`; commit what changed beyond `generatedAt`.
2. Tick "Done when" items with evidence (counts, shas). An item not met is left unticked with the reason and the
   issue that carries it.
3. Comment on #214 (`gh issue comment 214 --body-file <tmp file>`): what landed (interpreter, integration), the
   ratchet results, the five rows, any filed issues. No `plans/<x>/README.md` path in the comment. Do not close the
   issue or change labels (the driver moves it to `queue:on-branch`; it closes when the branch merges).
4. Write the README "Mission summary" (outcome, tasks with close shas) as `plans/state-svek-driver/README.md` does.
5. Review this mission's `.agent-notes/ppp-*.md`; confirm each is factual.

## Acceptance
- Given the exit, then gates green, d.ts unchanged, the #214 comment posted (or its text in the journal if the
  comment is denied), and the summary written.

Observability: N/A. Rollback: Reversible.
