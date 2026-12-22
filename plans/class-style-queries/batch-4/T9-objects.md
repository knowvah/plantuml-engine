# T9: object, map and json

**Read first:** `EntityImageObject.java`, `EntityImageMap.java`, `EntityImageJson.java`, whole; `class-object-style.ts`
(`annotateObjectStyles`, with its `flatBox`/`flatHeader` comparison against the default skin), `object-skin-default.ts`,
`object-kind-style.ts`.

**Do:**
1. Store the style, header style and stereotype style per object, on the *diagram's* builder, and read every box, header,
   field, divider and font value from them, in the sizer and the renderer.
2. `flatBox`/`flatHeader` decide between style and theme by comparing with the default skin. That comparison is what D4's
   helper does: replace it.
3. `skin <name>` must replace the sheet here: the object rows of `debug` and `rose` are the largest member residuals.
   #258 notes an unexplained `rect y` (port 7, jar 10.278) in the object rows. Find its mechanism (`rules/diagnosis.md`).
4. An object's stroke is `style.getStroke()` with no entity colours, unlike a class's (`EntityImageObject.java:189`).

## Acceptance
- Given `m258_debug_object`, `m258_rose_object` and `m258_debug_map`, then each is ZERO.
- Given `p_tag_all_object`, `p_json_header` and the `sonyxperiadev` rows, then they stay ZERO.
- Given the 81 object survey rows, then none is lost.

Observability: N/A. Rollback: Reversible (revert the commit).
