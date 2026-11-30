# Batch 1: skin param, snapshot, member fixtures

T1 changes no output (the builder is built but nothing reads it yet), T2 is a measurement script, T3 adds fixtures and a
gate at today's counts. The close skips the survey (task contract); journal that.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T1](T1-skin-param.md) | State skin param answers the document's builder (D2) | typescript-pro | `StateDiagram.ts`, `parser.ts`, core style dispatch, unit test | T0 | [x] |
| [T2](T2-svg-snapshot.md) | SVG snapshot in five modes; capture the base (D5) | orchestrator | `plans/state-style-queries/measurements/svg-snapshot.mts` | T1 | [x] |
| [T3](T3-member-fixtures.md) | Member fixtures, probes, oracles, authored gate | orchestrator | `tests/fixtures/state-style/*`, `tests/oracle/svg-conformance/state-style.authored.test.ts` | T0 | [x] |

Run them one after the other (one writer at a time). T2 captures before batch 2 starts.

## Interface contracts (consumed by batches 2-5)

```ts
// The state skin param, reached from any projected State/Transition:
state.entity.getSkinParam().getCurrentStyleBuilder(): StyleBuilder   // the document's builder at the end of the parse
// Same object for every entity and link of one parse; a new one per parseState call.
```
