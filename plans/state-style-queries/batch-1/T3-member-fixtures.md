# T3: member fixtures, probes and the authored gate

**Writes:** `tests/fixtures/state-style/*.puml` and their `.svg` oracles,
`tests/oracle/svg-conformance/state-style.authored.test.ts`.

## Steps

1. Copy upstream's six `src/test/resources/vega/nonreg/group2681/*.puml` (under the PlantUML checkout) under their own
   names: `history_deep_class`, `history_in_composite`, `history_inline_color`, `history_style_all_forms`,
   `inline_stereotype_style`, `name_description_body`. Never copy upstream's `.svg`: render every oracle with
   `scripts/oracle-render.sh`.
2. Add the issue repros as `m292_arrow_font_style`, `m238_history_style`, `m238_history_inline`, and probes (one
   behaviour each, `probe_<what>`):
   - #244: a styled `name` zone and a styled `description` zone on a leaf; the same under `hide empty description`
     (`EntityImageStateEmptyDescription.java:72` reads the name zone); a composite with a description (size 14,
     `Entity.java:614-625`);
   - #243: two `<<…>>` groups on a plain state; inner colours `<<#gold;line:red;text:blue>>` on a plain state, on a
     composite (`CommandCreatePackageState`) and on `<<choice>>`;
   - #238: `.history` on `[H]`, `[H*]` and `<<history>>`; a deep-history style that `history` does not reach;
   - #292: the node-style label form (`skinparam stateDiagramEdgeLabelStyle node`) of the repro; a stereotyped
     transition `-[#red]->` against `arrow { .tag { … } }`;
   - D4: none (caller themes are the snapshot's modes, not the gate's).
3. Write the gate in the shape of `tests/oracle/svg-conformance/stereogroup.authored.test.ts`: rows are exactly the
   `.puml` files of the directory, `ZERO` and `OPEN` lists, each `OPEN` row with today's `maxDiffs` and a `reason`
   naming the member and mechanism. Measured with the same helper the stereogroup gate uses.
4. Measure with `npx tsx plans/hidden-note-host/measurements/measure.mts tests/fixtures/state-style /tmp/ssq.json` and
   journal every row's count (planning counts are in the README "Starting state").

## Acceptance

- Given the T3 tree, when `npx vitest run tests/oracle/svg-conformance/state-style.authored.test.ts` runs, then it
  collects one test per fixture and passes, with every member row `OPEN` at its measured count.
- Given each oracle, then none is a jar error page unless the jar errors on that source (journal which).

Observability: N/A. Rollback: Reversible.
