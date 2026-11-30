# T2: `StyleAtomTrie`, `StyleQuery`

**Java:** `style/StyleAtomTrie.java` (139), `style/StyleQuery.java` (267).
**Tests to port:** `style/StyleSignatureStereotypeFanOutTest.java` (117) → `tests/unit/core/style/StyleQuery.test.ts`
(rename its signature calls to `StyleQuery`, as upstream's own test now does; quote the test's lines).

**Writes:** `src/core/style/{StyleAtomTrie,StyleQuery}.ts`, `tests/unit/core/style/{StyleAtomTrie,StyleQuery}.test.ts`.

Notes:
- `StyleAtomTrie<T>.insert(atoms, levelConstraint, value)` and `findMatching(query)` return every value whose atoms
  are a **subset** of the query's, in insertion order. Read `compileNode` and its `UNKNOWN` handling.
- `StyleQuery.withStereotype(Stereotype)` uses `stereotype.getStyleNames()` and `getLabels(Guillemet.NONE)`
  (`StyleQuery.java:93-106`); check `src/core/stereo/Stereotype.ts` already exposes both, add what is missing with a
  `@see`.
- `forStereotypeItself` adds `SName.stereotype` then every label (`StyleQuery.java:116-129`).
- Equivalence test against the old engine while it still exists: for 30+ signatures harvested from the port's own
  callers (`grep -rho "StyleSignatureBasic.of([^)]*)" src`), the old `matchAll` and the trie agree on which declared
  styles of `plantuml.skin` match. This test is deleted in T13 with the old engine; journal the agreement count.

## Acceptance
- Given the fan-out test's cases, then the ported assertions pass with the Java's expected values.
- Given a trie with declarations `{root}`, `{root, element}`, `{root, element, .foo}`, when queried with
  `{root, element, classDiagram, class, .foo}`, then all three come back in insertion order; queried without `.foo`,
  the third does not.
- Given the harvested signatures, then old `matchAll` and `StyleAtomTrie#findMatching` return the same styles.

Observability: N/A. Rollback: Reversible.
