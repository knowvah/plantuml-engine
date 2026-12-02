# Batch 1: entity builder, snapshot, member fixtures

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T2 | Snapshot and toward-jar scripts, base capture (D5) | orchestrator | `measurements/{svg-snapshot,toward-jar}.mts` | T0 | [x] |
| T1 | Read the entity's builder, stereotype and colours (D2), proven equivalent | orchestrator or typescript-pro | `description-entity-style.ts`, `measurements/builder-equivalence.mts`, a unit test | T2 | [x] |
| T3 | Member #250 fixtures and probes with oracles, the authored gate (red rows pinned OPEN) | orchestrator | `tests/fixtures/description-style/`, `description-style.authored.test.ts` | T0 | [x] |

Serial, one writer at a time, in the order T2, T1, T3. T2 captures `/tmp/dsq-svg-base` on the pure base tree (the
ssq journal 3 precedent), so T1's `compare` against it proves T1 moves no output. T3 adds fixtures; recapture the
snapshot after T3 (src unchanged in output, proven by T1's compare) and journal it.

Batch close: README gates; skip the survey (no output change, proven by the snapshot); journal that.
