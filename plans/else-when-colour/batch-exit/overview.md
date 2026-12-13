# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T4 | Prove what moved, notes, summary | inline | `planning/next-missions.md`, `.agent-notes/`, `plans/else-when-colour/` | T3 | [x] |

## T4

1. `diff /tmp/ewc-base.json` against a fresh `render-hash.mts` run: only `act-else-when`, `act-else-when-valid` and the
   new `activity-branch-colour/` rows. Re-create the base file from the base sha if `/tmp` was cleared.
2. `npm run svg:survey -- activity --out tests/oracle/svg-conformance/parity-activity.json`, in the background. `--out`
   is required: without it the run overwrites `parity.json`. `git diff` on the file must be empty.
3. Grep `src/diagrams/activity/` for other text that says the colour is dropped, and correct it.
4. Mark the "colour only works after an `elseif`" entry in `.agent-notes/auc-activity-unknown-colour.md` as fixed by
   #230. Add `.agent-notes/ewc-<topic>.md` only for something this brief does not say.
5. Add an `else-when-colour (ewc)` section at the top of the mission list in `planning/next-missions.md`, in the form of
   its neighbours, with S1 to S3 and their issue numbers as follow-ons.
6. Run the README gates. Tick "Done when", and add a `## Summary (<date>)` section to the README.
7. Commit: `docs(ewc): close out else-when-colour`, footer `Refs: #230`.

## Acceptance

- Given the final tree, when hashed, then no row outside this brief's list differs from the base.
- Given the README, when read, then every "Done when" box is ticked.

Observability: N/A. Rollback: Reversible.
