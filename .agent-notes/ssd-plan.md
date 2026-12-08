## Observation: #303's "missing from core" list is stale for `EntityImagePseudoState`
- **Context**: Planning #334 (state onto the core svek driver), checking which state leaf images core already holds.
- **Finding**: #303's body lists `EntityImagePseudoState` as missing from core, but
  `src/core/svek/image/EntityImagePseudoState.ts` exists (99 lines). State imports it (`state-sizing.ts`,
  `state-pseudo-style.ts`). `EntityImageDeepHistory`, `EntityImageTransitionLabel` and `EntityImageStateCommon` are in
  core too. Still missing: `EntityImageStateBorder`, `EntityImageStateEmptyDescription`, `EntityImageState2`.
- **Impact**: #303's planner should re-measure the port status instead of trusting the issue body.
- **Confidence**: High

## Observation: `Entity#overrideImage` is a group-only hook upstream
- **Context**: Choosing how state's leaf sizes reach the core driver before #303.
- **Finding**: `overrideImage` calls `checkGroup()` (`abel/Entity.java:400-401`), and `setSvekImage` on a leaf throws
  after setting (`abel/Entity.java:313-317`). Only an autarkic group's image reaches
  `GraphvizImageBuilder#printEntityInternal` through `getSvekImage()`.
- **Impact**: An engine cannot feed leaf images through the override path without diverging from upstream. ssd D2
  adds a port-only `leafImageOf` seam instead. #335 and #336 meet the same question.
- **Confidence**: High

## Observation: state already names note entities `GMN<n>`; only the comment uses `__note_N`
- **Context**: Planning #275.
- **Finding**: `state-note-entities.ts:104` creates the note leaf with `diagram.getUniqueSequence('GMN')`, as upstream
  does (`CommandFactoryNoteOnEntity.java:342`). The `link … to __note_N` comment comes from the AST id
  (`state-notes.ts:128`), which the renderer reads.
- **Impact**: #275 is a comment-source fix once the renderer reads core entities (ssd T11), not a model change.
- **Confidence**: High

## Observation: `SvekResult#calculateDimension` needs drawable node images
- **Context**: Deciding how a state pass's dimension is computed on the core driver.
- **Finding**: Core `SvekResult#calculateDimension` ink-walks `drawU` (`SvekResult.ts:222-231`,
  `SvekResult.java:126-135`), and `drawU` draws every cluster through `buildCluster` and every node image. An engine
  whose leaf or cluster images cannot draw yet (state before #302/#303) cannot get a faithful dimension from the walk.
- **Impact**: ssd D4 adds a port-only `minMaxOf` seam. Description and class will hit the same constraint in their
  steps.
- **Confidence**: High
