# T10b: autarkic composites through `GroupMakerState`

**Upstream:** `dot/CucaDiagramSimplifierState.java`, `svek/GroupMakerState.java`, `svek/InnerStateAutonom.java`
(`drawU`: where the child image is translated), `SvekResult.java:126-135` (the child pass's `moveDelta`).

**Writes:** `src/diagrams/state/{layout,state-svek-geometry}.ts`. Retire `state-composite-autonom.ts`,
`state-composite-pass.ts`, `state-composite-pass-types.ts`, `state-composite-pass-edges.ts`, `state-leaf-node.ts`,
`state-composite-sizing.ts`, `state-composite-geo.ts`, `state-composite-geo-shift.ts`,
`state-composite-transition-geo.ts`, `state-composite-classify.ts`, `state-composite-detect.ts`. Retire only what has
no remaining reader: grep first. A file that keeps a parse-side or drawing-side reader keeps only that half.

## Steps

1. The composite pipeline's order (deepest first, `ctx.classify.firingOrder`) must equal the simplifier's
   `getOrdered`, or the goldens' `svek-N` pairing breaks. The DOT-parity test checks it.
2. Nested read-back: a child at `(x, y)` in its group's pass draws at the parent node's min point, plus the
   `InnerStateAutonom` child offset (`getSpaceYforURL`, the title height and margins, from its `drawU`), plus the
   child's own position after its pass's `moveDelta`. Read the offsets off the core images. Never recompute them in
   state.
3. Transitions inside a composite are the group pass's lines (`getPureInnerLinks`). They draw through T9's core edge
   path at the same nested offset.
4. Unit test: a two-level nested autonom. Assert the absolute positions of the innermost leaf and of one inner
   transition's first point, against the base geometry.

## Acceptance
- Given every state golden with autarkic composites, then `state-dot-parity` stays EQUAL in pass order, with sizes
  within their pins.
- Given those snapshot inputs, then `jar-ward.mts` exits 0, and no conformant row is lost.
- Given the retirements, then `STEP_COUNTS.state` loses `GraphvizImageBuilder` 2 (`-autonom`, `-pass-edges`) and
  `SvekNode` 1 (`state-leaf-node`).

Observability: N/A. Rollback: Reversible.
