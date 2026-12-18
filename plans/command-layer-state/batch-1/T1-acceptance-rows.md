# T1: acceptance rows and the snapshot

**Context.** The README's probe table lists what state accepts or refuses differently from the jar. These rows are the
mission's red tests.

**Task.**
1. Author `tests/fixtures/command-layer-state/*.puml`, prefix `clst-`: one row per probe-table line and per variant named
   in it (single and multi-line note colour, `}` and `end state`, each `url` form, each map form, each common command).
   Add control rows for the "already the same" list. Render each with
   `scripts/oracle-render.sh "$PWD/tests/fixtures/command-layer-state" <puml...>` and delete the `svek-N.dot` files.
2. Write `tests/oracle/svg-conformance/command-layer-state.authored.test.ts`.
   - A drawing row compares like `tests/helpers/authored-rows.ts` (0 `compareSvg` diffs, the jar's comments).
   - An error row compares `from`, `listing` and `label` with `tests/helpers/error-page-text.ts`.
   - `ROWS` pass. `PENDING` names, per row, the task that fixes it, and asserts the row still differs, so a row that
     starts passing must move. `ROWS` plus `PENDING` are exactly the files on disk.
3. Capture: `npx tsx plans/cuca-model-state/measurements/ast-snapshot.mts capture /tmp/clst-ast-base`, then `compare` (0).

**Write-set:** the two paths above. **Read-set:** README probe table; `tests/helpers/{authored-rows,error-page-text}.ts`;
`tests/oracle/svg-conformance/teoz-over-several-push.authored.test.ts`.

**Decisions:** D5, D6.

**Interface outputs:** row names, consumed by T11 to T13; the capture directory, consumed by every later task.

**Acceptance.**
- Given the fixture directory, when the gate runs, then every `.puml` has a jar `.svg`, and `ROWS` plus `PENDING` equal
  the files on disk.
- Given `clst-link-empty-label` (#291), then its jar page says `Syntax Error? (Assumed diagram type: state)`, and the row
  is in `PENDING`.
- Given an untouched tree, when the snapshot is compared with its own capture, then it lists 0 differences.

**Observability:** N/A — no new observable operations. **Rollback:** Reversible.
