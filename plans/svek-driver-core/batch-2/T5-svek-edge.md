# T5: `SvekEdge`'s construction half

**Upstream:** `svek/SvekEdge.java`: constructor `:227-388`, `addVisibilityModifier` `:389-415`, `appendLine`
`:417-627`, `solveLine` `:675-824`, `getHorizontalDzeta`/`getVerticalDzeta` `:1190-1235`, `manageCollision`
`:1236-1249`, and the getters these reach.

**Writes:** `src/core/svek/svek-edge-texts.ts`, `svek-edge-dot-line.ts`, `svek-edge-solve.ts` (names per D3; adjust
if the hook needs another split), the constructor wiring in `src/core/svek/SvekEdge.ts` only as far as the hook
allows (the file is 585 lines: if it cannot grow at all, a `SvekEdge.create(...)` factory in a sibling builds the
drawable from the constructed parts, and you journal it); `tests/unit/core/svek/svek-edge-*.test.ts`.

## Steps

1. Texts (`:279-361`): the label block built once with `create0(…, wrapWidth, CreoleMode.SIMPLE_LINE, …)` where
   `wrapWidth` is the arrow style's `MaximumWidth` when positive, else `skinParam.maxMessageSize()` (`:286-300`); the
   two quantifier blocks with the cardinality font (`:328-340`); the start/end/label notes; `addVisibilityModifier`.
   The source is `activity-legacy-edge-text.ts#buildEdgeTexts` (the more complete copy); `cheneer-edge-text.ts` is its
   twin. Keep the unported throws they carry (`StringWithArrow#addMagicArrow`, `addSeveralMagicArrows`) unless the
   Java is short enough to port here with a test.
2. `appendLine` → the `DotInputEdge` (the edge builders `activity-legacy-dot.ts#dotEdgeOf`, `cheneer-dot.ts#dotEdgeOf`,
   `core/graph-layout-build-edges.ts`): `minlen`, ortho, label table sizes, tail/head labels, `DotMode`.
3. The dzetas (`activity-legacy-spacing.ts`, `cheneer-spacing.ts`): one core copy.
4. `solveLine`: the spline read, label/quantifier positions, `simulateCompound` through core `FrontierCalculator`
   (`activity-legacy/layout-geometry.ts#simulateCompound`), producing the `SvekEdgeInput` the existing drawing half
   draws.

## Acceptance

- Given each legacy activity golden link, when the core texts are built, then label, quantifier and note block
  dimensions equal `buildEdgeTexts`' (exact numbers).
- Given a label `**a** **b**`, then the label is one `SIMPLE_LINE` stripe (no bullet), as `CreoleStripeSimpleParser`
  parses it.
- Given an arrow style `MaximumWidth 50` and `skinparam maxMessageSize 200`, then the label wraps at 50; with no
  `MaximumWidth`, at 200.
- Given each golden link, then `appendLine`'s `DotInputEdge` equals the engine copy's, and `getHorizontalDzeta`/
  `getVerticalDzeta` equal `activity-legacy-spacing.ts`'s.

Observability: N/A. Rollback: Reversible.
