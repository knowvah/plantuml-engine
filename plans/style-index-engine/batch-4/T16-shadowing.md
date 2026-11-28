# T16: boolean `Shadowing`, `NaN` values

**Java (96380842043):** `style/Style.java` (`getShadowing`: `true`/`yes` → 3, `false`/`no` → 0, else
`asDoubleDefaultTo(0)`; it was `asDoubleDefaultTo(1.5)`), `style/value/ValueImpl.java` (`Double.parseDouble` in a
`try`, `NaN` on failure; `Double.isNaN(s)` replaces `s == Double.NaN`). Compare `FromSkinparamToStyle
.getShadowingValue`, which the comment says it mirrors.

**Writes:** `src/core/style/Style.ts`, `src/core/style/ValueImpl.ts`, `tests/unit/core/style/{Style,ValueImpl}.test.ts`.

Notes:
- Check the default change (1.5 → 0) against every reader of `getShadowing` (`grep -rn "getShadowing" src`): a
  reader that relied on 1.5 when no value is set will move. The skin sets `Shadowing` on most elements, so measure
  before you assume; any survey move must be toward the jar.
- `ValueImpl.asDouble` on `1.2.3` is `NaN`; `asInt`/`asDoubleDefaultTo` follow from it (read them).

## Acceptance
- Given `Shadowing true`, `yes`, `TRUE` → 3; `false`, `no` → 0; `0` → 0; `3` → 3; unset with no skin value → 0.
- Given `LineThickness 1.2.3`, then `asDouble` is `NaN` and the reader's default applies as upstream's does.
- Given every `style_shadowing_*`, `skinparam_shadowing_*` and `style_linethickness_*` row, then it is `ZERO`.

Observability: N/A. Rollback: Reversible.
