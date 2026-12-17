# T2 — A/B measurement of every ELK fixture

## Context

The ruling picked the backend; this measurement records what the switch changes (decisions.md D5, D9). Both
backends exist after T1. The jar bundles ELK 0.12.2; elkjs 0.12.2 is the same release, while elk-engine ports
`8bca22f4` (decisions.md Conflicts 3). The T1 spike was bit-equal on one graph.

## Task

1. Enumerate: `git grep -l -i "pragma layout elk" -- oracle/goldens tests/fixtures | grep '\.puml$'`. At planning
   this printed 93 paths: 16 goldens (`oracle/goldens/svg-class` 9, `svg-description` 6, `svg-object` 1) and 77
   authored. Journal the count; a different count is fine, but name the delta.
2. Write `plans/elk-engine-backend/measurements/elk-ab.mts` (run: `npx jiti plans/elk-engine-backend/measurements/
   elk-ab.mts`). For each path, render with `renderSync` under the options of `renderFixtureSurveyStyle`
   (`tests/oracle/svg-conformance/render-fixture.ts:50-73`), the same measurer and stores, once with
   `elk: await loadElk()` (elkjs, unchanged until T3) and once with `elk: createElkEngineBackend(ElkEngine)`.
   Record per row: `identical` (byte-equal SVG), `differs` (with the first differing attribute), or `error`
   (which backend threw, and the message). Also record each backend's total render milliseconds.
3. For every `differs` or `error` row, find the jar SVG through the test that consumes the fixture (`git grep -l
   <dir-or-slug> -- tests`: `golden.svg` for goldens, a sibling `.svg` or an `oracle/` subdirectory for authored
   rows). Run that family's own render path with each backend, and record `compareSvg` diff counts: elkjs vs jar,
   elk-engine vs jar. Do not use the survey-style render for this step.
4. Write `ab-report.json` (rows) and `ab-report.md`: the counts table (identical / differs / error), then one line
   per non-identical row: slug, elkjs diffs → elk-engine diffs, first differing attribute, and the attribution
   (decisions.md Conflicts 3 list, port defect, or our backend).
5. Any row whose jar diff count rises, or an `error` that elkjs did not have, is stop 1. Diagnose it before T3.
6. Commit: `test(eeb): measure every elk fixture through both backends`, footer `Refs: #265`.

## Write-set

`plans/elk-engine-backend/measurements/elk-ab.mts`, `ab-report.md`, `ab-report.json`.

## Read-set

`tests/oracle/svg-conformance/render-fixture.ts:1-80`, `render-fixture-class.ts:180-215`, `render-fixture-cheneer.ts:
40-70`, `render-fixture-activity-legacy.ts:40-75`; the consuming test of each non-identical row; T1's interface.

## Interface contract (consumed by T3)

`ab-report.json`: `{ rows: { path: string; verdict: 'identical' | 'differs' | 'error'; elkjsDiffs?: number;
elkEngineDiffs?: number; attribution?: string }[]; elkjsMs: number; elkEngineMs: number }`.

## Acceptance

- Given the 93 paths, when `elk-ab.mts` runs, then every path has a verdict, and the report's counts sum to the
  enumeration count.
- Given a `differs` row, when the report is read, then it carries both jar diff counts and an attribution.
- Given the report, when no row's elk-engine count exceeds its elkjs count, then T3 may start; otherwise stop 1.

Observability: N/A — a measurement script; the render-time totals are recorded for the summary (scalability).
Rollback: Reversible.
