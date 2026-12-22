# T5: the other images' queries in core

**Read first:** each Java file in the decisions table for tasks T9, T10, T12 (`Kal`) and T13, plus
`MethodsOrFieldsArea.java:340-370` and `VisibilityModifier.java:330-355`; core `EntityImageMap.ts:49-56`, `EntityImageJson.ts:91-98` and
`EntityImageEmptyPackage.ts:70-80`, which already hold part of this.

**Do:**
1. Object, map and json: `getStyle`, `getStyleHeader` and the stereotype query (new `EntityImageObjectStyle.ts`; extend the
   existing map and json exports rather than adding twins).
2. Lollipop, association diamond and point, port: one `getStyle` each, with `getStyleName()` as the diagram's `SName`.
3. `KalStyle.ts`: the qualifier style. `VisibilityModifier#getStyleSignature`: port it if core lacks it; the file has 474
   lines, so add a module if it would pass 500.
4. Move the helpers of `description/description-caller-tier.ts` to core beside `style-caller-theme.ts` (D4). Description
   imports them from there.

## Acceptance
- Given a small `<style>` per element, then each function answers the exact merged value for its query.
- Given an object with `<<<name>>>`, then its style ignores it: `EntityImageObject.java:133-140` has no stereostyles.
- Given the T5 tree, then the snapshot shows no new difference, and the description tests pass.

Observability: N/A. Rollback: Reversible (revert the commit).
