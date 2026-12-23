# T4: Kal and LineOfSegments

**Gaps:** 3 and 12 (D5).

**Upstream (pin):** `svek/Kal.java:60-240`; `svek/LineOfSegments.java`; `svek/SvekNode.java:396-397, 439-475`;
`svek/SvekEdge.java:241-246, 710, 734-737, 1066-1070, 1100-1108, 1377-1390`; `svek/SvekResult.java:94, 103-109`;
`getExtremitySimplier`'s `kal` argument.

**Writes:** `src/core/svek/Kal.ts` and `LineOfSegments.ts` (new), `src/core/abel/Kal.ts` (stays the interface `Entity`
reads, or re-exports: `src/core/abel/` must not import `src/core/svek/` in a cycle), `src/core/svek/{SvekNode,SvekEdge,
SvekResult,svek-edge-line,svek-edge-input,svek-edge-extremity,svek-result-edges}.ts`, tests.

**Read:** `src/diagrams/class/{class-kal,class-kal-overlap,class-svek-pass0}.ts` (whole doc comments);
`src/core/svek/KalStyle.ts` (the style is ported); `src/core/svek/graphviz-image-builder-opale.ts`.

## Steps

1. The constructor registers the box on the entity (`addKal`), reserves its margin (`ensureMargins`) and picks its side
   from the link's length and end. The line's constructor builds it, so the margins exist before the DOT is written.
2. `SvekEdge#computeKal` places each box from `dotPathInit`, and `SvekNode#fixOverlap` spreads the DOWN and UP boxes.
   `Kal#moveX` moves the line's start, and `dotPathInit` with it: that is how the ink walk changes the draw. Core builds
   a drawing-half `SvekEdge` per draw from one `SvekEdgeInput`, so `dotPathInit` has to live on the `SvekEdgeLine`.
3. The boxes draw at the end of their own line, after the constraint.

**Interface outputs:** `Kal#getDimension(): XDimension2D` (T11 reads it through `Entity#getKals` for the class width,
`EntityImageClass.java`'s `getKalWidth`); `SvekEdgeLine` keeps `dotPathInit` between the two walks (T13).

## Acceptance
- Given the 35 inputs of gap 3, when the spike runs, then none throws. Those that still differ are journaled with the
  task that owns them: the spike's node sizes come from class's DOT.
- Given two qualified links that leave one class downwards and overlap, then the boxes' x and the lines' starts equal the
  values `class-kal-overlap.ts` gives for the same input, after the walk and again after the draw.
- Given a link of length 1, then its boxes are RIGHT and LEFT, and the entity's margins hold their widths.
- Given all five engines, then the snapshot shows 0 diffs.

Observability: N/A. Rollback: Reversible.
