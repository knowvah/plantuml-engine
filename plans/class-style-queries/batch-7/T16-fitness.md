# T16: keep it that way

**Read first:** `tests/architecture/description-style-queries.test.ts` (the shape to copy, including its ceiling and its
self-check), `tests/architecture/cuca-model-class.test.ts:20-40`.

**Do:**
1. `tests/architecture/class-style-queries.test.ts` checks that the deleted files are gone and not imported; that only a
   listed set of class modules reads a style helper, an `elements[...]` bucket, a `*ByStereo` map, a `classCascade*` field
   or `classTagCascade`, each with its reason (the caller tier, the entity-less fallback, notes for #304, ELK for #305);
   that no class module builds its own `StyleQuery`; and that the detector finds a planted read.
2. Remove `Classifier.styleGeneration`, its geometry copy and `countStyleBlocksBefore`'s class call if the entity-less
   fallback does not need them.
3. Un-`fails` `gtc-t6j-stereotype-label-order.test.ts:78`.

## Acceptance
- Given a planted `theme.colors.graph.classCascadeBackground` read in an unlisted class module, then the test fails.
- Given the list, then its length equals its ceiling, and every listed module still has a read.
- Given the full suite, then the #220 case passes as an ordinary `it`.

Observability: N/A. Rollback: Reversible (revert the commit).
