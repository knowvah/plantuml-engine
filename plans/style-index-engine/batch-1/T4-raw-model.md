# T4: the raw parser model

**Java:** `style/parser/PrioritizedValue.java` (140), `RawSelector.java` (138), `RawStyleRule.java` (149),
`RawStyleSheet.java` (81), `StyleParsingException.java` (as of `96380842043`: `getLine()`, 0-based, -1 unknown).

**Writes:** `src/core/style/parser/{PrioritizedValue,RawSelector,RawStyleRule,RawStyleSheet}.ts`, a new
`StyleParsingException` in `src/core/style/parser/StyleParsingException.ts`, tests beside them.

Notes:
- The old `StyleParsingException` is exported from `parser/StyleParser.ts` and caught in 8+ core files
  (`grep -rn StyleParsingException src`). Do not move those imports yet: T8 does. Two classes of the same name may
  coexist until T13; give the new file the upstream path and journal the overlap.
- `RawSelector.Kind` (`NAMED`, `STEREOTYPE`, `DEPTH`, `UNKNOWN`, whatever the Java has) is a string-literal union or
  `const` enum; keep the names.
- `PrioritizedValue` carries `light`, `dark` and a priority: it feeds `Specificity.atOrder(priority)` in
  `LegacyStyleFlattener` (T6).

## Acceptance
- Given each class's public methods, then a unit test per method asserts the Java's value on a case read from the
  Java source (quote the line).
- Given `new StyleParsingException('x', 3)`, then `getLine()` is 3; without a line, -1.

Observability: N/A. Rollback: Reversible.
