# T7: name and member fonts

**Read first:** `EntityImageClassHeader.java`, constructor; `EntityImageClass.java:88-104`;
`style/FromSkinparamToStyle.java:158-200` (`classFont*` goes to the header, `classAttributeFont*` to the class,
`defaultFontName` to the root, `defaultFontSize` to `element`); `cucadiagram/BodyEnhanced1.java`.

**Do:**
1. The name's font comes from `getStyleHeader` on the *diagram's* builder, with `entity.getColors()` applied, and italic
   added for an abstract class or an interface. The members' font comes from T6's `classStyle` (the *entity's* builder).
2. Resolve each font once, in the annotator or sizer, and pass it to the renderer: today `class-layout-fonts.ts:85-89`
   and `renderer-classifier-rows.ts:82-83,230` resolve size and family separately.
3. The name's wrap width is the header style's `wrapWidth()`.
4. `skinparam-supersedes-cascade.ts` exists for skinparam against `<style>` order. Once class reads the style engine, its
   class entries have no reader: remove them here or in T15.

## Acceptance
- Given a `classFontName` and a later `defaultFontName`, then the name draws in the family the jar uses
  (`m255_font_name`), and likewise size, style and the attribute font. All `m255_*` rows but `adaml` are ZERO.
- Given a later `root { FontName }`, then `m261_class_fontname` is ZERO.
- Given a tagged `FontSize`, then the box is sized with the font it draws: `p_tag_all_class` has no text wider than its box.

Observability: N/A. Rollback: Reversible (revert the commit).
