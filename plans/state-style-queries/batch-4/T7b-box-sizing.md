# T7b: a state box sizes from its zones (#244)

**Writes:** `src/diagrams/state/state-sizing.ts`, `state-leaf-node.ts`, `layout.ts`, `layout-ink-extent.ts`, tests.

## Steps

1. Read `EntityImageState.java:90-118` (`calculateDimensionSlow`: name and fields text blocks, `MARGIN`,
   `MARGIN_LINE`) and `EntityImageStateEmptyDescription.java` (its dimension), and the font each text block uses.
2. Replace `stateFontSizeByStereo` and the bucket font reads in sizing with the name / description zone's
   `FontSize`, `FontName`, `FontStyle` from T5's queries (the D4 caller tier for `stateFontSizeByStereo` stays).
3. Layout and render must read one value: export what the renderer also needs from the layout module (CLAUDE.md,
   "A layout constant a renderer also needs").

## Acceptance

- Given `name_description_body`, then it renders at 0 diffs (height 184, as the jar) and is pinned `ZERO`.
- Given every DOT-parity gate, then each stays EQUAL.
- Given the snapshot, then every mode-1 difference is on a row moving toward the jar, journaled with the zone and line.

Observability: N/A. Rollback: Reversible.
