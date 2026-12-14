# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T4 | Prove what moved, notes, summary | inline | `planning/next-missions.md`, `.agent-notes/`, `plans/swimlane-keyword/` | T3 | [x] |

## T4

1. `diff /tmp/swk-base.json` against a fresh `render-hash.mts` run: only `zezaju-29-duni146` and the new
   `activity-swimlane-keyword/` rows. Re-create the base file from the base sha if `/tmp` was cleared.
2. `npm run svg:survey -- activity --out tests/oracle/svg-conformance/parity-activity.json`, in the background. `--out`
   is required: without it the run overwrites `parity.json`. Every row must keep its verdict. If only `generatedAt`
   differs, restore the file. Timeouts under load are not findings: rerun.
3. Grep `src/`, `docs-site/` and `DIVERGENCES.md` for other text that says the keyword is unported, and correct it.
4. Add `.agent-notes/swk-<topic>.md` only for something this brief does not say.
5. Add a `swimlane-keyword (swk)` section at the top of the mission list in `planning/next-missions.md`, in the form of
   its neighbours, with D6's findings and their issue numbers as follow-ons.
6. Run the README gates, and `npm run codeql` once on the committed tree, because the mission adds patterns that read
   user text. A new result in a file of this mission is fixed. Any other is journaled, not dismissed.
7. Tick "Done when", and add a `## Summary (<date>)` section to the README.
8. Commit: `docs(swk): close out swimlane-keyword`, footer `Refs: #231`.

## Acceptance

- Given the final tree, when hashed, then no row outside this brief's list differs from the base.
- Given the README, when read, then every "Done when" box is ticked.

Observability: N/A. Rollback: Reversible.
