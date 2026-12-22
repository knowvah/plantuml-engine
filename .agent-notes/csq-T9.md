## Observation: the `rect y` offset of #258's object rows is text ink
- **Context**: `m258_debug_object` drew its boxes at y 7 where the jar has 10.278.
- **Finding**: `LimitFinder#drawText` (`LimitFinder.java:215-223`) puts a text's top at `baseline - height + 1.5`. A large
  header font therefore reaches above its own box, and the drawing's minimum moves the whole diagram down. The port sized
  object headers without that ink. A diagram of one leaf alone does not show it: use two leaves in a probe.
- **Impact**: any element whose first line can take a style's `FontSize` needs its ink in the minimum, not only its box.
- **Confidence**: High

## Observation: what an object ignores
- **Context**: porting the inline colours of `object`, `map` and `json`.
- **Finding**: `EntityImageObject.java:189` and `EntityImageMap.java:188` take `style.getStroke()` with no entity colours, so
  `line.dashed` and `line.bold` do nothing, and `text:` does not reach the name. `object` and `json` refuse a compound
  inline colour altogether (the jar draws an error page); only `map` accepts one.
- **Impact**: do not reuse a class's inline-colour helpers for these kinds.
- **Confidence**: High

## Observation: an enhanced body wraps too
- **Context**: a `--` in a body selects `BodyEnhanced1`, which had its own row builder here.
- **Finding**: each block is one `MethodsOrFieldsArea`, which wraps at `style.wrapWidth()` (`MethodsOrFieldsArea.java:255,264`)
  exactly as a classic section does. The second row builder ignored `MaximumWidth`; it is gone.
- **Impact**: route any new body block through `class-member-rows.ts#buildWrappedSectionRowBuilds`.
- **Confidence**: High
