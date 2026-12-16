# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T3 | Docs, notes, close-out, summary | inline | `docs/svg-conformance.md`, `planning/next-missions.md`, `.agent-notes/`, `plans/no-valid-start-error/` | T2 | [x] |

## T3

1. `npm run build`, then `diff -r /tmp/nvs-base-dts/ dist/` over the `*.d.ts` files: no change (stop 2).
2. `plans/no-valid-start-error/measurements/fixtures/` is empty after T2's `git mv`; remove the directory.
3. Grep `src/`, `docs/`, `DIVERGENCES.md`, `README.md` and `demo/` for text saying a block-less source draws the
   Welcome panel (`grep -rn -i "welcome" …`), and correct it. Planning found `docs/svg-conformance.md:171-175` (the
   observer "never for the Welcome panel": add that it never fires for the no-valid-start image either, D5) and
   the comments flipped in T2. In `docs/svg-conformance.md`'s error-page section, add one sentence: a source with
   no closed block is compared against `SourceStringReader#outputImage` (the CLI writes no SVG), with
   `tests/fixtures/no-valid-start/NoValidStartProbe.java` rendering its oracle. No `DIVERGENCES.md` entry (stop 6).
4. Correct the stale header line in `src/core/klimt/shape/GraphicStrings.ts:20-21` ("`NO_CREOLE` … needs
   `TextBlockRaw`, which is unported: that branch throws"): `TextBlockRaw` is imported and used at `:250-251`.
   Two-line same-file fix (pr-workflow allowance); journal it.
5. Add `.agent-notes/nvs-<topic>.md` only for something this brief does not say.
6. Add a `no-valid-start-error (nvs)` section at the top of the mission list in `planning/next-missions.md`, in the
   form of its neighbours, naming any filed follow-ons.
7. Run the README gates.
8. Tick "Done when" and the batch table, and add a `## Summary (<date>)` section to the README.
9. Commit: `docs(nvs): close out no-valid-start-error`, footer `Refs: #263`.

## Acceptance

- Given the final tree, when `dist/*.d.ts` is diffed against `/tmp/nvs-base-dts/`, then nothing changed.
- Given `grep -rn -i "welcome" src docs tests/e2e tests/integration`, when read, then no hit claims a block-less
  source draws the Welcome panel.
- Given the README, when read, then every "Done when" box is ticked.

Observability: N/A. Rollback: Reversible.
