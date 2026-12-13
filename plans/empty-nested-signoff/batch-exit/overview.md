# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T2 | Prove nothing rendered changed, gates, summary | inline | `plans/empty-nested-signoff/`, `planning/next-missions.md` | T1 | [x] |

## T2

1. `git diff <base> HEAD -- src tests oracle/goldens` must be empty (D4, D6). `<base>` is the sha in the execution
   prompt.
2. Re-run `residue.mts json empty-nested --authored`: still 9.375 / 9.901 / 1 / 9.
3. Run `residue.mts --all` and count the `authored:` rows without `[conformant]`, leaving out `empty-nested` (30 at
   planning).
4. Add an `empty-nested-signoff (ens)` section at the top of the mission list in `planning/next-missions.md`, in the
   form of its neighbours. Its one follow-on: those authored json-family rows are neither conformant nor named, and
   #136's check must say how they count (D5). Do not file a new issue for it.
5. Run the README gates and `npm run docs:build`.
6. Tick "Done when", then add a `## Summary (<date>)` section to the README: the ruling, the two records, the gate
   counts, the follow-on.
7. Comment on #136: #229 is signed, and the step 3 count with the command that prints it. If `gh` is denied, put the
   text in the journal.
8. Commit: `docs(ens): close out empty-nested-signoff`, footer `Refs: #229`.

## Acceptance

- Given the final tree, when diffed against the base, then nothing under `src/`, `tests/` or `oracle/goldens/` differs.
- Given the README, when read, then every "Done when" box is ticked.

Observability: N/A. Rollback: Reversible.
