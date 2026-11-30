## Observation: core already ports every cuca-model method the state commands call
- **Context**: Planning #299 (umbrella, layer 1: the cuca model) unattended on 2026-11-28 at `92e7252b4`.
- **Finding**: Every `diagram.*` call in upstream `statediagram/command/*.java` has a core port (`quarkInContext`,
  `reallyCreateLeaf`, `gotoGroup`, `endGroup`, `addLink`, `hideOrShow`, `hideOrShow2`, `setLastEntity`,
  `getUniqueSequence2` at `CucaDiagram.ts:168`), except seven methods that live on `StateDiagram.java` itself
  (`getStart`, `getEnd`, `getHistorical`, `getDeepHistory`, `concurrentState`, `checkConcurrentStateOk`,
  `ensureParentState` at `:268-280`). `hideOrShowStereotype` reaches only `SequenceDiagram.java:617`.
- **Impact**: Step 1 of a re-mirror umbrella (port what core lacks) can be empty; the work is the engine move. The
  description and class steps should rerun the same grep against their own `command/` packages.
- **Confidence**: High (grep of upstream commands; core method bodies not all re-read against the Java).

## Observation: the state AST files transitions by the scope current at parse time, which core Link cannot record
- **Context**: Same planning, reading `state-link-add.ts:71` against `abel/Link.java`.
- **Finding**: `emitTransition` pushes into `currentScope(ps).transitions`; layout draws inner transitions inside their
  composite. Upstream `Link` carries no scope. The brief records the scope at the `addLink` chokepoint in a map owned
  by `StateDiagram` (decisions.md D5), never on core `Link`.
- **Impact**: Any engine that moves onto core `Link` while its layout still reads a per-scope AST needs the same
  transitional record until the svek umbrella (#301) lands.
- **Confidence**: High

## Observation: state has no ISkinParam, but core createLeaf/createGroup read one
- **Context**: Same planning.
- **Finding**: `CucaDiagram.ts:249-272` calls `getSkinParam().getCurrentStyleBuilder()` and `bodyFactoryCreate*`;
  `grep ISkinParam src/diagrams/state` is empty. activity-legacy, cheneer and wire each carry a 300-380-line engine
  `SkinParam` copy.
- **Impact**: T1 decides between `SkinParamFresh` and a minimal state skin param by logging the members the model
  reaches (decisions.md D2).
- **Confidence**: High
