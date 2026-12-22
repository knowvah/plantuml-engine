# T6: the class box

**Read first:** `EntityImageClass.java:80-130,160-260`; `style/Style.java` (`getStroke(Colors)`, `getShadowing`);
`renderer-classifier-colors.ts` (47 theme reads) and its doc comments.

**Do:**
1. Annotate each class-family classifier with `getStyle` and `getStyleHeader` on the entity's builder, and carry both
   through the geometry (**interface output**: `classStyle` and `classStyleHeader`, `Style | undefined`, on `Classifier`
   and `ClassifierGeo`; T7 reads them).
2. Read the box from them in upstream's order: the entity's own colour first (`lineConfig.getColors()`), then the style.
   The header background falls back as `EntityImageClass.java:200-206` does.
3. `getStroke(colors)` brings `LineStyle` and `LineThickness`; the minimum width and the round corner feed the sizer and
   the renderer from the one style.
4. Remove the box reads of `classTagCascade`, `classCascade*` and the `*ByStereo` maps outside the caller tier and the
   entity-less fallback.

## Acceptance
- Given `m220_skinparam_order`, `m220_border`, `p_header_stereo` and `m261_class_linestyle`, then each is ZERO.
- Given `p_header_tag`, then the header takes its own rule's colour, not the class rule's.
- Given an inline `#color` with a tagged style, then the inline colour wins, as the jar draws it.
- Given the snapshot, then mode-1 differences are all toward the jar and the caller modes hold (D5).

Observability: N/A. Rollback: Reversible (revert the commit).
