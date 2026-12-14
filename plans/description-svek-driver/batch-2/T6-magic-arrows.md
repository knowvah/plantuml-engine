# T6: `StringWithArrow`, and which style builder the label wrap reads

**Context.** Core `buildLabelOnly` throws on a label with an arrow (gap 5). #252 needs the wrap to read the arrow style
first; core has that arm, over the link's creation-time builder.

**Upstream (pin):** `descdiagram/command/StringWithArrow.java` (whole: `addMagicArrow`, `addSeveralMagicArrows`,
`TextBlockArrow2`); `svek/SvekEdge.java:279-306`; `klimt/creole/Display.java` (`hasSeveralGuideLines`).

**Writes:** `src/core/svek/string-with-arrow.ts` (new), `src/core/svek/svek-edge-texts.ts:172-185`, and tests.

**Read:** `src/core/svek/SvekEdge.ts:440-540` (the drawn glyph, used by the text-label path);
`src/diagrams/class/class-magic-arrow.ts` (class's per-line copy, which #336 retires);
`src/core/edge-label-box.ts:215-275` (`parseMagicArrowLabel`).

## Steps

1. Port `addMagicArrow` and `addSeveralMagicArrows` as blocks. The glyph's angle comes from the solved line
   (`GuideLine#getArrowDirection2`), so the block must hold the line, not an angle.
2. `arrowStyle` comes from `skinParam.getCurrentStyleBuilder()` (`SvekEdge.java:289-290`); the fonts stay on
   `link.getStyleBuilder()` (`GraphvizImageBuilder.java:244-249`). Prove which is right for
   `description-style/probe_link_maximum_width_after` against its oracle before you change it.

## Acceptance
- Given a link with `LinkArrow.DIRECT_NORMAL` and the label `text`, then the block's width is the label's plus the
  arrow's, as `berelu-46-namo819`'s golden DOT has it.
- Given a label with two lines, one of them `> a`, then each line gets its own arrow block.
- Given `probe_link_maximum_width_after`, then the label size equals the jar's.
- Given legacy activity, Chen EER and state, then the snapshot shows 0 diffs.

Observability: N/A. Rollback: Reversible.
