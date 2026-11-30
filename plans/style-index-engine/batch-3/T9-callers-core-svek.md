# T9: callers in core sub-packages (and the recipe for T10-T12)

**Writes:** the files the batch command lists under `src/core/{svek,abel,decoration,descdiagram,elk,klimt,annotations,
skin,cucadiagram}/`, and their unit tests when a test builds a `StyleSignatureBasic` to call the file.

## The recipe (T9-T12)

For each file:
1. Read its `@see` and open that upstream file at HEAD. Find the method whose style lookup the port's call mirrors.
2. Write the port's call the way that method now reads: `StyleQueries.X` (with `.add`/`.withStereotype`/`.addLevel`/
   `.addStar`/`.addClickable`/`.forStereotypeItself`/`.withStereostyles` as upstream chains them), or
   `StyleQuery.of3(...)` where upstream has no constant, and `builder.getMergedStyle(query)` in place of
   `signature.getMergedStyle(builder)`. Keep the port's `undefined` handling where upstream would NPE on `null`
   only if the port already had it; journal any you add.
3. Where upstream's chain differs from the port's old signature beyond spelling (different SNames, an added
   stereotype, a different builder), **do not change it in a caller task**: keep the old atoms, add a
   `// sie: upstream <file:line> differs (…)` note, and list it in the journal. T19 measures each and files or fixes it.
   Caller tasks are behaviour-neutral by design.
4. `style.getSignature()` → `style.getQuery()`; a reader that inspected `StyleSignatureBasic` internals (`getStereotypes`,
   `isStarred`, `getKey`) moves to `StyleQuery`'s package-level equivalents (`getStereotypes`, `getLevelConstraint`);
   export them for the port if needed, with a JSDoc saying upstream keeps them package-private.
5. Remove the `StyleSignatureBasic` import. Run the file's tests.

## Acceptance
- Given the batch command over T9's directories, then it lists no file.
- Given the T9 files' unit tests and the README gates, then all pass; `grep -c "sie: upstream"` over the write-set is
  journalled with each site.

Observability: N/A. Rollback: Reversible.
