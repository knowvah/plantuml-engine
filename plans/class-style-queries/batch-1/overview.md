# Batch 1: snapshot, builders, fixtures

| ID | Description | Agent | Writes | Depends on | Done |
|---|---|---|---|---|---|
| T1 | Capture the SVG snapshots on the untouched base (D5) | orchestrator | nothing in `src/` | T0 | [x] |
| T2 | Execute declarations at parse; annotators read upstream's builder (D2) | typescript-pro | `core/style/parse-style.ts`, class parser and annotators, `src/index.ts` | T1 | [x] |
| T3 | Member fixtures, probes and the authored gate | orchestrator | `tests/fixtures/class-style/`, `class-style.authored.test.ts` | T1 | [x] |

Serial, in the order T1, T2, T3. T3 adds fixtures the snapshot has no capture for: after T3, recapture into
`/tmp/csq-svg-base` and journal the sha it was taken at. Keep T1's capture as `/tmp/csq-svg-t1` for the exit check.
