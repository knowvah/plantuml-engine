## Observation: the description parse never executed its own `skinparam`/`<style>` declarations before dsq T1
- **Context**: dsq T1, switching `annotateEntityStyles` to `entity.getCurrentStyleBuilder()`.
- **Finding**: `parser.ts` built a `StyleDispatch` (`createStyleDispatch(block)`) but never called
  `executeDeclarationsBefore`, and nothing in the port calls `TitledDiagram#setSkinParamUsed`. So every core entity
  captured the bare skin builder and `isSkinParamUsed()` was always false. T1 adds `parse-style.ts`
  (`executeStyleBefore`, `firstPageStyleDispatch`), which executes in source order and sets the flag on a `skinparam`.
- **Impact**: any other engine that reads `entity.getCurrentStyleBuilder()` must also execute its declarations at
  parse time (state reads `getSkinParam()`'s builder, which its parser does execute).
- **Confidence**: High

## Observation: the parse-time dispatch must be scoped to the first `newpage` page
- **Context**: dsq T1 snapshot, `tests/fixtures/ddd-T4x/newpage-keeps-skinparam-later.puml` moved away from the jar.
- **Finding**: `index.ts:312` hands description `firstPageOf(block.preprocessed)` for its theme and layout thunk, but
  `UmlSource.styleSource` is the whole block. `positionedDeclarationsOf` also puts a `skinparam` at the position of
  the declaration before it (-1 when none), so a page-2 skinparam ran before page 1's first line and set
  `isSkinParamUsed` on page 1's diagram. Fixed by building the dispatch from `firstPageOf` (generic over
  `FirstPageInput` now). `CommandNewpage.java:68-73`: the new page is a fresh, empty diagram.
- **Impact**: `positionedDeclarationsOf` is only approximately positional for skinparams (its own doc says so); a
  description link drawn before a later `skinparam` still reads that skinparam (the old thunk did too).
- **Confidence**: High
