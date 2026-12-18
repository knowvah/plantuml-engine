# T8: composites, frames, ends and regions

**Context.** `}` and `end state` at root are ignored here; the jar says `No inner state defined`. A root-level `--` after a
closed concurrent composite crashes the projection with `no state record for the group`.

**Task.** Port whole, from `$J/statediagram/command/`: `CommandCreatePackageState`, `CommandCreatePackage2`,
`CommandEndState`, `CommandConcurrentState`, each eligible on all three passes as the Java says. Record `container` and
`explicitComposite` (D4). Diagnose the root `--` crash before you fix it: read `StateDiagram.java:194-208`
(`concurrentState`), say which group has no record, and put that in the journal.

**Write-set:** four files in `src/diagrams/state/command/`, their tests, `state-ast-from-diagram.ts` if the crash is there.
**Read-set:** `src/diagrams/state/{state-commands-declarations,state-parse-resolve,StateDiagram,state-ast-from-diagram}.ts`,
`src/diagrams/state/state-commands.ts` rules 4 and 5, `tests/unit/state/{state-concurrent-global-id,state-model-through-diagram}.test.ts`.

**Decisions:** D3, D4. **Interface inputs:** T7's `StateRecords`.

**Acceptance.**
- Given `}` or `end state` at root, then `CommandEndState` errors `No inner state defined`.
- Given `frame "G g" as G begin` … `endframe` or `}` as the Java's pattern allows, then G is a group with `USymbols.FRAME`.
- Given `state A { state B || state C }` then root `--` then `state E`, when the diagram is projected, then it gives the
  states the jar draws and does not throw.
- Given `state S {` on passes ONE, TWO and THREE, then one entity exists and the current group is S on each pass.

**Observability:** N/A — no new observable operations. **Rollback:** Reversible.
