# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T3 | Sweep, survey, close-out | inline | `planning/next-missions.md`, `.agent-notes/`, `plans/negative-zero-numbers/` | T2 | [x] |

## T3

1. Run `sweep.py render /tmp/nzn-after.json`, then `compare` with `/tmp/nzn-base.json`. It must print
   `files with -0 0`, and `changed renders 2 {'only -0 became 0': 2}`. Anything else is stop 2.
2. Run the survey of every type into `/tmp/nzn-survey-after/`, then `survey-diff.py`. It must print `rows changed 0` and
   `conformant rows lost 0`. Run a type with a `timeout` row again, alone, before reading it.
3. Run `npm run build` and diff `dist/*.d.ts` against `/tmp/nzn-base-dts/`. Anything but a comment is stop 5.
4. In `planning/next-missions.md`, add a `negative-zero-numbers (nzn)` section at the top of the mission list, in the
   form of its neighbours.
5. Write `.agent-notes/nzn-<topic>.md` only for something this brief does not say.
6. Run the README gates. Tick "Done when", and add a `## Summary (<date>)` section to the README.
7. Commit: `docs(nzn): close out negative-zero-numbers`, footer `Refs: #234`.

## Acceptance

- Given both sweeps, when compared, then only the two `kenari-17-dajo806` renders differ, and only in `-0`.
- Given both surveys, when compared, then no row differs.
- Given the README, when read, then every "Done when" box is ticked.

Observability: N/A. Rollback: Reversible.
