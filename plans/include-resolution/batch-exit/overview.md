# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T8 | Survey, close-out | inline | `planning/next-missions.md`, `.agent-notes/`, `plans/include-resolution/` | T7 | [x] |

## T8

1. Run the survey of every type into `/tmp/icr/survey-after/`, then `survey-diff.py` from
   `plans/negative-zero-numbers/measurements/` against the base. It must print `conformant rows lost 0`, and
   `rows changed 0` is expected. Run a type with a `timeout` row again, alone, before reading it.
2. Run the 93 probes with `measure.mts` and journal the three counts.
3. Run `npm run build` and diff `dist/*.d.ts` against `/tmp/icr/base-dts/`. Anything but a comment is stop 5.
4. Run `npm run codeql` if the `codeql` CLI is present: the mission adds patterns that read user text. It analyses the
   committed HEAD.
5. In `planning/next-missions.md`, add an `include-resolution (icr)` section at the top of the mission list, in the form
   of its neighbours.
6. Write `.agent-notes/icr-<topic>.md` only for something this brief does not say.
7. Run the README gates. Tick "Done when", and add a `## Summary (<date>)` section to the README. It says which of #237,
   #247, #241 and #352 are done.
8. Commit: `docs(icr): close out include-resolution`, footer `Refs: #237`.

## Acceptance

- Given both surveys, when compared, then no conformant row is lost, and each changed row is explained in the journal.
- Given the README, when read, then every "Done when" box is ticked.

Observability: N/A. Rollback: Reversible.
