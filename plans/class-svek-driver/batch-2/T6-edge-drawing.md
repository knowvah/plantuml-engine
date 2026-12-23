# T6: the rest of `SvekEdge`'s drawing

**Gaps:** 13, 14, 15 and 16.

**Upstream (pin):** `svek/SvekEdge.java:690-710` (reversal), `:766-770` (impact), `:955-985` (corner radius, magnetic
forces), `:1045-1064, 1112-1123` (constraint); `cucadiagram/LinkConstraint.java:50-110`;
`klimt/shape/DotPath.java:515-` (`muteToRoundOrthogonalPaths`).

**Writes:** `src/core/cucadiagram/LinkConstraint.ts`, `src/core/svek/{SvekEdge,svek-edge-input,svek-edge-solve,
svek-result-edges}.ts`, `src/core/klimt/shape/DotPath.ts` (or a sibling), tests, and probes under `tests/fixtures/`.

**Read:** `src/diagrams/class/{class-edge-constraint,renderer-assoc-lollipop,class-svek-pass0}.ts`;
`src/core/skin/PragmaKey.ts`; the review note at `src/core/svek/svek-edge-solve.ts:30-34`.

## Steps

1. `LinkConstraint#drawMe` draws the dashed line and its label. It keeps `x1..y2` between the walk and the draw, as
   upstream does (D5): in the walk only the later link draws.
2. A corner-radius probe: `skinparam linetype ortho` with `!pragma EDGE_CORNER_RADIUS 10`. Render its oracle first.
   Port the arm only as the Java has it.
3. `addImpact` is called on a `LOLLIPOP_HALF` end's node with the angles of `:766-770`. Until #303 the image is class's
   own, so T11's adapter supplies the method.
4. The reversal: port it, then run the snapshot over all five engines. If dot-engine already orients every spline, no row
   moves; keep the port, and remove the review note.

## Acceptance
- Given two links joined by a constraint, then the walk draws one dashed line and the draw draws two, at the points
  `class-svek-pass0.ts` gives for the same input.
- Given the corner-radius probe, then the path's `d` equals the jar's.
- Given a spline handed over from head to tail, then `solveLine` returns it reversed.
- Given all five engines, then the snapshot shows 0 diffs, or journaled jar-ward ones.

Observability: N/A. Rollback: Reversible.
