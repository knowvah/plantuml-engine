# T8: description's skin param

**Context.** `DescriptionSkinParam` (`description-skin-param.ts`, 75 lines) adds three symbol styles to the dispatch skin
param. The driver reads `SvekSkinParam` and `LeafImageSkinParam`.

**Upstream (pin):** `skin/SkinParam.java`: one line per member, listed in survey section 3.

**Writes:** `src/diagrams/description/description-skin-param.ts`, and `src/diagrams/description/DescriptionDiagram.ts` where
the skin param is built. Tests: `tests/unit/description/description-skin-param.test.ts`.

**Read:** `src/diagrams/state/state-skin-param.ts` (376 lines, the pattern); `src/core/svek/svek-skin-param.ts`;
`src/core/svek/image/AbstractEntityImage.ts` (`LeafImageSkinParam`); `src/diagrams/description/description-caller-tier.ts`.

## Steps

1. Add the members, each equal to today's `Theme` read (survey section 3). Where `StateSkinParam` has the same body,
   move that body to one shared module under `src/core/skin/` and use it from both. Do not copy it a third time.
2. `getValue` answers the block's skinparams (`SkinParam.java:326-340`). Today it answers null, so check each parse-time
   reader that starts to see a value.

## Acceptance
- Given `skinparam linetype ortho`, `nodesep 10`, `ranksep 20` and `maxMessageSize 50`, then `getDotSplines()` is
  `'ortho'`, `getNodesep()` 10, `getRanksep()` 20 and `maxMessageSize().getMaxWidth()` 50.
- Given `left to right direction`, then `getRankdir()` is `Rankdir.LEFT_TO_RIGHT`.
- Given the five engines, then the snapshot shows 0 diffs.

Observability: N/A. Rollback: Reversible.
