# T1: `AtomArray`, `StyleAtom`, `LevelConstraint`

**Java:** `style/AtomArray.java` (234), `style/StyleAtom.java` (161), `style/LevelConstraint.java` (160).
**Tests to port:** `style/AtomArrayTest.java` (270), `style/StyleAtomTest.java` (93),
`style/parser/LevelConstraintTest.java` (138) → `tests/unit/core/style/{AtomArray,StyleAtom,LevelConstraint}.test.ts`.

**Writes:** `src/core/style/{AtomArray,StyleAtom,LevelConstraint}.ts`, the three tests.

Notes:
- `StyleAtom.ofStereotype` cleans the label (read the method: case and trimming). `StyleQuery`'s keys depend on it.
- `AtomArray` is an ordered, deduplicated set (upstream comments say `TreeSet`-like order): its equality and
  `hashCode` become the canonical key string (`keyString()`), and its iteration order must match the Java's.
- `LevelConstraint.none()`, `of(level, star)`, `isStar()`, `getLevel()`, and the match rule the trie uses
  (`matches`/whatever the Java names it) mirror the old `StyleSignatureBasic#matchAllImpl` level/star semantics.
  Prove it with one test per row of `LevelConstraintTest`.

## Acceptance
- Given every case in `AtomArrayTest`, `StyleAtomTest`, `LevelConstraintTest`, when the ported tests run, then each
  asserts the Java's expected value and passes.
- Given two atom arrays built in different insertion orders with the same atoms, then `equals` is true and
  `keyString()` is identical.

Observability: N/A. Rollback: Reversible.
