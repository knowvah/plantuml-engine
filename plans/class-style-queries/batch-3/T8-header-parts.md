# T8: stereotype, generic, spot, visibility icon

**Read first:** `EntityImageClassHeader.java` (`getStereotypeFontConfiguration`, `getCircledCharacter`, the generic
block); `MethodsOrFieldsArea.java:340-370`; `skin/VisibilityModifier.java`; `class-stereotype-style.ts` and
`class-visibility-icon.ts`, whose annotators already query part of this.

**Do:** move each part onto T4's and T5's functions, on the diagram's builder.
- The generic's *text* uses the stereotype's font; only its box reads `CLASSDIAG_CLASS_GENERIC`.
- A spot takes the stereotype's own `(C,#colour)` first, then the `SPOT_*` style. The circled-character font and radius
  stay skinparam settings (`FontParam.CIRCLED_CHARACTER`).
- A visibility icon has no fill for a field (`MethodsOrFieldsArea.java:362-364`).
- A sprite stereotype replaces the spot, and draws as it does today.

## Acceptance
- Given `p_generic_tag` and `p_tag_all_class`, then both are ZERO.
- Given `p_spot`, `p_visibility` and `p_stereostyle_class`, then they stay ZERO.
- Given `skinparam stereotypeCBackgroundColor red` followed by a `<style>` `spotClass` rule, and the reverse order, then
  the spot matches a jar probe for each.

Observability: N/A. Rollback: Reversible (revert the commit).
