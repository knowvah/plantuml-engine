# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T5 | Docs, follow-ups, close-out, summary | inline | `DIVERGENCES.md`, `docs/`, `planning/next-missions.md`, `.agent-notes/`, `plans/stdlib-json-channel/` | T4 | [x] |

## T5

1. `npm run build`, then diff `dist/**/*.d.ts` against `/tmp/sjc-base-dts/`: only added optional members
   (`json?`, `getJsonResource?`) and any export T3 added with a catalog row. Anything else is stop 5.
2. Re-run the planning probe one last time; journal the counts (22 → 0, 15 stay 0, 6 unchanged).
3. Grep `src/`, `scripts/`, `docs/`, `DIVERGENCES.md` for text that says stdlib JSON is unsupported, never
   resolvable, or that `%load_json('<...>')` returns `{}`; correct it.
4. File per the filing rules (search first; comment instead when an open issue covers the upstream class):
   - PUML channel ignores `SpmBuilder.isSkippedFolder` (D6), with the `<material7.4.47/_tests_/relativeall>` jar answer.
   - `%get_all_stdlib`/`%get_stdlib` seam unwired (D6): measure `%size(%get_all_stdlib())` jar vs ours first.
   - azure `*-azure-iot` 12 diffs (D6): first diff path and values from the probe report.
   Each `queue:ready` unless an umbrella owns its mechanism.
5. Add `.agent-notes/sjc-<topic>.md` only for something this brief does not say.
6. Add a `stdlib-json-channel (sjc)` section at the top of the mission list in `planning/next-missions.md`, in the
   form of its neighbours, naming the filed follow-ons.
7. Run the README gates.
8. Tick "Done when" and the batch table, and add a `## Summary (<date>)` section to the README.
9. Commit: `docs(sjc): close out stdlib-json-channel`, footer `Refs: #249`.

## Acceptance

- Given the final tree, when `dist/*.d.ts` is diffed against the base, then only additive optional members changed.
- Given the README, when read, then every "Done when" box is ticked and the follow-up issue numbers are named.

Observability: N/A. Rollback: Reversible.
