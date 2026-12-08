# ssd T10 observations

## Observation: the core state driver mutates the diagram it lays out
- **Context**: moving composite state diagrams onto `CucaDiagramFileMakerSvek#getTextBlock`.
- **Finding**: `CucaDiagramSimplifierState` calls `Entity#overrideImage` on each autarkic group: `groupType` becomes
  undefined (so `isGroup()` is false) and its pure inner links are removed. A second layout of the same parsed AST
  throws `UnsupportedOperationException` from `Entity#isAutarkic` (via `classifyDiagram`), or misses the groups.
- **Impact**: tests (and any caller) must parse once per layout. Read state ids off the diagram before laying out
  (`entityNamesOf`), since the groups are gone afterwards.
- **Confidence**: High

## Observation: a nested pass's root ClusterLayout holds the diagram root, not the group
- **Context**: reading back a nested `GroupMakerState` pass at the `minMaxOf` seam.
- **Finding**: the group a nested `SvekResult` belongs to is `dotData.getTopParent()` (`SvekResult#getTopParent`); the
  pass's root cluster is the diagram root.
- **Impact**: key nested passes by `getTopParent()`.
- **Confidence**: High

## Observation: `git stash` / `stash pop` around a measurement un-stages `git rm`
- **Context**: capturing a HEAD baseline with `git stash -q; …; git stash pop -q` after deleting files with `git rm`.
- **Finding**: `stash pop` without `--index` restores the deletions as unstaged (` D`), so `git ls-files` still lists
  the deleted files and `tests/architecture/legacy-name.test.ts` fails with ENOENT reading one.
- **Impact**: re-run `git add -A` after a stash round-trip before running the architecture tests.
- **Confidence**: High

## Observation: state draws no line of its own any more
- **Context**: ssd T10 step 3, removing `TransitionGeo`.
- **Finding**: every state line is core `SvekEdge`'s, hung on the geometry as `FlatSvekLines` (root `flatLines`, a
  node's or region's `svekLines`); tests read them with `rootLinesOf`/`nodeLinesOf` (`tests/helpers/state-layout-capture.ts`).
  A hand-built `StateGeometry` without lines draws none.
- **Impact**: a state line bug is a core `SvekEdge` bug; fix it there, never in state.
- **Confidence**: High

## Observation: core SvekNode had ported a port gate removed after the oracle pin
- **Context**: retiring `state-leaf-node.ts`'s SvekNode copy (ssd T10 step 4a)
- **Finding**: upstream `3ab290b8c93` (#1236, 2026-11-29) removed `SvekNode#appendLabelHtmlSpecialForPort`'s `width2 > 40` gate; the jar is pinned at `b066ee08c31`, which still has it (`SvekNode.java:180-186`, `appendLabelHtmlSpecialForPortBasic`). Core had ported the post-pin body. The cached jar `svek-1.dot` shows `shape=rect` for short entry/exit names.
- **Impact**: when porting from `~/git/knowvah/plantuml` HEAD, check `git log b066ee08c31..HEAD -- <file>`; a post-pin change is not the jar's behaviour. Class and description still carry their own copies of the gate.
- **Confidence**: High
