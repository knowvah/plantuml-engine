## Observation: upstream sanskrit limits leave uncharged O(n) and exponential paths
- **Context**: /code-review of the python-preprocessor-port mission commit (2026-12-10).
- **Finding**: Several paths do work that the 10M-step budget and Memory never see, and the port mirrors Java on
  each: repr/str/eq/json.dumps of a shared (DAG) container walk 2^depth nodes (`PyOps.java:1120-1135` checks only
  str leaves; 40 levels killed a vitest worker); `del l[i]` charges nothing (`PyOps.java:903-933`); `emit` charges
  nothing per character (`PythonRunner.java:244-249`); `Memory.java:113` dedups strings by object identity, which JS
  strings lack, so 300k equal 1000-char strings built apart raise no MemoryError in the port (RSS +370 MB) where the
  jar raises.
- **Impact**: Any fix changes when the jar's limits fire, i.e. a divergence for the maintainer to rule on;
  the review left all four unfixed, listed in `.claude/mission-logs/python-preprocessor-port-review-tasks.md`.
- **Confidence**: High (each measured by a review scorer; Java read at b066ee08c).
- **Status**: Superseded (decision-journal row 44, 2026-12-10): the maintainer ruled on all four. DAG
  repr/json/==, `del l[i]` and `emit` mirror the jar (commented at `PyOps-repr.ts` `reprInto`,
  `PyOps-subscript.ts` `delitem`, `PythonRunner.ts` `emitLines`); Memory keeps counting equal strings once, as a
  runtime-forced DIVERGENCES.md entry (Preprocessor section).

## Observation: JavaLinkedHashMap keys by kind
- **Context**: same review; fixing the hash-collision finding.
- **Finding**: Keys whose Java `equals` is `===` (string/number/boolean = VALUE, plain objects = IDENTITY) are looked
  up through a native `Map` index; VALUE keys are also chained by hash so a tuple/float/`PyHashKey` probe reaches
  them as Java's `getNode` would, but lazily: by one pass on the first CUSTOM operation
  (`JavaLinkedHashMap.ts` `chainsValues`), so a map of VALUE/IDENTITY keys only builds no chain; IDENTITY keys are
  index-only. Inside a CUSTOM key (a tuple holding an instance) an object hashes by a per-object identity hash
  (`java-object.ts` `identityHashCode`), not a shared constant.
- **Impact**: A change to `javaEquals` for any primitive or plain-object key must update `javaKeyKind` too.
- **Confidence**: High
