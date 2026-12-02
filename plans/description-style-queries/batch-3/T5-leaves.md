# T5: leaves (`EntityImageDescription`)

**Read first:** `EntityImageDescription.java:142-200` (every `style*` read: LineColor, BackGroundColor with
`colors.getColor(BACK)` first, RoundCorner, DiagonalCorner, `getShadowing`, `getStroke(colors)`, three font
configurations, `getHorizontalAlignment`), `Style.java` (`eventuallyOverride`, `getStroke(Colors)`, `wrapWidth`),
`EntityImagePort.java` for the port fallback; the decisions.md inventory "Leaves" row.

**Do:**
1. Red: one probe per read that the theme answers today and the style should (tag `Shadowing`, tag `RoundCorner`,
   `MinimumWidth`, `MaximumWidth`, title `HorizontalAlignment`, stereotype `FontColor`), each as a gate row from T3 or a
   new fixture with its oracle.
2. Green: the renderer and sizer read `node.entityStyle` (with `eventuallyOverride(entity.getColors())` where upstream
   applies it) and nothing else; the `resolveElement*`/`textFont`/`stereotype*` fallbacks leave the leaf path. Under a
   caller theme, the D4 helper with the pre-dsq expression as caller value. A node with no entity keeps today's
   expression (D2).
3. `description-entity-image.ts:58-63` (the object stereotype bucket) and `description-cluster-header.ts:84`: read
   the Java of the image each serves and move them to its query, or journal why a value stays (skinparam-only).
4. `layout.ts:315,352` (wrap width, default font): read the Java; move to the leaf's style if an image reads it there,
   else journal it as a diagram setting.
5. Measure: snapshot (every moved row toward the jar per `toward-jar.mts`), gate, svg-conformance whole,
   `tests/unit/description`.

## Acceptance
- Given the T5 tree, then `renderer-entity.ts` calls no `resolveElement*`, `textFont` or `stereotype*` helper outside
  the D4 caller tier and the entity-less fallback.
- Given the snapshot, then every mode-1 difference is a toward-the-jar row and every caller-mode difference sits on a
  mode-1 row.
- Given the leaf probes, then each is ZERO.

Observability: N/A. Rollback: Reversible.
