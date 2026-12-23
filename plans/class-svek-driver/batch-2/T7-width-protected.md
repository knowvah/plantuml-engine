# T7: `sameClassWidth` and group inheritance

**Gaps:** 17 and 18.

**Upstream (pin):** `svek/GraphvizImageBuilder.java:418-450` (`printEntityInternal`, `getMaxWidth`);
`svek/image/EntityImageClass.java#calculateDimensionSlow` (the readers); `svek/EntityImageProtected.java:49-110`;
`svek/SvekResult.java:75-90`; `dot/Neighborhood.java:60-160`; `svek/GeneralImageBuilder.java#createEntityImageBlock`.

**Writes:** `src/core/svek/GraphvizImageBuilder.ts`, `src/core/svek/EntityImageProtected.ts` (new),
`src/core/svek/SvekResult.ts`, `src/core/dot/Neighborhood.ts`, `src/core/skin/CucaSkinParam.ts` (`sameClassWidth`,
`setParamSameClassWidth`, `getParamSameClassWidth`), tests.

**Read:** `src/diagrams/class/{class-dot-width-floors,class-edge-group-inheritance}.ts`;
`src/diagrams/class/renderer-group.ts` (`renderGroupInheritanceNeighborhood`); `src/core/svek/svek-driver-seams.ts`.

## Steps

1. `getMaxWidth` measures every leaf that is like a class, through the same image source as the print (the seam, for
   class). It sets the skin param's width before the image is built.
2. The seam answers the unwrapped image, and core wraps a leaf that has a neighbourhood in `EntityImageProtected` with a
   border of 20, as `GeneralImageBuilder` does.
3. The neighbourhood draws after its node, outside the node's hidden state, in the ARROW style's line colour. Class still
   draws its nodes itself after the move, so export the drawing as one function that T14 can call.

**Interface output (T14):** a core function that draws one node's neighbourhood onto a `UGraphic`:
`(ug, node: SvekNode, bibliotekon: Bibliotekon) => void`.

## Acceptance
- Given `skinparam sameClassWidth true` and three classes of different widths, then all three nodes have the widest
  width, and a leaf that is not like a class (`LeafType.isLikeClass()`) keeps its own.
- Given `skinparam groupInheritance 2`, then the node is 40 wider and higher than its image, and the drawn polygon and
  lines equal those of `renderGroupInheritanceNeighborhood` for the same input.
- Given all five engines, then the snapshot shows 0 diffs.

Observability: N/A. Rollback: Reversible.
