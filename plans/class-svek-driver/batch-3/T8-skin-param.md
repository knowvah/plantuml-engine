# T8: the skin param

**Gaps:** 4, and the sprite halves of 2 and 5.

**Upstream (pin):** `command/CommandRankDir.java#executeArg`; `skin/SkinParam.java:1037-1038` and its sprite methods
(`getSprite`, `addSprite`); `svek/ClusterHeader.java:182-200`.

**Writes:** `src/diagrams/class/{ClassDiagram,class-skin-param,class-command-directives}.ts`, tests.

**Read:** `src/core/skin/CucaSkinParam.ts:105-130, 380-390`;
`src/diagrams/description/{description-skin-param,command-table-directives}.ts` (lines 130-150: the last direction
wins); `plans/description-svek-driver/decision-journal.md` rows 21 and 23.

## Steps

1. `left to right direction` and `top to bottom direction` set the core skin param's rankdir. `ast.rankdir` stays until
   its last reader goes (T16).
2. `createClassDiagram` passes `createSpriteRegistry()`, an empty registry (`ClassDiagram.ts:334`). Hand it the block's
   sprites and the bundled ones, as description does (`parse-state.ts:144, 203`). The spike must use the same registry.

## Acceptance
- Given the 22 inputs of gap 4, when the spike runs, then all are EQUAL.
- Given `unwind2-S11/c-package-rect` and `usymbol-group-scale/scale-sprite-stereo`, then their cluster title sizes equal
  class's.
- Given `left to right direction` then `top to bottom direction`, then the rankdir is top to bottom, as in the jar.
- Given the class snapshot, then it shows 0 diffs.

Observability: N/A. Rollback: Reversible.
