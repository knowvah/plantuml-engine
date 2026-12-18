# T11: `StateDiagramFactory` and the shadow compare

**Context.** Every command exists (T2 to T9). Before the switch, prove the new parser against the old one on every input.

**Task.**
1. Port `$J/statediagram/StateDiagramFactory.java` into `StateDiagramFactory.ts`: `initCommandsList` in the Java's order
   (`:82-119`), with `CommandFactoryNoteOnEntity("state", …, THREE)`, `CommandFactoryNoteOnLink(TWO)` and the D4 recording
   hooks. `CommandFactoryNoteOnLink.ts` takes its pass as the Java does.
2. Add `parseStateWithFactory`: the skin param, dispatch and diagram as `parser.ts#initParseState` builds them, then
   `createSystem`, then `stateAstFromDiagram` with the annotations, sprites and scale read from the diagram.
3. Write `shadow-compare.mts`. It reuses the input walk and serialiser of
   `plans/cuca-model-state/measurements/ast-snapshot.mts`, runs both parsers on each state input, and prints each
   differing input, the first path, and both parse times.
4. Explain every difference: a probe-table row, or a jar oracle you render, with the Java line. Anything else is a bug in
   a command. Fix it at its origin.

**Write-set:** `src/diagrams/state/StateDiagramFactory.ts`, the script, `tests/unit/state/StateDiagramFactory.test.ts`,
and command fixes. **Read-set:** `src/diagrams/state/{parser,state-ast-from-diagram,index}.ts`, the snapshot script.

**Decisions:** D2 (the parse-time bar), D4, D5.

**Acceptance.**
- Given `initCommandsList`, then the registered names equal the Java's list, in order, `addCommonCommands1` expanded.
- Given every snapshot input, when both parsers run, then each difference is journaled with its Java line, and the count
  of unexplained differences is 0.
- Given the same inputs, then the new parser's total time is at most 2x the old one's, or the first-token index is ported
  (`PSystemCommandFactory.java:75-105, 285-315`).
- Given a `{{ }}` embedded state diagram inside a state diagram, then both parse (no module-scoped diagram).

**Observability:** N/A — no new observable operations. **Rollback:** Reversible.
