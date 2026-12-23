# T2: one diagram border, and the state background

**Context (D4, D6).** `TextBlockExporter#maybeDrawBorder` (`core/TextBlockExporter.java:326-343`) has no branch per
diagram type. Sequence ports it whole. Class and state share a partial copy, `assemble-svg.ts#diagramBorderRect`.

**Upstream (pin):** `core/TextBlockExporter.java:310-343`; `klimt/drawing/svg/SvgGraphics.java:855-866` for the
background.

**Writes:** `src/core/diagram-border.ts` (new), `src/core/assemble-svg.ts`, `src/core/assemble-svg-sequence.ts`,
`src/diagrams/sequence/renderer-document.ts`, `src/diagrams/class/renderer-document.ts`,
`src/diagrams/state/renderer.ts`, `src/core/dispatcher-types.ts` (doc comments only), the tests below, fixtures.

**Read:** the matching hunks of `measurements/spike.patch`; `src/core/theme-graph-colors-b.ts:280-305`.

## Steps

1. Red: add the rows `st-border-*` and `state-bg` to `engines/`, and the unscaled `border-title`, `border-thick`,
   `border-thick-only` and `border-roundplain` to a `class/` directory of the gate. The scaled border rows come with T3.
2. Move `diagramBorderOf(theme)` and the rect from sequence to `diagram-border.ts`, and rename the sequence constant.
3. Class and state take both. The border is sized from the exported dimension: chrome's `exportedDimension` when set,
   else the pre-chrome block plus the document margin. Delete `computeBorderRectDims` and the no-chrome guard.
4. State: pass `exported.width` and `exported.height` to `backcolorMarkup` without `Math.trunc`.
5. Rewrite the tests that assert the old guard, from the Java:
   - `tests/unit/core/assemble-svg.test.ts` "still no-ops when chrome inflated the canvas past the class body"
   - `tests/unit/class/renderer.test.ts` "does NOT draw the border when totalWidth/Height diverge …"
   - `tests/unit/core/assemble-svg-backcolor.test.ts` "truncates the rect to the integer canvas, as before" (state)
   - `tests/unit/core/theme-config-tables.test.ts`: `diagramBorderThickness` leaves `HELD_ONLY`, as it now draws.

**Interface output (T3):** `diagramBorderRect(fragment, dimension): string`.

## Acceptance
- Given a titled class or state with `diagramBorderColor red`, then the border is drawn around title and margin.
- Given only `diagramBorderThickness 3`, then the border is black and 3 wide, and the rect is the dimension minus 3.
- Given `skinparam roundcorner 10` and a border colour, then the border has `rx` 5.
- Given a scaled state with a background, then the rect equals the jar's fractional width and height.
- Given the snapshot, then no sequence or state input changed.

Observability: N/A. Rollback: Reversible.
