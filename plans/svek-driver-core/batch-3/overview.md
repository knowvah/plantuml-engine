# Batch 3: legacy activity onto the core driver

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T9a | Layout through `CucaDiagramFileMakerSvek`/`GraphvizImageBuilder`; delete the DOT-build copies | orchestrator or `typescript-pro` | `src/diagrams/activity-legacy/{layout,activity-legacy-dot,activity-legacy-dot-ends,activity-legacy-links,activity-legacy-spacing,activity-legacy-edge-text,CucaDiagramSimplifierActivity,GroupMakerActivity}.ts`, `layout-geometry.ts` | T8 | [x] |
| T9b | Draw through core `SvekResult`; delete `renderer-svek-result.ts` | same | `src/diagrams/activity-legacy/{renderer,renderer-edge,renderer-cluster,renderer-opale,renderer-svek-result}.ts` | T9a | [x] |

Gate per task: the snapshot `--engines activity-legacy,cheneer` at 0, and
`npx vitest run tests/oracle/activity-legacy-dot-parity.test.ts` with every golden EQUAL (read the collected count:
225 at planning).

Close: the task contract's batch close (five-engine snapshot, survey, fork counts: activity-legacy forks of this
layer must be 0, or each remaining one named with its owner).
