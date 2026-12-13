# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T3 | Final checks, next-missions, summary | inline | `planning/next-missions.md`, `.agent-notes/`, `plans/version-dot-status/` | T2 | [x] |

## T3

1. Run `npm run build` and diff `dist/*.d.ts` against `/tmp/vds-base-dts/`. Any change is stop 5.
2. Confirm that `git diff <base> -- oracle/accepted-divergences.json` only adds `authored-utility/cov-version`.
3. In `planning/next-missions.md`, add a `version-dot-status (vds)` section at the top of the mission list, in the form
   of its neighbours. Mark follow-on 1 of the `version-key-tools (vkt)` section (the D7 question) as answered by #232.
4. Write `.agent-notes/vds-<topic>.md` only for something this brief does not say.
5. Run the README gates. Tick "Done when", and add a `## Summary (<date>)` section to the README.
6. Commit: `docs(vds): close out version-dot-status`, footer `Refs: #232`.

## Acceptance

- Given the d.ts snapshot, when diffed, then it is byte-identical.
- Given the README, when read, then every "Done when" box is ticked.

Observability: N/A. Rollback: Reversible.
